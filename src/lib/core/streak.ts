import { addDays, type ISODate } from "./dates";

export interface StreakInfo {
  current: number;
  longest: number;
  activeToday: boolean;
  shields: number; // missed days the streak can still absorb
}

export const SHIELD_EVERY = 7; // active days in a run per shield earned
export const MAX_SHIELDS = 2;

/**
 * A day counts if it has any qualifying activity. The streak survives until today ends.
 * Every 7 active days in a run earn a shield, and a missed day spends one instead of ending the run.
 * Shields are replayed from the dates alone, so there is nothing to store or keep in sync.
 */
export function computeStreak(activeDates: Iterable<ISODate>, today: ISODate): StreakInfo {
  const set = new Set([...activeDates].filter((d) => d <= today));
  const activeToday = set.has(today);
  const first = [...set].sort()[0];
  let current = 0;
  let longest = 0;
  let shields = 0;
  for (let d = first; d !== undefined && d <= today; d = addDays(d, 1)) {
    if (set.has(d)) {
      current++;
      longest = Math.max(longest, current);
      if (current % SHIELD_EVERY === 0) shields = Math.min(MAX_SHIELDS, shields + 1);
    } else if (d === today) {
      break; // today is not over yet
    } else if (shields > 0) {
      shields--;
    } else {
      current = 0;
    }
  }
  return { current, longest, activeToday, shields };
}
