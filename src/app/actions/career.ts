"use server";

import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db, schema as s } from "@/db";
import { requireUserId } from "@/lib/session";

const input = z.object({ careerPathId: z.number().int().positive().nullable() });

/** Sets (or clears, with null) the primary career target. */
export async function setPrimaryCareer(raw: { careerPathId: number | null }) {
  const userId = await requireUserId();
  const { careerPathId } = input.parse(raw);
  if (careerPathId !== null) {
    const [p] = await db.select({ id: s.careerPaths.id }).from(s.careerPaths).where(eq(s.careerPaths.id, careerPathId));
    if (!p) throw new Error("Unknown career path");
  }
  await db.update(s.userPreferences).set({ careerPathId, updatedAt: new Date() }).where(eq(s.userPreferences.userId, userId));
  for (const path of ["/career", "/", "/roadmap", "/today"]) revalidatePath(path);
  return { ok: true as const };
}
