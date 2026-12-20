"use server";

import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { signOut } from "@/auth";
import { db, schema as s } from "@/db";
import { deleteAllUserData } from "@/lib/users";
import { requireUserId } from "@/lib/session";

const prefs = z.object({
  timezone: z.string().min(1).max(64).refine((tz) => {
    try {
      new Intl.DateTimeFormat("en-US", { timeZone: tz });
      return true;
    } catch {
      return false;
    }
  }, "Unknown timezone"),
  weeklyBudgetMinutes: z.number().int().min(30).max(3000),
  defaultSessionMinutes: z.union([z.literal(15), z.literal(30), z.literal(60), z.literal(120)]),
  dailyXpGoal: z.number().int().min(5).max(500),
  studyDays: z.array(z.number().int().min(0).max(6)).max(7),
});

export async function savePreferences(raw: z.infer<typeof prefs>) {
  const userId = await requireUserId();
  const v = prefs.parse(raw);
  await db.update(s.userPreferences).set({ ...v, studyDays: [...new Set(v.studyDays)].sort(), updatedAt: new Date() }).where(eq(s.userPreferences.userId, userId));
  revalidatePath("/", "layout");
}

const weights = z.record(z.string().max(20), z.number().int().min(0).max(100));

export async function saveTrackWeights(raw: z.infer<typeof weights>) {
  const userId = await requireUserId();
  const v = weights.parse(raw);
  const tracks = await db.select({ id: s.tracks.id }).from(s.tracks);
  const valid = tracks.filter((t) => t.id in v);
  if (valid.length === 0) throw new Error("No weights");
  await db.batch(
    valid.map((t) =>
      db
        .insert(s.userTrackWeights)
        .values({ userId, trackId: t.id, weight: v[t.id] })
        .onConflictDoUpdate({ target: [s.userTrackWeights.userId, s.userTrackWeights.trackId], set: { weight: v[t.id] } }),
    ) as [never, ...never[]],
  );
  revalidatePath("/", "layout");
}

export async function deleteAccount(confirmation: string) {
  const userId = await requireUserId();
  if (confirmation !== "delete my data") throw new Error("Type the confirmation phrase exactly.");
  await deleteAllUserData(userId);
  await signOut({ redirectTo: "/login" });
}
