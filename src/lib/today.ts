import "server-only";
import { and, eq, lt } from "drizzle-orm";
import { db, schema as s } from "@/db";
import { planDay, rescheduleOverdue, type AgendaItem, type SessionLength, SESSION_LENGTHS } from "@/lib/core/planner";
import {
  getCurriculum,
  getDrillDoneToday,
  getDueFlashcardCount,
  getLessonProgress,
  getPrefs,
  getRevisionSkills,
  getRoadmap,
  getTasksForRange,
  getToday,
  weekLessons,
} from "@/lib/data";

/** Moves pending tasks from past days onto today (or the next study day). Idempotent. */
export async function rescheduleOverdueTasks(userId: string) {
  const [today, prefs] = await Promise.all([getToday(userId), getPrefs(userId)]);
  const overdue = await db
    .select({ id: s.dailyTasks.id, date: s.dailyTasks.date, status: s.dailyTasks.status })
    .from(s.dailyTasks)
    .where(and(eq(s.dailyTasks.userId, userId), eq(s.dailyTasks.status, "pending"), lt(s.dailyTasks.date, today)));
  const moves = rescheduleOverdue(overdue, today, prefs.studyDays);
  for (const t of overdue) {
    const date = moves.get(t.id);
    if (!date) continue;
    await db
      .update(s.dailyTasks)
      .set({ date, rescheduledFrom: t.date })
      .where(and(eq(s.dailyTasks.userId, userId), eq(s.dailyTasks.id, t.id)));
  }
  return moves.size;
}

export function hrefFor(item: AgendaItem, week?: number): string {
  switch (item.kind) {
    case "drill":
      return "/drill/session";
    case "flashcards":
      return "/flashcards/review";
    case "lesson":
    case "exercise":
      return item.lessonId ? `/learn/${item.lessonId}${item.kind === "exercise" ? "#exercise" : ""}` : "/roadmap";
    case "review":
      return item.lessonId ? `/learn/${item.lessonId}#quiz` : item.skillId ? `/learn/${item.skillId}#quiz` : "/skills";
    case "assessment":
      return `/planner/assessment${week ? `?week=${week}` : ""}`;
    case "project":
      return "/projects";
    default:
      return "/planner";
  }
}

export function parseSessionLength(v: string | string[] | undefined, fallback: number): SessionLength {
  const n = Number(Array.isArray(v) ? v[0] : v);
  return (SESSION_LENGTHS as number[]).includes(n) ? (n as SessionLength) : (SESSION_LENGTHS as number[]).includes(fallback) ? (fallback as SessionLength) : 30;
}

export async function getTodayPlan(userId: string, opts: { sessionMinutes?: SessionLength; busy?: boolean } = {}) {
  await rescheduleOverdueTasks(userId);
  const [cur, prefs, today, progress, rm, due, drillDone, revision] = await Promise.all([
    getCurriculum(),
    getPrefs(userId),
    getToday(userId),
    getLessonProgress(userId),
    getRoadmap(userId),
    getDueFlashcardCount(userId),
    getDrillDoneToday(userId),
    getRevisionSkills(userId),
  ]);
  const tasks = (await getTasksForRange(userId, today, today)).filter((t) => t.status === "pending");

  // Candidates: current week first, then the following week (prereqs satisfied).
  const doneSkills = rm.done;
  const idx = rm.current ? rm.roadmap.indexOf(rm.current) : -1;
  const upcoming = idx >= 0 ? rm.roadmap.slice(idx, idx + 3) : [];
  const candidates = upcoming
    .flatMap((w) => weekLessons(w, cur))
    .filter((l) => !doneSkills.has(l.skillId))
    // A prereq is fine if done, or if it is scheduled no later than the current week (learned earlier in the same sitting).
    .filter((l) => (cur.skillById.get(l.skillId)?.prereqs ?? []).every((p) => doneSkills.has(p) || (rm.weekOfSkill.get(p) ?? 0) <= (rm.current?.week ?? 0)));

  // Lessons finished but exercise pending also count (exercise earns level 3).
  const exercisePending = [...progress.values()]
    .filter((p) => p.status === "done" && (p.quizBest ?? 0) >= 75 && !p.exerciseDone)
    .slice(0, 1)
    .map((p) => cur.lessonById.get(p.lessonId))
    .filter((l): l is NonNullable<typeof l> => Boolean(l));

  const toCandidate = (l: (typeof candidates)[number]) => {
    const p = progress.get(l.id);
    return {
      lessonId: l.id,
      skillId: l.skillId,
      title: l.title,
      trackName: cur.trackById.get(cur.skillById.get(l.skillId)?.trackId ?? "")?.name ?? "",
      estimatedMinutes: l.estimatedMinutes,
      inProgress: p?.status === "in_progress",
      quizPassed: (p?.quizBest ?? 0) >= 75,
      exerciseDone: p?.exerciseDone ?? false,
    };
  };
  const nextLessons = [
    ...candidates.filter((l) => progress.get(l.id)?.status === "in_progress"),
    ...candidates.filter((l) => progress.get(l.id)?.status !== "in_progress"),
  ].map(toCandidate);
  const sessionMinutes = opts.sessionMinutes ?? parseSessionLength(undefined, prefs.defaultSessionMinutes);

  const agenda = planDay({
    sessionMinutes,
    busy: opts.busy ?? false,
    drillDoneToday: drillDone,
    dueFlashcards: due,
    scheduledTasks: tasks.map((t) => ({ id: t.id, title: t.title, kind: t.kind, minutes: t.minutes, lessonId: t.lessonId })),
    nextLessons: [...nextLessons, ...exercisePending.map(toCandidate)],
    revisionSkills: revision.map((r) => ({ ...r, reason: r.reason })),
  });

  return {
    today,
    sessionMinutes,
    agenda: agenda.map((a) => ({ ...a, href: hrefFor(a, rm.current?.week) })),
    currentWeek: rm.current,
    dueFlashcards: due,
    drillDone,
    revision,
    tasks,
  };
}
