import { and, eq } from "drizzle-orm";
import { DrillRunner } from "@/components/drill/drill-runner";
import { db, schema as s } from "@/db";
import { buildDrill, hashSeed } from "@/lib/core/drill";
import { getPrefs, getStreak, getToday, getXpForDate } from "@/lib/data";
import { getDrillPath, getQuestionsForSkills } from "@/lib/drill-path";
import { requireUserId } from "@/lib/session";

export const metadata = { title: "Drill" };

export default async function DrillSessionPage({ searchParams }: PageProps<"/drill/session">) {
  const userId = await requireUserId();
  const sp = await searchParams;
  const mode = sp.mode === "review" ? "review" : "path";
  const { nodes, current } = await getDrillPath(userId);
  const requested = typeof sp.skill === "string" ? nodes.find((n) => n.skillId === sp.skill && n.unlocked) : undefined;
  const node = mode === "review" ? undefined : (requested ?? current);

  // Review pool: skills already practiced or learned, then nearby path skills to fill a short drill.
  const states = await db.select().from(s.userQuestionState).where(eq(s.userQuestionState.userId, userId));
  const stateMap = new Map(states.map((st) => [st.questionId, st]));
  const idx = node ? nodes.indexOf(node) : nodes.findIndex((n) => n === current);
  const practiced = nodes.filter((n) => n.passes > 0 || n.lessonDone).map((n) => n.skillId);
  const nearby = nodes.slice(Math.max(0, idx - 3), idx + 2).map((n) => n.skillId);
  const pool = await getQuestionsForSkills([...new Set([...practiced, ...nearby, ...(node ? [node.skillId] : [])])]);
  const practicedQs = pool.filter((q) => stateMap.has(q.id) || practiced.includes(q.skillId));
  const nodeQs = node ? pool.filter((q) => q.skillId === node.skillId) : [];

  const [today, prefs, streak] = await Promise.all([getToday(userId), getPrefs(userId), getStreak(userId)]);
  const attemptsToday = await db
    .select({ id: s.activityLog.id })
    .from(s.activityLog)
    .where(and(eq(s.activityLog.userId, userId), eq(s.activityLog.date, today), eq(s.activityLog.type, "drill")));
  const ids = buildDrill({
    nodeQuestions: nodeQs,
    reviewPool: practicedQs.length >= 4 ? practicedQs : pool,
    state: new Map(states.map((st) => [st.questionId, { questionId: st.questionId, box: st.box, dueAt: st.dueAt, wrongCount: st.wrongCount }])),
    now: new Date(),
    seed: hashSeed(`${userId}:${today}:${node?.skillId ?? "review"}:${attemptsToday.length}`),
  });
  const byId = new Map(pool.map((q) => [q.id, q]));
  const questions = ids.map((id) => byId.get(id)!).filter(Boolean);
  const xpToday = await getXpForDate(userId, today);

  return (
    <DrillRunner
      questions={questions.map(({ id, type, prompt, code, options }) => ({ id, type, prompt, code, options }))}
      nodeSkillId={node?.skillId ?? null}
      title={node ? node.name : "Spaced review"}
      xpToday={xpToday}
      xpGoal={prefs.dailyXpGoal}
      streak={streak.current}
      streakActiveToday={streak.activeToday}
    />
  );
}
