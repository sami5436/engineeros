import "server-only";
import { and, eq, inArray } from "drizzle-orm";
import { db, schema as s } from "@/db";
import { NODE_CROWNS, NODE_PASS_RATIO } from "@/lib/core/drill";
import { getCurriculum, getLessonProgress, getRoadmap } from "@/lib/data";

export interface PathNode {
  skillId: string;
  name: string;
  trackId: string;
  week: number;
  passes: number;
  unlocked: boolean;
  lessonDone: boolean;
}

/** The drill path follows the user's roadmap order. A node unlocks when the previous node is passed once or its lesson is done. */
export async function getDrillPath(userId: string) {
  const [cur, rm, progress] = await Promise.all([getCurriculum(), getRoadmap(userId), getLessonProgress(userId)]);
  const attempts = await db
    .select({ skillId: s.assessmentAttempts.lessonId, correct: s.assessmentAttempts.correct, total: s.assessmentAttempts.total })
    .from(s.assessmentAttempts)
    .where(and(eq(s.assessmentAttempts.userId, userId), eq(s.assessmentAttempts.kind, "drill")));
  const passes = new Map<string, number>();
  for (const a of attempts) if (a.skillId && a.correct / a.total >= NODE_PASS_RATIO) passes.set(a.skillId, (passes.get(a.skillId) ?? 0) + 1);

  const nodes: PathNode[] = [];
  for (const w of rm.roadmap) {
    for (const id of w.skillIds) {
      const k = cur.skillById.get(id);
      if (!k) continue;
      const prev = nodes.at(-1);
      const lessonDone = progress.get(id)?.status === "done";
      nodes.push({
        skillId: id,
        name: k.name,
        trackId: k.trackId,
        week: w.week,
        passes: passes.get(id) ?? 0,
        lessonDone,
        unlocked: !prev || prev.passes > 0 || lessonDone || (passes.get(id) ?? 0) > 0 || prev.lessonDone,
      });
    }
  }
  const current = nodes.find((n) => n.unlocked && n.passes < NODE_CROWNS) ?? nodes.at(-1);
  return { nodes, current, crowns: NODE_CROWNS };
}

export async function getQuestionsForSkills(skillIds: string[]) {
  if (skillIds.length === 0) return [];
  return db
    .select({ id: s.questions.id, skillId: s.questions.skillId, type: s.questions.type, prompt: s.questions.prompt, code: s.questions.code, options: s.questions.options })
    .from(s.questions)
    .where(inArray(s.questions.skillId, skillIds));
}
