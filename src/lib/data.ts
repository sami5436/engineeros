import "server-only";
import { and, asc, count, desc, eq, gte, inArray, isNull, lte, ne, or, sql } from "drizzle-orm";
import { cache } from "react";
import { db, schema as s } from "@/db";
import { todayIn, type ISODate, addDays } from "@/lib/core/dates";
import { blendWeights } from "@/lib/core/metrics";
import { buildRoadmap, currentWeek, type RoadmapWeek } from "@/lib/core/roadmap";
import { computeStreak } from "@/lib/core/streak";
import { earnedLevel, PASS_PERCENT } from "@/lib/core/mastery";

// ---------- global curriculum (seeded, read-only, memoized per server instance) ----------

export interface CurriculumSkill {
  id: string;
  trackId: string;
  name: string;
  summary: string;
  tier: number;
  sortOrder: number;
  prereqs: string[];
}
export interface CurriculumLesson {
  id: string;
  skillId: string;
  title: string;
  objective: string;
  estimatedMinutes: number;
  defaultWeek: number;
}
export interface Curriculum {
  tracks: (typeof s.tracks.$inferSelect)[];
  trackById: Map<string, typeof s.tracks.$inferSelect>;
  skills: CurriculumSkill[];
  skillById: Map<string, CurriculumSkill>;
  lessons: CurriculumLesson[];
  lessonById: Map<string, CurriculumLesson>;
  lessonBySkill: Map<string, CurriculumLesson>;
}

let curriculumPromise: Promise<Curriculum> | null = null;
async function loadCurriculum(): Promise<Curriculum> {
  const [tracks, skills, prereqs, lessons] = await Promise.all([
    db.select().from(s.tracks).orderBy(asc(s.tracks.sortOrder)),
    db.select().from(s.skills).orderBy(asc(s.skills.sortOrder)),
    db.select().from(s.skillPrerequisites),
    db
      .select({ id: s.lessons.id, skillId: s.lessons.skillId, title: s.lessons.title, objective: s.lessons.objective, estimatedMinutes: s.lessons.estimatedMinutes, defaultWeek: s.lessons.defaultWeek })
      .from(s.lessons),
  ]);
  const prereqMap = new Map<string, string[]>();
  for (const p of prereqs) prereqMap.set(p.skillId, [...(prereqMap.get(p.skillId) ?? []), p.prereqId]);
  const fullSkills = skills.map((k) => ({ ...k, prereqs: prereqMap.get(k.id) ?? [] }));
  return {
    tracks,
    trackById: new Map(tracks.map((t) => [t.id, t])),
    skills: fullSkills,
    skillById: new Map(fullSkills.map((k) => [k.id, k])),
    lessons,
    lessonById: new Map(lessons.map((l) => [l.id, l])),
    lessonBySkill: new Map(lessons.map((l) => [l.skillId, l])),
  };
}
export function getCurriculum(): Promise<Curriculum> {
  if (!curriculumPromise) curriculumPromise = loadCurriculum().catch((e) => { curriculumPromise = null; throw e; });
  return curriculumPromise;
}

// ---------- per-user state ----------

export const getPrefs = cache(async (userId: string) => {
  const [p] = await db.select().from(s.userPreferences).where(eq(s.userPreferences.userId, userId));
  return p;
});

export const getToday = cache(async (userId: string): Promise<ISODate> => todayIn((await getPrefs(userId)).timezone));

export const getUserWeights = cache(async (userId: string) => {
  const rows = await db.select().from(s.userTrackWeights).where(eq(s.userTrackWeights.userId, userId));
  return Object.fromEntries(rows.map((r) => [r.trackId, r.weight])) as Record<string, number>;
});

export const getCareerWeights = cache(async (careerPathId: number | null) => {
  if (!careerPathId) return null;
  const rows = await db.select().from(s.careerPathTrackWeights).where(eq(s.careerPathTrackWeights.careerPathId, careerPathId));
  return Object.fromEntries(rows.map((r) => [r.trackId, r.weight])) as Record<string, number>;
});

/** User weights blended with the primary career target, if one is set. */
export const getEffectiveWeights = cache(async (userId: string) => {
  const prefs = await getPrefs(userId);
  return blendWeights(await getUserWeights(userId), await getCareerWeights(prefs.careerPathId));
});

export const getLessonProgress = cache(async (userId: string) => {
  const rows = await db.select().from(s.lessonProgress).where(eq(s.lessonProgress.userId, userId));
  return new Map(rows.map((r) => [r.lessonId, r]));
});

export const getMasteryRows = cache(async (userId: string) => {
  const rows = await db.select().from(s.userSkillMastery).where(eq(s.userSkillMastery.userId, userId));
  return new Map(rows.map((r) => [r.skillId, r]));
});

export const getRoadmap = cache(async (userId: string) => {
  const [cur, weights, progress] = await Promise.all([getCurriculum(), getEffectiveWeights(userId), getLessonProgress(userId)]);
  const completed = [...progress.values()]
    .filter((p) => p.status === "done" && p.completedAt)
    .sort((a, b) => a.completedAt!.getTime() - b.completedAt!.getTime())
    .map((p) => cur.lessonById.get(p.lessonId)?.skillId)
    .filter((x): x is string => Boolean(x));
  const roadmap = buildRoadmap(cur.skills, weights, { completedInOrder: completed });
  const done = new Set(completed);
  const current = currentWeek(roadmap, done);
  return { roadmap, done, current, weekOfSkill: new Map(roadmap.flatMap((w) => w.skillIds.map((id) => [id, w.week] as const))) };
});

/** Activity rows that only hand out XP. Claiming a reward is not practice, so it never keeps a streak alive. */
export const REWARD_TYPE = "reward";

export const getActivityDates = cache(async (userId: string) => {
  const rows = await db
    .selectDistinct({ date: s.activityLog.date })
    .from(s.activityLog)
    .where(and(eq(s.activityLog.userId, userId), ne(s.activityLog.type, REWARD_TYPE)));
  return rows.map((r) => r.date);
});

export const getStreak = cache(async (userId: string) => computeStreak(await getActivityDates(userId), await getToday(userId)));

/** XP practiced on a day. Rewards are left out, so a chest cannot fill the daily goal. */
export const getXpForDate = cache(async (userId: string, date: ISODate) => {
  const [row] = await db
    .select({ xp: sql<number>`coalesce(sum(${s.activityLog.xp}), 0)::int` })
    .from(s.activityLog)
    .where(and(eq(s.activityLog.userId, userId), eq(s.activityLog.date, date), ne(s.activityLog.type, REWARD_TYPE)));
  return row?.xp ?? 0;
});

export async function logActivity(userId: string, a: { type: string; xp?: number; minutes?: number; refId?: string; label?: string; date?: ISODate }) {
  const date = a.date ?? (await getToday(userId));
  await db.insert(s.activityLog).values({ userId, date, type: a.type, xp: a.xp ?? 0, minutes: a.minutes ?? 0, refId: a.refId, label: a.label });
}

export async function logStudy(userId: string, a: { minutes: number; kind: (typeof s.taskKindEnum.enumValues)[number]; lessonId?: string | null; trackId?: string | null; note?: string }) {
  const date = await getToday(userId);
  await db.insert(s.studySessions).values({ userId, date, minutes: Math.max(1, Math.round(a.minutes)), kind: a.kind, lessonId: a.lessonId ?? null, trackId: a.trackId ?? null, note: a.note });
}

export const getDueFlashcardCount = cache(async (userId: string) => {
  const [row] = await db
    .select({ n: count() })
    .from(s.userFlashcards)
    .where(and(eq(s.userFlashcards.userId, userId), eq(s.userFlashcards.suspended, false), lte(s.userFlashcards.dueAt, new Date())));
  return row?.n ?? 0;
});

export const getDrillDoneToday = cache(async (userId: string) => {
  const today = await getToday(userId);
  const [row] = await db
    .select({ n: count() })
    .from(s.activityLog)
    .where(and(eq(s.activityLog.userId, userId), eq(s.activityLog.date, today), eq(s.activityLog.type, "drill")));
  return (row?.n ?? 0) > 0;
});

/** Per-skill drill accuracy, from question memory. */
export const getDrillStatsBySkill = cache(async (userId: string) => {
  const rows = await db
    .select({
      skillId: s.questions.skillId,
      correct: sql<number>`sum(${s.userQuestionState.correctCount})::int`,
      wrong: sql<number>`sum(${s.userQuestionState.wrongCount})::int`,
    })
    .from(s.userQuestionState)
    .innerJoin(s.questions, eq(s.questions.id, s.userQuestionState.questionId))
    .where(eq(s.userQuestionState.userId, userId))
    .groupBy(s.questions.skillId);
  return new Map(rows.map((r) => [r.skillId, { correct: r.correct, total: r.correct + r.wrong }]));
});

export const getCompletedProjectSkills = cache(async (userId: string) => {
  const rows = await db
    .select({ skillId: s.projectSkills.skillId })
    .from(s.projectSkills)
    .innerJoin(s.projects, eq(s.projects.id, s.projectSkills.projectId))
    .where(and(eq(s.projects.userId, userId), eq(s.projects.status, "done")));
  return new Set(rows.map((r) => r.skillId));
});

/** Effective mastery per skill: max(earned from evidence, stored self-assessment). */
export const getSkillLevels = cache(async (userId: string) => {
  const [cur, progress, mastery, drill, projectSkills] = await Promise.all([
    getCurriculum(),
    getLessonProgress(userId),
    getMasteryRows(userId),
    getDrillStatsBySkill(userId),
    getCompletedProjectSkills(userId),
  ]);
  const out = new Map<string, { earned: number; level: number; selfAssessed: boolean }>();
  for (const k of cur.skills) {
    const lp = progress.get(cur.lessonBySkill.get(k.id)?.id ?? "");
    const d = drill.get(k.id);
    const earned = earnedLevel({
      lessonDone: lp?.status === "done",
      quizBest: lp?.quizBest ?? null,
      drillCorrect: d?.correct ?? 0,
      drillTotal: d?.total ?? 0,
      exerciseDone: lp?.exerciseDone ?? false,
      challengeDone: lp?.challengeDone ?? false,
      projectDone: projectSkills.has(k.id),
    });
    const stored = mastery.get(k.id)?.level ?? 0;
    out.set(k.id, { earned, level: Math.max(earned, stored), selfAssessed: stored > earned });
  }
  return out;
});

/** Skills needing revision, weakest first: low quiz, weak drill accuracy, or review date passed. */
export const getRevisionSkills = cache(async (userId: string) => {
  const [cur, progress, mastery, drill] = await Promise.all([getCurriculum(), getLessonProgress(userId), getMasteryRows(userId), getDrillStatsBySkill(userId)]);
  const now = Date.now();
  const list: { skillId: string; name: string; reason: string; score: number }[] = [];
  for (const k of cur.skills) {
    const lp = progress.get(k.id);
    const d = drill.get(k.id);
    const m = mastery.get(k.id);
    if (lp?.status === "done" && lp.quizBest !== null && lp.quizBest < PASS_PERCENT) {
      list.push({ skillId: k.id, name: k.name, reason: `Quiz best is ${lp.quizBest}%, below ${PASS_PERCENT}%.`, score: lp.quizBest });
    } else if (d && d.total >= 4 && d.correct / d.total < 0.7) {
      const pct = Math.round((100 * d.correct) / d.total);
      list.push({ skillId: k.id, name: k.name, reason: `Drill accuracy ${pct}%.`, score: pct });
    } else if (m?.nextReviewAt && m.nextReviewAt.getTime() <= now) {
      list.push({ skillId: k.id, name: k.name, reason: "Scheduled review is due.", score: 80 });
    }
  }
  return list.sort((a, b) => a.score - b.score);
});

export const getTasksForRange = cache(async (userId: string, from: ISODate, to: ISODate) => {
  return db
    .select()
    .from(s.dailyTasks)
    .where(and(eq(s.dailyTasks.userId, userId), gte(s.dailyTasks.date, from), lte(s.dailyTasks.date, to)))
    .orderBy(asc(s.dailyTasks.date), asc(s.dailyTasks.sortOrder), asc(s.dailyTasks.id));
});

export async function getMinutesByDate(userId: string, from: ISODate) {
  const rows = await db
    .select({ date: s.studySessions.date, minutes: sql<number>`sum(${s.studySessions.minutes})::int` })
    .from(s.studySessions)
    .where(and(eq(s.studySessions.userId, userId), gte(s.studySessions.date, from)))
    .groupBy(s.studySessions.date);
  return new Map(rows.map((r) => [r.date, r.minutes]));
}

export async function getXpByDate(userId: string, from: ISODate) {
  const rows = await db
    .select({ date: s.activityLog.date, xp: sql<number>`sum(${s.activityLog.xp})::int` })
    .from(s.activityLog)
    .where(and(eq(s.activityLog.userId, userId), gte(s.activityLog.date, from)))
    .groupBy(s.activityLog.date);
  return new Map(rows.map((r) => [r.date, r.xp]));
}

/** Lessons completed per week over the last 4 weeks: drives completion-date estimates. */
export async function getRecentPace(userId: string): Promise<number> {
  const today = await getToday(userId);
  const since = new Date(`${addDays(today, -28)}T00:00:00Z`);
  const [row] = await db
    .select({ n: count() })
    .from(s.lessonProgress)
    .where(and(eq(s.lessonProgress.userId, userId), eq(s.lessonProgress.status, "done"), gte(s.lessonProgress.completedAt, since)));
  return (row?.n ?? 0) / 4;
}

export async function getRecentActivity(userId: string, limit = 8) {
  return db.select().from(s.activityLog).where(eq(s.activityLog.userId, userId)).orderBy(desc(s.activityLog.createdAt)).limit(limit);
}

export async function getVisiblePrompts(userId: string) {
  return db
    .select({ p: s.promptTemplates, stats: s.userPromptStats })
    .from(s.promptTemplates)
    .leftJoin(s.userPromptStats, and(eq(s.userPromptStats.promptId, s.promptTemplates.id), eq(s.userPromptStats.userId, userId)))
    .where(or(isNull(s.promptTemplates.userId), eq(s.promptTemplates.userId, userId)))
    .orderBy(asc(s.promptTemplates.category), asc(s.promptTemplates.title));
}

export function weekLessons(week: RoadmapWeek | undefined, cur: Curriculum) {
  return (week?.skillIds ?? []).map((id) => cur.lessonBySkill.get(id)).filter((l): l is CurriculumLesson => Boolean(l));
}

export { inArray };
