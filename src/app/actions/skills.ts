"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db, schema as s } from "@/db";
import { nextSkillReviewDays, validateSelfAssessment } from "@/lib/core/mastery";
import { getCurriculum, getSkillLevels } from "@/lib/data";
import { requireUserId } from "@/lib/session";

const input = z.object({
  skillId: z.string().max(100),
  level: z.number().int().min(0).max(5),
  evidence: z.string().max(5000).nullable(),
  notes: z.string().max(10000).nullable(),
});

/** Self-assessment. Claims above the evidence-earned level require written evidence. */
export async function setSkillMastery(raw: z.infer<typeof input>): Promise<{ ok: true } | { ok: false; error: string }> {
  const userId = await requireUserId();
  const v = input.parse(raw);
  const cur = await getCurriculum();
  if (!cur.skillById.has(v.skillId)) return { ok: false, error: "Unknown skill" };
  const earned = (await getSkillLevels(userId)).get(v.skillId)?.earned ?? 0;
  const err = validateSelfAssessment(v.level, earned, v.evidence);
  if (err) return { ok: false, error: err };
  const now = new Date();
  const next = new Date(now.getTime() + nextSkillReviewDays(v.level) * 86_400_000);
  const values = { level: v.level, evidence: v.evidence, notes: v.notes, lastReviewedAt: now, nextReviewAt: next, updatedAt: now };
  await db
    .insert(s.userSkillMastery)
    .values({ userId, skillId: v.skillId, ...values })
    .onConflictDoUpdate({ target: [s.userSkillMastery.userId, s.userSkillMastery.skillId], set: values });
  revalidatePath("/skills");
  revalidatePath("/career");
  return { ok: true };
}
