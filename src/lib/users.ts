import "server-only";
import { eq, sql } from "drizzle-orm";
import { db, schema } from "@/db";
import { projects as projectSeeds } from "@/content/projects";

export async function upsertUser(input: {
  provider: string;
  providerAccountId: string;
  name: string | null;
  email: string | null;
  image: string | null;
}): Promise<string> {
  const [row] = await db
    .insert(schema.users)
    .values(input)
    .onConflictDoUpdate({
      target: [schema.users.provider, schema.users.providerAccountId],
      set: { name: input.name, email: input.email, image: input.image },
    })
    .returning({ id: schema.users.id });
  return row.id;
}

// First-visit setup: preferences, default track weights, and the predefined project portfolio.
export async function ensureProvisioned(userId: string): Promise<void> {
  const existing = await db
    .select({ userId: schema.userPreferences.userId })
    .from(schema.userPreferences)
    .where(eq(schema.userPreferences.userId, userId))
    .limit(1);
  if (existing.length) return;

  const tracks = await db.select().from(schema.tracks);
  await db.batch([
    db.insert(schema.userPreferences).values({ userId }).onConflictDoNothing(),
    db
      .insert(schema.userTrackWeights)
      .values(tracks.map((t) => ({ userId, trackId: t.id, weight: t.defaultWeight })))
      .onConflictDoNothing(),
  ]);

  for (const p of projectSeeds) {
    const [proj] = await db
      .insert(schema.projects)
      .values({
        userId,
        slug: p.slug,
        title: p.title,
        description: p.description,
        difficulty: p.difficulty,
        learningObjectives: p.learningObjectives,
        acceptanceCriteria: p.acceptanceCriteria,
        testingRequirements: p.testingRequirements,
        estimatedHours: p.estimatedHours,
      })
      .onConflictDoNothing()
      .returning({ id: schema.projects.id });
    if (!proj) continue;
    await db.batch([
      db.insert(schema.projectMilestones).values(
        p.milestones.map((title, i) => ({ projectId: proj.id, title, sortOrder: i })),
      ),
      db
        .insert(schema.projectSkills)
        .values(p.skillIds.map((skillId) => ({ projectId: proj.id, skillId })))
        .onConflictDoNothing(),
    ]);
  }
}

export async function deleteAllUserData(userId: string) {
  await db.execute(sql`delete from users where id = ${userId}`);
}
