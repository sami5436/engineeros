import "server-only";
import { and, asc, eq, inArray } from "drizzle-orm";
import { db, schema as s } from "@/db";
import { levelForPasses, levelPassed, NODE_CROWNS } from "@/lib/core/drill";
import { getCurriculum, getRoadmap } from "@/lib/data";

export interface PathNode {
  skillId: string;
  name: string;
  trackId: string;
  week: number;
  passes: number; // levels passed, 0 to 3
  level: 1 | 2 | 3 | null; // level up next, null when the unit is complete
  unlocked: boolean;
}

/**
 * The drill is one fixed path in roadmap order. Each unit has 3 levels done in order;
 * the next unit opens only when the previous one is complete. No shuffling anywhere.
 */
export async function getDrillPath(userId: string) {
  const [cur, rm] = await Promise.all([getCurriculum(), getRoadmap(userId)]);
  const attempts = await db
    .select({ skillId: s.assessmentAttempts.lessonId, correct: s.assessmentAttempts.correct, total: s.assessmentAttempts.total })
    .from(s.assessmentAttempts)
    .where(and(eq(s.assessmentAttempts.userId, userId), eq(s.assessmentAttempts.kind, "drill")));
  const passes = new Map<string, number>();
  for (const a of attempts) if (a.skillId && levelPassed(a.correct, a.total)) passes.set(a.skillId, Math.min(NODE_CROWNS, (passes.get(a.skillId) ?? 0) + 1));

  const nodes: PathNode[] = [];
  for (const w of rm.roadmap) {
    for (const id of w.skillIds) {
      const k = cur.skillById.get(id);
      if (!k) continue;
      const prev = nodes.at(-1);
      const p = passes.get(id) ?? 0;
      nodes.push({
        skillId: id,
        name: k.name,
        trackId: k.trackId,
        week: w.week,
        passes: p,
        level: levelForPasses(p),
        unlocked: !prev || (prev.unlocked && prev.passes >= NODE_CROWNS) || p > 0,
      });
    }
  }
  const current = nodes.find((n) => n.unlocked && n.passes < NODE_CROWNS) ?? null;
  return { nodes, current, crowns: NODE_CROWNS };
}

const cols = { id: s.questions.id, skillId: s.questions.skillId, type: s.questions.type, prompt: s.questions.prompt, code: s.questions.code, options: s.questions.options, teach: s.questions.teach, level: s.questions.level };

/** The 4 steps of one level, in authored order. Skills without drill content fall back to their lesson quiz. */
export async function getLevelSteps(skillId: string, level: 1 | 2 | 3) {
  const steps = await db
    .select(cols)
    .from(s.questions)
    .where(and(eq(s.questions.skillId, skillId), eq(s.questions.source, "drill"), eq(s.questions.level, level)))
    .orderBy(asc(s.questions.sortOrder));
  if (steps.length) return { steps, fallback: false };
  const quiz = await db
    .select(cols)
    .from(s.questions)
    .where(and(eq(s.questions.skillId, skillId), eq(s.questions.source, "lesson")))
    .orderBy(asc(s.questions.sortOrder));
  return { steps: quiz, fallback: true };
}

/** Drill steps of the given skills, optionally only up to a level (for partially done units). */
export async function getDrillQuestions(skillIds: string[]) {
  if (skillIds.length === 0) return [];
  return db.select(cols).from(s.questions).where(and(inArray(s.questions.skillId, skillIds), eq(s.questions.source, "drill")));
}
