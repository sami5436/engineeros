import { addDays, type ISODate } from "./dates";

export interface StreakInfo {
  current: number;
  longest: number;
  activeToday: boolean;
}

/** A day counts if it has any qualifying activity. The streak survives until today ends. */
export function computeStreak(activeDates: Iterable<ISODate>, today: ISODate): StreakInfo {
  const set = new Set(activeDates);
  const activeToday = set.has(today);
  let current = 0;
  let cursor = activeToday ? today : addDays(today, -1);
  while (set.has(cursor)) {
    current++;
    cursor = addDays(cursor, -1);
  }
  const sorted = [...set].sort();
  let longest = 0;
  let run = 0;
  let prev: ISODate | null = null;
  for (const d of sorted) {
    run = prev && addDays(prev, 1) === d ? run + 1 : 1;
    longest = Math.max(longest, run);
    prev = d;
  }
  return { current, longest: Math.max(longest, current), activeToday };
}
