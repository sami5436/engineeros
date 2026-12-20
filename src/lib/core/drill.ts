// Builds a short daily drill: a few questions from the current path node plus spaced review.

export interface DrillQuestion {
  id: number;
  skillId: string;
}

export interface DrillState {
  questionId: number;
  box: number;
  dueAt: Date;
  wrongCount: number;
}

export const DRILL_SIZE = 8;

/** Mulberry32: tiny seeded PRNG so a day's drill is stable across reloads. */
export function seededRandom(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function hashSeed(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return h >>> 0;
}

export function shuffle<T>(items: T[], rand: () => number): T[] {
  const a = [...items];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export function buildDrill(opts: {
  nodeQuestions: DrillQuestion[]; // questions for the path node being practiced
  reviewPool: DrillQuestion[]; // questions from skills already practiced
  state: Map<number, DrillState>;
  now: Date;
  seed: number;
  size?: number;
}): number[] {
  const size = opts.size ?? DRILL_SIZE;
  const rand = seededRandom(opts.seed);
  const node = shuffle(opts.nodeQuestions, rand).slice(0, Math.min(5, size));
  const chosen = new Set(node.map((q) => q.id));

  const due = opts.reviewPool
    .filter((q) => !chosen.has(q.id))
    .map((q) => ({ q, s: opts.state.get(q.id) }))
    .filter(({ s }) => s && s.dueAt <= opts.now)
    .sort((a, b) => a.s!.box - b.s!.box || b.s!.wrongCount - a.s!.wrongCount || a.s!.dueAt.getTime() - b.s!.dueAt.getTime());
  const review = due.slice(0, size - node.length).map(({ q }) => q);
  review.forEach((q) => chosen.add(q.id));

  // Top up from the node (or anything unseen) if review was thin.
  const extra = shuffle(
    [...opts.nodeQuestions, ...opts.reviewPool].filter((q) => !chosen.has(q.id)),
    rand,
  ).slice(0, size - node.length - review.length);

  return shuffle([...node, ...review, ...extra], rand).map((q) => q.id);
}

export const XP = {
  perCorrect: 2,
  drillComplete: 5,
  perfectBonus: 5,
  lessonComplete: 20,
  exercise: 15,
  challenge: 20,
  flashcard: 1,
  weeklyPerCorrect: 2,
  milestone: 25,
  task: 5,
} as const;

export function drillXp(correct: number, total: number): number {
  return correct * XP.perCorrect + XP.drillComplete + (correct === total && total > 0 ? XP.perfectBonus : 0);
}

/** A node on the path counts as passed at 80%+. */
export const NODE_PASS_RATIO = 0.8;
export const NODE_CROWNS = 3; // passes needed to "complete" a node
