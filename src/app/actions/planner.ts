"use server";

import { and, asc, eq, gte, inArray, lte } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db, schema as s } from "@/db";
import { addDays, isValidISODate, mondayOf, weekday } from "@/lib/core/dates";
import { XP } from "@/lib/core/drill";
import { planWeek } from "@/lib/core/planner";
import { getCurriculum, getLessonProgress, getMasteryRows, getPrefs, getRoadmap, getToday, logActivity, logStudy, weekLessons } from "@/lib/data";
import { requireUserId } from "@/lib/session";

const isoDate = z.string().refine(isValidISODate, "Invalid date");
const monday = isoDate.refine((d) => weekday(d) === 1, "Week must start on Monday");

async function ensurePlan(userId: string, weekStart: string) {
  const [existing] = await db.select().from(s.weeklyPlans).where(and(eq(s.weeklyPlans.userId, userId), eq(s.weeklyPlans.weekStart, weekStart)));
  if (existing) return existing;
  const [prefs, rm] = await Promise.all([getPrefs(userId), getRoadmap(userId)]);
  const [row] = await db
    .insert(s.weeklyPlans)
    .values({ userId, weekStart, roadmapWeek: rm.current?.week ?? 52, budgetMinutes: prefs.weeklyBudgetMinutes })
    .onConflictDoNothing()
    .returning();
  return row ?? (await db.select().from(s.weeklyPlans).where(and(eq(s.weeklyPlans.userId, userId), eq(s.weeklyPlans.weekStart, weekStart))))[0];
}

/** Builds (or rebuilds) the week: pending auto tasks are replaced, done and custom tasks are kept. */
export async function generateWeek(weekStart: string) {
  const userId = await requireUserId();
  monday.parse(weekStart);
  const [cur, prefs, rm, progress, mastery] = await Promise.all([getCurriculum(), getPrefs(userId), getRoadmap(userId), getLessonProgress(userId), getMasteryRows(userId)]);
  const plan = await ensurePlan(userId, weekStart);
  const week = rm.current;
  const lessons = weekLessons(week, cur).map((l) => ({ lessonId: l.id, title: l.title, estimatedMinutes: l.estimatedMinutes, done: progress.get(l.id)?.status === "done" }));

  // Revisit: completed skills from earlier weeks, least recently reviewed first.
  const revisit = [...rm.done]
    .filter((id) => !week?.skillIds.includes(id))
    .map((id) => ({ id, last: mastery.get(id)?.lastReviewedAt?.getTime() ?? 0 }))
    .sort((a, b) => a.last - b.last)
    .slice(0, 4)
    .map(({ id }) => ({ name: cur.skillById.get(id)?.name ?? id, lessonId: id }));
  const [project] = await db.select({ title: s.projects.title }).from(s.projects).where(and(eq(s.projects.userId, userId), eq(s.projects.status, "in_progress"))).limit(1);

  const tasks = planWeek({
    monday: weekStart,
    budgetMinutes: plan.budgetMinutes,
    studyDays: prefs.studyDays,
    lessons,
    revisitSkills: revisit,
    project: project ?? null,
    milestone: Boolean(week?.milestone),
    fromDate: await getToday(userId),
  });

  const end = addDays(weekStart, 6);
  const objectives = plan.objectives || weekLessons(week, cur).map((l) => `- ${l.objective}`).join("\n");
  await db.batch([
    db
      .delete(s.dailyTasks)
      .where(and(eq(s.dailyTasks.userId, userId), gte(s.dailyTasks.date, weekStart), lte(s.dailyTasks.date, end), eq(s.dailyTasks.status, "pending"), inArray(s.dailyTasks.kind, ["lesson", "exercise", "review", "assessment", "project"]))),
    db.update(s.weeklyPlans).set({ roadmapWeek: week?.week ?? plan.roadmapWeek, objectives }).where(eq(s.weeklyPlans.id, plan.id)),
  ]);
  // Skip tasks already done this week (same lesson + kind).
  const doneRows = await db.select().from(s.dailyTasks).where(and(eq(s.dailyTasks.userId, userId), gte(s.dailyTasks.date, weekStart), lte(s.dailyTasks.date, end), eq(s.dailyTasks.status, "done")));
  const doneKey = new Set(doneRows.map((t) => `${t.kind}:${t.lessonId}`));
  const fresh = tasks.filter((t) => !(t.lessonId && doneKey.has(`${t.kind}:${t.lessonId}`)));
  if (fresh.length) {
    await db.insert(s.dailyTasks).values(fresh.map((t) => ({ userId, weeklyPlanId: plan.id, date: t.date, title: t.title, kind: t.kind, lessonId: t.lessonId, minutes: t.minutes, sortOrder: t.sortOrder })));
  }
  revalidatePath("/planner");
  revalidatePath("/", "layout");
  return fresh.length;
}

export async function moveTask(taskId: number, date: string, index: number) {
  const userId = await requireUserId();
  z.number().int().positive().parse(taskId);
  isoDate.parse(date);
  z.number().int().min(0).max(100).parse(index);
  const [task] = await db.select().from(s.dailyTasks).where(and(eq(s.dailyTasks.userId, userId), eq(s.dailyTasks.id, taskId)));
  if (!task) throw new Error("Task not found");
  const siblings = (await db
    .select({ id: s.dailyTasks.id })
    .from(s.dailyTasks)
    .where(and(eq(s.dailyTasks.userId, userId), eq(s.dailyTasks.date, date)))
    .orderBy(asc(s.dailyTasks.sortOrder), asc(s.dailyTasks.id))).filter((t) => t.id !== taskId);
  siblings.splice(Math.min(index, siblings.length), 0, { id: taskId });
  await db.batch(
    siblings.map((t, i) =>
      db.update(s.dailyTasks).set(t.id === taskId ? { date, sortOrder: i } : { sortOrder: i }).where(and(eq(s.dailyTasks.userId, userId), eq(s.dailyTasks.id, t.id))),
    ) as [never, ...never[]],
  );
  revalidatePath("/planner");
}

export async function setTaskStatus(taskId: number, status: "pending" | "done" | "skipped") {
  const userId = await requireUserId();
  z.enum(["pending", "done", "skipped"]).parse(status);
  const [task] = await db
    .update(s.dailyTasks)
    .set({ status })
    .where(and(eq(s.dailyTasks.userId, userId), eq(s.dailyTasks.id, z.number().int().positive().parse(taskId))))
    .returning();
  if (!task) throw new Error("Task not found");
  if (status === "done" && task.kind !== "lesson" && task.kind !== "assessment") {
    const cur = await getCurriculum();
    const trackId = task.lessonId ? (cur.skillById.get(cur.lessonById.get(task.lessonId)?.skillId ?? "")?.trackId ?? null) : null;
    await logActivity(userId, { type: "task", xp: XP.task, minutes: task.minutes, refId: String(task.id), label: task.title });
    await logStudy(userId, { minutes: task.minutes, kind: task.kind, lessonId: task.lessonId, trackId });
  }
  revalidatePath("/planner");
  revalidatePath("/", "layout");
}

const newTask = z.object({ date: isoDate, title: z.string().trim().min(1).max(200), minutes: z.number().int().min(5).max(480) });

export async function addTask(input: z.infer<typeof newTask>) {
  const userId = await requireUserId();
  const v = newTask.parse(input);
  const plan = await ensurePlan(userId, mondayOf(v.date));
  await db.insert(s.dailyTasks).values({ userId, weeklyPlanId: plan.id, date: v.date, title: v.title, kind: "custom", minutes: v.minutes, sortOrder: 99 });
  revalidatePath("/planner");
}

export async function deleteTask(taskId: number) {
  const userId = await requireUserId();
  await db.delete(s.dailyTasks).where(and(eq(s.dailyTasks.userId, userId), eq(s.dailyTasks.id, z.number().int().positive().parse(taskId))));
  revalidatePath("/planner");
}

const planFields = z.object({
  objectives: z.string().max(4000).optional(),
  workGoal: z.string().max(2000).optional(),
  challenge: z.string().max(4000).optional(),
  reflection: z.string().max(8000).optional(),
  budgetMinutes: z.number().int().min(30).max(3000).optional(),
});

export async function savePlanFields(weekStart: string, fields: z.infer<typeof planFields>) {
  const userId = await requireUserId();
  monday.parse(weekStart);
  const v = planFields.parse(fields);
  const plan = await ensurePlan(userId, weekStart);
  await db.update(s.weeklyPlans).set(v).where(and(eq(s.weeklyPlans.id, plan.id), eq(s.weeklyPlans.userId, userId)));
  revalidatePath("/planner");
}
