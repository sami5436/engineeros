// Morning Drill logic: a fixed path of units, 3 levels each. New ideas first, then a few older questions.

import type { QuestionType } from "./grading";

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

/** The level a unit is on: passes 0, 1, 2 mean levels 1, 2, 3. Null once all 3 are passed. */
export function levelForPasses(passes: number): 1 | 2 | 3 | null {
  if (passes >= NODE_CROWNS) return null;
  return (Math.max(0, passes) + 1) as 1 | 2 | 3;
}

/** A level is passed with at least 75% of its steps right on the first try (3 of 4). */
export function levelPassed(correct: number, total: number): boolean {
  return total > 0 && correct >= Math.ceil(total * NODE_PASS_RATIO);
}

/**
 * Due review items in a fixed order: weakest box first, then the longest overdue, then id.
 * Nothing random, so the same state always gives the same review.
 */
export function pickReview(pool: DrillQuestion[], state: Map<number, DrillState>, now: Date, max: number, exclude: Set<number> = new Set()): number[] {
  return pool
    .filter((q) => !exclude.has(q.id))
    .map((q) => ({ q, s: state.get(q.id) }))
    .filter((x): x is { q: DrillQuestion; s: DrillState } => Boolean(x.s && x.s.dueAt <= now))
    .sort((a, b) => a.s.box - b.s.box || a.s.dueAt.getTime() - b.s.dueAt.getTime() || a.q.id - b.q.id)
    .slice(0, max)
    .map((x) => x.q.id);
}

/**
 * True when a question can be answered from memory with its options hidden.
 * "Which ..." questions usually compare the options, so they keep them.
 */
export function canRecall(q: { type: QuestionType; prompt: string }): boolean {
  if (q.type !== "mcq" && q.type !== "output") return false;
  return /\b(what|why|how)\b/i.test(q.prompt) && !/\b(which|options?|of these|following)\b/i.test(q.prompt);
}

export const REVIEW_SIZE = 3; // older questions added after the day's new ideas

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

export const NODE_PASS_RATIO = 0.75;
export const NODE_CROWNS = 3; // levels per unit
