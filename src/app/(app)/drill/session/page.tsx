import { eq } from "drizzle-orm";
import { DrillRunner, type DrillItem } from "@/components/drill/drill-runner";
import { DRILL_LEVEL_NAMES } from "@/content/types";
import { db, schema as s } from "@/db";
import { canRecall, hashSeed, pickReview, seededRandom, shuffle, REVIEW_SIZE } from "@/lib/core/drill";
import { getPrefs, getStreak, getToday, getXpForDate } from "@/lib/data";
import { getDrillPath, getDrillQuestions, getLevelSteps } from "@/lib/drill-path";
import { getChallengesDone } from "@/lib/game";
import { requireUserId } from "@/lib/session";

export const metadata = { title: "Drill" };

type Row = Awaited<ReturnType<typeof getDrillQuestions>>[number];

// Option order is fixed per question (same every time), so the answer is not always first.
function toItem(q: Row, kind: DrillItem["kind"]): DrillItem {
  const options = q.options && q.type !== "truefalse" ? shuffle(q.options, seededRandom(hashSeed(`opt:${q.id}`))) : q.options;
  const recall = (kind === "review" || q.level === 3) && canRecall(q);
  return { kind, recall, teach: q.teach, q: { id: q.id, type: q.type, prompt: q.prompt, code: q.code, options } };
}

export default async function DrillSessionPage({ searchParams }: PageProps<"/drill/session">) {
  const userId = await requireUserId();
  const sp = await searchParams;
  const reviewOnly = sp.mode === "review";
  const { nodes, current } = await getDrillPath(userId);
  const requested = typeof sp.skill === "string" ? nodes.find((n) => n.skillId === sp.skill && n.unlocked) : undefined;
  const node = reviewOnly ? null : (requested ?? current);
  const idx = node ? nodes.indexOf(node) : nodes.length;

  const states = await db.select().from(s.userQuestionState).where(eq(s.userQuestionState.userId, userId));
  const state = new Map(states.map((st) => [st.questionId, { questionId: st.questionId, box: st.box, dueAt: st.dueAt, wrongCount: st.wrongCount }]));

  // Review pool: levels already passed, on this unit and every unit before it.
  const done = nodes.slice(0, idx + 1).filter((n) => n.passes > 0);
  const passedBy = new Map(done.map((n) => [n.skillId, n.passes]));
  const reviewPool = (await getDrillQuestions(done.map((n) => n.skillId))).filter((q) => (q.level ?? 0) <= (passedBy.get(q.skillId) ?? 0));

  let items: DrillItem[] = [];
  let stepIds: number[] = [];
  let level: 1 | 2 | 3 | null = null;
  let title = "Spaced review";
  let subtitle = "Questions you have seen before, weakest first.";

  if (reviewOnly) {
    const ids = pickReview(reviewPool, state, new Date(), 10);
    const byId = new Map(reviewPool.map((q) => [q.id, q]));
    items = ids.map((id) => toItem(byId.get(id)!, "review"));
  } else if (node) {
    title = node.name;
    if (node.level) {
      level = node.level;
      const { steps, fallback } = await getLevelSteps(node.skillId, node.level);
      stepIds = steps.map((q) => q.id);
      subtitle = `Level ${node.level} of 3: ${DRILL_LEVEL_NAMES[node.level - 1]}${fallback ? " (quiz questions until this unit's teaching cards are written)" : ""}`;
      const older = pickReview(reviewPool, state, new Date(), REVIEW_SIZE, new Set(stepIds));
      const byId = new Map(reviewPool.map((q) => [q.id, q]));
      // New ideas first, older questions last, so a session never opens with a test.
      items = [...steps.map((q) => toItem(q, "learn")), ...older.map((id) => toItem(byId.get(id)!, "review"))];
    } else {
      // Completed unit: replay all three levels in order as practice. Not recorded as a level attempt.
      const all = (await getDrillQuestions([node.skillId])).sort((a, b) => (a.level ?? 0) - (b.level ?? 0) || a.id - b.id);
      items = all.map((q) => toItem(q, "learn"));
      subtitle = "Practice: you have finished this unit.";
    }
  }

  const [today, prefs, streak, challengesDone] = await Promise.all([getToday(userId), getPrefs(userId), getStreak(userId), getChallengesDone(userId)]);
  const xpToday = await getXpForDate(userId, today);

  return (
    <DrillRunner
      key={String(sp.run ?? "")} // a new run remounts the runner, since the route itself does not change
      items={items}
      nodeSkillId={node?.skillId ?? null}
      level={level}
      stepIds={stepIds}
      title={title}
      subtitle={subtitle}
      xpToday={xpToday}
      xpGoal={prefs.dailyXpGoal}
      streak={streak.current}
      streakActiveToday={streak.activeToday}
      challengesDone={challengesDone}
    />
  );
}
