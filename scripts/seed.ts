// Seeds global curriculum data. Idempotent: upserts by stable ids, so it is safe to rerun
// after editing content. User progress is never touched.
import { config } from "dotenv";
config({ path: ".env.local" });

import { neon } from "@neondatabase/serverless";
import { eq, inArray, isNull, notInArray, sql } from "drizzle-orm";
import { drizzle } from "drizzle-orm/neon-http";
import * as schema from "../src/db/schema";
import { careerPaths } from "../src/content/careers";
import { allDrillUnits } from "../src/content/drill";
import { allLessons } from "../src/content/lessons";
import { promptTemplates } from "../src/content/prompts";
import { resources } from "../src/content/resources";
import { skills } from "../src/content/skills";
import { tracks } from "../src/content/tracks";
import { buildRoadmap } from "../src/lib/core/roadmap";

const db = drizzle(neon(process.env.DATABASE_URL!), { schema });
const chunk = <T,>(a: T[], n = 200) => Array.from({ length: Math.ceil(a.length / n) }, (_, i) => a.slice(i * n, i * n + n));

async function main() {
  const missing = skills.filter((s) => !allLessons.some((l) => l.skillId === s.id));
  if (missing.length) throw new Error(`Skills without lessons: ${missing.map((s) => s.id).join(", ")}`);

  console.log("tracks");
  for (const [i, t] of tracks.entries()) {
    const row = { id: t.id, code: t.code, name: t.name, description: t.description, defaultWeight: t.defaultWeight, color: t.color, sortOrder: i };
    await db.insert(schema.tracks).values(row).onConflictDoUpdate({ target: schema.tracks.id, set: row });
  }

  console.log("skills");
  const skillRows = skills.map((s, i) => ({ id: s.id, trackId: s.trackId, name: s.name, summary: s.summary, tier: s.tier, sortOrder: i }));
  for (const c of chunk(skillRows)) {
    await db.insert(schema.skills).values(c).onConflictDoUpdate({
      target: schema.skills.id,
      set: { trackId: sql`excluded.track_id`, name: sql`excluded.name`, summary: sql`excluded.summary`, tier: sql`excluded.tier`, sortOrder: sql`excluded.sort_order` },
    });
  }
  await db.delete(schema.skillPrerequisites);
  await db.insert(schema.skillPrerequisites).values(skills.flatMap((s) => s.prereqs.map((p) => ({ skillId: s.id, prereqId: p }))));

  console.log("resources");
  for (const r of resources) {
    await db.insert(schema.resources).values(r).onConflictDoUpdate({ target: schema.resources.id, set: r });
  }

  console.log("lessons");
  const weights = Object.fromEntries(tracks.map((t) => [t.id, t.defaultWeight]));
  const roadmap = buildRoadmap(skills.map((s, i) => ({ id: s.id, trackId: s.trackId, tier: s.tier, sortOrder: i, prereqs: s.prereqs })), weights);
  const weekOf = new Map(roadmap.flatMap((w) => w.skillIds.map((id) => [id, w.week] as const)));
  for (const l of allLessons) {
    const row = {
      id: l.skillId,
      skillId: l.skillId,
      title: l.title,
      objective: l.objective,
      explanation: l.explanation,
      whyItMatters: l.whyItMatters,
      estimatedMinutes: l.estimatedMinutes,
      exercise: l.exercise,
      advancedChallenge: l.advancedChallenge,
      defaultWeek: weekOf.get(l.skillId) ?? 53,
    };
    await db.insert(schema.lessons).values(row).onConflictDoUpdate({ target: schema.lessons.id, set: row });
  }
  await db.delete(schema.lessonResources);
  await db.insert(schema.lessonResources).values(allLessons.flatMap((l) => [...new Set(l.resourceIds)].map((r) => ({ lessonId: l.skillId, resourceId: r }))));

  console.log("questions");
  // Upsert by (lesson, source, level, sortOrder) so user question history survives content edits.
  const existing = await db
    .select({ id: schema.questions.id, lessonId: schema.questions.lessonId, source: schema.questions.source, level: schema.questions.level, sortOrder: schema.questions.sortOrder })
    .from(schema.questions);
  const key = (lessonId: string, source: string, level: number | null, i: number) => `${lessonId}#${source}#${level ?? 0}#${i}`;
  const existingByKey = new Map(existing.map((q) => [key(q.lessonId, q.source, q.level, q.sortOrder), q.id]));
  type QRow = typeof schema.questions.$inferInsert;
  const rows: QRow[] = [];
  for (const l of allLessons) {
    for (const [i, q] of l.questions.entries()) {
      rows.push({ lessonId: l.skillId, skillId: l.skillId, type: q.type, prompt: q.prompt, code: q.code ?? null, options: q.options ?? null, answer: q.answer, explanation: q.explanation, sortOrder: i, source: "lesson", level: null, teach: null });
    }
  }
  for (const u of allDrillUnits) {
    u.levels.forEach((steps, li) =>
      steps.forEach((st, i) => {
        const q = st.question;
        rows.push({ lessonId: u.skillId, skillId: u.skillId, type: q.type, prompt: q.prompt, code: q.code ?? null, options: q.options ?? null, answer: q.answer, explanation: q.explanation, sortOrder: i, source: "drill", level: li + 1, teach: st.teach });
      }),
    );
  }
  const keep: number[] = [];
  const updates = rows.flatMap((r) => {
    const id = existingByKey.get(key(r.lessonId, r.source!, r.level ?? null, r.sortOrder));
    return id ? [{ id, r }] : [];
  });
  for (const c of chunk(updates, 100)) {
    await db.batch(c.map(({ id, r }) => db.update(schema.questions).set(r).where(eq(schema.questions.id, id))) as [never, ...never[]]);
    keep.push(...c.map((u) => u.id));
  }
  const inserts = rows.filter((r) => !existingByKey.has(key(r.lessonId, r.source!, r.level ?? null, r.sortOrder)));
  for (const c of chunk(inserts, 200)) {
    const ins = await db.insert(schema.questions).values(c).returning({ id: schema.questions.id });
    keep.push(...ins.map((x) => x.id));
  }
  if (keep.length) await db.delete(schema.questions).where(notInArray(schema.questions.id, keep));

  console.log("flashcards");
  const seeded = await db.select().from(schema.flashcards).where(isNull(schema.flashcards.userId));
  const seededKey = new Map(seeded.map((f) => [`${f.skillId}#${f.front}`, f.id]));
  const keepCards: number[] = [];
  for (const l of allLessons) {
    for (const f of l.flashcards) {
      const id = seededKey.get(`${l.skillId}#${f.front}`);
      if (id) {
        await db.update(schema.flashcards).set({ back: f.back }).where(eq(schema.flashcards.id, id));
        keepCards.push(id);
      } else {
        const [ins] = await db.insert(schema.flashcards).values({ skillId: l.skillId, front: f.front, back: f.back }).returning({ id: schema.flashcards.id });
        keepCards.push(ins.id);
      }
    }
  }
  const staleCards = seeded.filter((f) => !keepCards.includes(f.id)).map((f) => f.id);
  if (staleCards.length) await db.delete(schema.flashcards).where(inArray(schema.flashcards.id, staleCards));

  console.log("career paths");
  for (const [i, p] of careerPaths.entries()) {
    const [row] = await db
      .insert(schema.careerPaths)
      .values({ slug: p.slug, name: p.name, description: p.description, sortOrder: i })
      .onConflictDoUpdate({ target: schema.careerPaths.slug, set: { name: p.name, description: p.description, sortOrder: i } })
      .returning({ id: schema.careerPaths.id });
    await db.delete(schema.careerPathTrackWeights).where(eq(schema.careerPathTrackWeights.careerPathId, row.id));
    await db.insert(schema.careerPathTrackWeights).values(Object.entries(p.trackWeights).map(([trackId, weight]) => ({ careerPathId: row.id, trackId, weight })));
    await db.delete(schema.careerCompetencies).where(eq(schema.careerCompetencies.careerPathId, row.id));
    for (const [j, c] of p.competencies.entries()) {
      const [comp] = await db
        .insert(schema.careerCompetencies)
        .values({ careerPathId: row.id, name: c.name, description: c.description, requiredLevel: c.requiredLevel, sortOrder: j })
        .returning({ id: schema.careerCompetencies.id });
      await db.insert(schema.competencySkills).values([...new Set(c.skillIds)].map((skillId) => ({ competencyId: comp.id, skillId })));
    }
  }

  console.log("prompt templates");
  const seededPrompts = await db.select({ id: schema.promptTemplates.id, slug: schema.promptTemplates.slug }).from(schema.promptTemplates).where(isNull(schema.promptTemplates.userId));
  const promptBySlug = new Map(seededPrompts.map((p) => [p.slug, p.id]));
  for (const p of promptTemplates) {
    const row = { slug: p.slug, category: p.category, title: p.title, template: p.template, instructions: p.instructions, expectedOutput: p.expectedOutput, pitfalls: p.pitfalls };
    const id = promptBySlug.get(p.slug);
    if (id) await db.update(schema.promptTemplates).set(row).where(eq(schema.promptTemplates.id, id));
    else await db.insert(schema.promptTemplates).values(row);
  }

  const counts = await db.execute(sql`select
    (select count(*) from skills) as skills, (select count(*) from lessons) as lessons,
    (select count(*) from questions where source = 'lesson') as questions, (select count(*) from questions where source = 'drill') as drill_steps, (select count(*) from flashcards where user_id is null) as flashcards,
    (select count(*) from resources) as resources, (select count(*) from career_paths) as careers,
    (select count(*) from prompt_templates where user_id is null) as prompts`);
  console.log(counts.rows[0]);
}

main().then(() => process.exit(0), (e) => { console.error(e); process.exit(1); });
