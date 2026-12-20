"use server";

import { and, eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db, schema as s } from "@/db";
import { XP } from "@/lib/core/drill";
import { getCurriculum, logActivity } from "@/lib/data";
import { requireUserId } from "@/lib/session";

const id = z.number().int().positive();

async function ownProject(userId: string, projectId: number) {
  const [p] = await db.select().from(s.projects).where(and(eq(s.projects.userId, userId), eq(s.projects.id, id.parse(projectId))));
  if (!p) throw new Error("Project not found");
  return p;
}

const update = z.object({
  status: z.enum(["not_started", "in_progress", "done"]).optional(),
  repoUrl: z.string().trim().max(300).url().refine((u) => u.startsWith("https://"), "Use an https URL").or(z.literal("")).optional(),
  notes: z.string().max(20000).optional(),
});

export async function updateProject(projectId: number, raw: z.infer<typeof update>) {
  const userId = await requireUserId();
  const p = await ownProject(userId, projectId);
  const v = update.parse(raw);
  const set: Partial<typeof s.projects.$inferInsert> = {};
  if (v.notes !== undefined) set.notes = v.notes;
  if (v.repoUrl !== undefined) set.repoUrl = v.repoUrl || null;
  if (v.status && v.status !== p.status) {
    set.status = v.status;
    if (v.status === "in_progress" && !p.startedAt) set.startedAt = new Date();
    if (v.status === "done") set.completedAt = new Date();
    if (v.status !== "done") set.completedAt = null;
  }
  await db.update(s.projects).set(set).where(and(eq(s.projects.userId, userId), eq(s.projects.id, p.id)));
  if (set.status === "done") await logActivity(userId, { type: "project_complete", xp: 100, refId: String(p.id), label: `Project done: ${p.title}` });
  revalidatePath("/projects");
  revalidatePath("/", "layout");
}

export async function toggleMilestone(milestoneId: number, done: boolean) {
  const userId = await requireUserId();
  const [m] = await db
    .select({ m: s.projectMilestones, p: s.projects })
    .from(s.projectMilestones)
    .innerJoin(s.projects, eq(s.projects.id, s.projectMilestones.projectId))
    .where(and(eq(s.projectMilestones.id, id.parse(milestoneId)), eq(s.projects.userId, userId)));
  if (!m) throw new Error("Milestone not found");
  await db.update(s.projectMilestones).set({ done: z.boolean().parse(done), completedAt: done ? new Date() : null }).where(eq(s.projectMilestones.id, m.m.id));
  if (done) {
    await logActivity(userId, { type: "project_milestone", xp: XP.milestone, refId: String(m.p.id), label: `${m.p.title}: ${m.m.title}` });
    if (m.p.status === "not_started") await db.update(s.projects).set({ status: "in_progress", startedAt: new Date() }).where(eq(s.projects.id, m.p.id));
  }
  revalidatePath("/projects");
}

export async function addMilestone(projectId: number, title: string) {
  const userId = await requireUserId();
  const p = await ownProject(userId, projectId);
  const existing = await db.select({ id: s.projectMilestones.id }).from(s.projectMilestones).where(eq(s.projectMilestones.projectId, p.id));
  await db.insert(s.projectMilestones).values({ projectId: p.id, title: z.string().trim().min(1).max(300).parse(title), sortOrder: existing.length });
  revalidatePath("/projects");
}

export async function deleteMilestone(milestoneId: number) {
  const userId = await requireUserId();
  const [m] = await db
    .select({ id: s.projectMilestones.id })
    .from(s.projectMilestones)
    .innerJoin(s.projects, eq(s.projects.id, s.projectMilestones.projectId))
    .where(and(eq(s.projectMilestones.id, id.parse(milestoneId)), eq(s.projects.userId, userId)));
  if (m) await db.delete(s.projectMilestones).where(eq(s.projectMilestones.id, m.id));
  revalidatePath("/projects");
}

const lines = z.string().max(5000).transform((t) => t.split("\n").map((x) => x.trim()).filter(Boolean));
const create = z.object({
  title: z.string().trim().min(2).max(200),
  description: z.string().trim().min(1).max(5000),
  difficulty: z.enum(["beginner", "intermediate", "advanced"]),
  estimatedHours: z.number().int().min(1).max(1000),
  learningObjectives: lines,
  acceptanceCriteria: lines,
  testingRequirements: lines,
  milestones: lines,
  skillIds: z.array(z.string().max(100)).max(20),
});

export async function createProject(raw: z.input<typeof create>) {
  const userId = await requireUserId();
  const v = create.parse(raw);
  const cur = await getCurriculum();
  const [p] = await db
    .insert(s.projects)
    .values({ userId, title: v.title, description: v.description, difficulty: v.difficulty, estimatedHours: v.estimatedHours, learningObjectives: v.learningObjectives, acceptanceCriteria: v.acceptanceCriteria, testingRequirements: v.testingRequirements, isCustom: true })
    .returning({ id: s.projects.id });
  if (v.milestones.length) await db.insert(s.projectMilestones).values(v.milestones.map((title, i) => ({ projectId: p.id, title, sortOrder: i })));
  const skills = v.skillIds.filter((k) => cur.skillById.has(k));
  if (skills.length) await db.insert(s.projectSkills).values(skills.map((skillId) => ({ projectId: p.id, skillId }))).onConflictDoNothing();
  revalidatePath("/projects");
  return p.id;
}

export async function deleteProject(projectId: number) {
  const userId = await requireUserId();
  const p = await ownProject(userId, projectId);
  if (!p.isCustom) throw new Error("Predefined projects can be reset to not started, not deleted.");
  await db.delete(s.projects).where(and(eq(s.projects.userId, userId), eq(s.projects.id, p.id)));
  revalidatePath("/projects");
}
