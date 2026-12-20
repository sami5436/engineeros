import { eq } from "drizzle-orm";
import { PageHeader } from "@/components/common/ui-bits";
import { SkillTree } from "@/components/skills/skill-tree";
import { db, schema as s } from "@/db";
import { getCurriculum, getDrillStatsBySkill, getLessonProgress, getMasteryRows, getSkillLevels } from "@/lib/data";
import { requireUserId } from "@/lib/session";

export const metadata = { title: "Skill Tree" };

const PATHWAYS = [
  { name: "C++ to real-time robotics", ids: ["cpp-object-lifetime", "cpp-smart-pointers", "cpp-thread-safety", "rtos-scheduling", "rtos-deadlines", "rtos-determinism", "rob-realtime"] },
  { name: "Linux to AI infrastructure", ids: ["linux-internals", "linux-processes-threads", "linux-posix", "linux-embedded", "gpu-cuda-fundamentals", "gpu-ai-infra"] },
  { name: "Python to forward deployed engineering", ids: ["fde-python", "fde-llm-apis", "fde-tool-calling", "fde-enterprise-integrations", "fde-system-design", "fde-solution-architecture", "fde-business-to-engineering"] },
];

export default async function SkillsPage() {
  const userId = await requireUserId();
  const [cur, levels, progress, mastery, drill, projectRows] = await Promise.all([
    getCurriculum(),
    getSkillLevels(userId),
    getLessonProgress(userId),
    getMasteryRows(userId),
    getDrillStatsBySkill(userId),
    db
      .select({ skillId: s.projectSkills.skillId, title: s.projects.title, status: s.projects.status })
      .from(s.projectSkills)
      .innerJoin(s.projects, eq(s.projects.id, s.projectSkills.projectId))
      .where(eq(s.projects.userId, userId)),
  ]);

  const nodes = cur.skills.map((k) => {
    const lp = progress.get(k.id);
    const m = mastery.get(k.id);
    const d = drill.get(k.id);
    const lv = levels.get(k.id)!;
    return {
      id: k.id,
      name: k.name,
      summary: k.summary,
      trackId: k.trackId,
      tier: k.tier,
      prereqs: k.prereqs,
      level: lv.level,
      earned: lv.earned,
      selfAssessed: lv.selfAssessed,
      lessonStatus: lp?.status ?? "not_started",
      quizBest: lp?.quizBest ?? null,
      exerciseDone: lp?.exerciseDone ?? false,
      challengeDone: lp?.challengeDone ?? false,
      drill: d ? { correct: d.correct, total: d.total } : null,
      lastReviewedAt: m?.lastReviewedAt?.toISOString() ?? null,
      nextReviewAt: m?.nextReviewAt?.toISOString() ?? null,
      notes: m?.notes ?? "",
      evidence: m?.evidence ?? "",
      projects: projectRows.filter((p) => p.skillId === k.id).map((p) => ({ title: p.title, status: p.status })),
    };
  });

  return (
    <div>
      <PageHeader title="Skill tree" description="141 skills across 8 tracks. Hover a skill to trace prerequisites and what it unlocks; click for details. Mastery is earned from evidence: lessons, quizzes, exercises and projects, never from reading alone." />
      <SkillTree
        tracks={cur.tracks.map((t) => ({ id: t.id, code: t.code, name: t.name, color: t.color }))}
        nodes={nodes}
        pathways={PATHWAYS.map((p) => ({ ...p, ids: p.ids.filter((id) => cur.skillById.has(id)) }))}
      />
    </div>
  );
}
