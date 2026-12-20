"use server";

import { and, eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db, schema as s } from "@/db";
import { getCurriculum } from "@/lib/data";
import { COMPETENCIES, JOURNAL_CATEGORIES } from "@/components/journal/constants";
import { requireUserId } from "@/lib/session";

const id = z.number().int().positive();

const input = z.object({
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Invalid date"),
  category: z.enum(JOURNAL_CATEGORIES),
  title: z.string().trim().min(3).max(160),
  description: z.string().trim().max(3000).default(""),
  impact: z.string().trim().max(1500).default(""),
  minutesSaved: z.number().int().min(0).max(100000).nullable(),
  skillIds: z.array(z.string().max(100)).max(30).default([]),
  competencies: z.array(z.enum(COMPETENCIES)).max(COMPETENCIES.length).default([]),
});

async function validSkillIds(ids: string[]) {
  const cur = await getCurriculum();
  return [...new Set(ids)].filter((x) => cur.skillById.has(x));
}

async function writeTags(achievementId: number, skillIds: string[], competencies: string[]) {
  await db.delete(s.achievementSkills).where(eq(s.achievementSkills.achievementId, achievementId));
  await db.delete(s.achievementCompetencies).where(eq(s.achievementCompetencies.achievementId, achievementId));
  if (skillIds.length) await db.insert(s.achievementSkills).values(skillIds.map((skillId) => ({ achievementId, skillId })));
  const comps = [...new Set(competencies)];
  if (comps.length) await db.insert(s.achievementCompetencies).values(comps.map((competency) => ({ achievementId, competency })));
}

export async function createAchievement(raw: z.input<typeof input>) {
  const userId = await requireUserId();
  const { skillIds, competencies, ...v } = input.parse(raw);
  const [row] = await db.insert(s.workAchievements).values({ userId, ...v }).returning({ id: s.workAchievements.id });
  await writeTags(row.id, await validSkillIds(skillIds), competencies);
  revalidatePath("/journal");
}

export async function updateAchievement(achievementId: number, raw: z.input<typeof input>) {
  const userId = await requireUserId();
  const aid = id.parse(achievementId);
  const { skillIds, competencies, ...v } = input.parse(raw);
  const updated = await db
    .update(s.workAchievements)
    .set(v)
    .where(and(eq(s.workAchievements.id, aid), eq(s.workAchievements.userId, userId)))
    .returning({ id: s.workAchievements.id });
  if (updated.length === 0) throw new Error("Entry not found");
  await writeTags(aid, await validSkillIds(skillIds), competencies);
  revalidatePath("/journal");
}

export async function deleteAchievement(achievementId: number) {
  const userId = await requireUserId();
  const aid = id.parse(achievementId);
  // Tag rows cascade; the userId filter keeps this to the caller's own entry.
  await db.delete(s.workAchievements).where(and(eq(s.workAchievements.id, aid), eq(s.workAchievements.userId, userId)));
  revalidatePath("/journal");
}
