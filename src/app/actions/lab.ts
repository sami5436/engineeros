"use server";

import { and, eq, isNull, or, sql } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db, schema as s } from "@/db";
import { EXPERIMENT_CATEGORIES } from "@/components/lab/constants";
import { requireUserId } from "@/lib/session";

const id = z.number().int().positive();
const isoDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Invalid date");

/** A prompt is usable if it is seeded (userId null) or owned by the caller. */
async function assertVisiblePrompt(userId: string, promptId: number) {
  const [row] = await db
    .select({ id: s.promptTemplates.id })
    .from(s.promptTemplates)
    .where(and(eq(s.promptTemplates.id, promptId), or(isNull(s.promptTemplates.userId), eq(s.promptTemplates.userId, userId))));
  if (!row) throw new Error("Prompt not found");
}

export async function recordPromptUse(promptId: number) {
  const userId = await requireUserId();
  const pid = id.parse(promptId);
  await assertVisiblePrompt(userId, pid);
  const now = new Date();
  await db
    .insert(s.userPromptStats)
    .values({ userId, promptId: pid, useCount: 1, lastUsedAt: now })
    .onConflictDoUpdate({
      target: [s.userPromptStats.userId, s.userPromptStats.promptId],
      set: { useCount: sql`${s.userPromptStats.useCount} + 1`, lastUsedAt: now },
    });
  revalidatePath("/lab");
}

export async function setPromptFavorite(promptId: number, favorite: boolean) {
  const userId = await requireUserId();
  const pid = id.parse(promptId);
  const fav = z.boolean().parse(favorite);
  await assertVisiblePrompt(userId, pid);
  await db
    .insert(s.userPromptStats)
    .values({ userId, promptId: pid, favorite: fav })
    .onConflictDoUpdate({ target: [s.userPromptStats.userId, s.userPromptStats.promptId], set: { favorite: fav } });
  revalidatePath("/lab");
}

const promptInput = z.object({
  category: z.string().trim().min(2).max(40),
  title: z.string().trim().min(3).max(120),
  template: z.string().trim().min(10).max(6000),
  instructions: z.string().trim().max(2000).default(""),
  expectedOutput: z.string().trim().max(2000).default(""),
  pitfalls: z.array(z.string().trim().min(1).max(300)).max(20).default([]),
});

export async function createPrompt(input: z.input<typeof promptInput>) {
  const userId = await requireUserId();
  const v = promptInput.parse(input);
  await db.insert(s.promptTemplates).values({ userId, ...v });
  revalidatePath("/lab");
}

export async function deletePrompt(promptId: number) {
  const userId = await requireUserId();
  // Only the caller's own prompts; seeded rows (userId null) never match.
  await db.delete(s.promptTemplates).where(and(eq(s.promptTemplates.id, id.parse(promptId)), eq(s.promptTemplates.userId, userId)));
  revalidatePath("/lab");
}

const experimentInput = z.object({
  date: isoDate,
  category: z.enum(EXPERIMENT_CATEGORIES),
  description: z.string().trim().min(3).max(500),
  baselineMinutes: z.number().int().min(0).max(10000),
  baselineKind: z.enum(["estimated", "measured"]),
  aiMinutes: z.number().int().min(0).max(10000),
  verificationMinutes: z.number().int().min(0).max(10000),
  accuracy: z.number().int().min(1).max(5),
  lessons: z.string().trim().max(2000).default(""),
  wouldReuse: z.boolean(),
  promptId: id.nullable(),
});

export async function createExperiment(input: z.input<typeof experimentInput>) {
  const userId = await requireUserId();
  const v = experimentInput.parse(input);
  if (v.promptId !== null) await assertVisiblePrompt(userId, v.promptId);
  await db.insert(s.productivityExperiments).values({ userId, ...v });
  revalidatePath("/lab");
}

export async function deleteExperiment(experimentId: number) {
  const userId = await requireUserId();
  await db
    .delete(s.productivityExperiments)
    .where(and(eq(s.productivityExperiments.id, id.parse(experimentId)), eq(s.productivityExperiments.userId, userId)));
  revalidatePath("/lab");
}
