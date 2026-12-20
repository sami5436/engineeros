"use server";

import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db, schema as s } from "@/db";
import { requireUserId } from "@/lib/session";

const input = z.object({
  resourceId: z.string().min(1).max(200),
  bookmarked: z.boolean().optional(),
  status: z.enum(["none", "in_progress", "done"]).optional(),
});

/** Upserts the signed-in user's bookmark and/or status for one resource. */
export async function updateResourceProgress(raw: z.input<typeof input>) {
  const userId = await requireUserId();
  const { resourceId, bookmarked, status } = input.parse(raw);
  const [r] = await db.select({ id: s.resources.id }).from(s.resources).where(eq(s.resources.id, resourceId));
  if (!r) throw new Error("Unknown resource");
  const set = {
    ...(bookmarked !== undefined ? { bookmarked } : {}),
    ...(status !== undefined ? { status } : {}),
    updatedAt: new Date(),
  };
  await db
    .insert(s.resourceProgress)
    .values({ userId, resourceId, ...set })
    .onConflictDoUpdate({ target: [s.resourceProgress.userId, s.resourceProgress.resourceId], set });
  revalidatePath("/resources");
  return { ok: true as const };
}
