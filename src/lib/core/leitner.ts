// Drill question memory: Leitner boxes. Right answers move a question up a box
// (seen less often); a miss sends it back to box 0.

export const BOX_INTERVAL_DAYS = [0, 1, 3, 7, 16, 35] as const;
export const MAX_BOX = BOX_INTERVAL_DAYS.length - 1;
const DAY = 86_400_000;

export function nextBox(box: number, correct: boolean): number {
  return correct ? Math.min(MAX_BOX, box + 1) : 0;
}

export function dueAtFor(box: number, now: Date): Date {
  if (box === 0) return new Date(now.getTime() + 10 * 60_000);
  return new Date(now.getTime() + BOX_INTERVAL_DAYS[box] * DAY);
}
