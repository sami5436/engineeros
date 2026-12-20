// Spaced repetition for flashcards: SM-2 (Wozniak, 1987) with the four-button
// Again/Hard/Good/Easy adaptation popularized by Anki.

export type Rating = 1 | 2 | 3 | 4; // Again, Hard, Good, Easy
export const RATING_LABELS: Record<Rating, string> = { 1: "Again", 2: "Hard", 3: "Good", 4: "Easy" };

export interface CardState {
  ease: number; // ease factor, >= 1.3
  intervalDays: number;
  reps: number; // consecutive successful reviews
  lapses: number;
}

export interface ScheduleResult extends CardState {
  dueAt: Date;
}

export const MIN_EASE = 1.3;
const DAY = 86_400_000;
const RELEARN_MS = 10 * 60_000;

export function schedule(card: CardState, rating: Rating, now: Date): ScheduleResult {
  let { ease, intervalDays, reps, lapses } = card;

  if (rating === 1) {
    lapses += 1;
    reps = 0;
    ease = Math.max(MIN_EASE, ease - 0.2);
    return { ease, intervalDays: 0, reps, lapses, dueAt: new Date(now.getTime() + RELEARN_MS) };
  }

  if (rating === 2) {
    ease = Math.max(MIN_EASE, ease - 0.15);
    intervalDays = reps === 0 ? 1 : Math.max(intervalDays + 1, Math.round(intervalDays * 1.2));
  } else if (rating === 3) {
    intervalDays = reps === 0 ? 1 : reps === 1 ? 6 : Math.round(intervalDays * ease);
  } else {
    ease = ease + 0.15;
    intervalDays = reps === 0 ? 4 : reps === 1 ? 8 : Math.round(intervalDays * ease * 1.3);
  }
  reps += 1;
  intervalDays = Math.min(intervalDays, 365);
  return { ease: round2(ease), intervalDays, reps, lapses, dueAt: new Date(now.getTime() + intervalDays * DAY) };
}

const round2 = (n: number) => Math.round(n * 100) / 100;

/** Share of reviews rated Hard/Good/Easy: a simple retention measure. */
export function retentionRate(ratings: number[]): number | null {
  if (ratings.length === 0) return null;
  return ratings.filter((r) => r >= 2).length / ratings.length;
}
