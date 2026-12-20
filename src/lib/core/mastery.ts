// Mastery is earned from evidence, never from "watched a tutorial".
export const MASTERY_LEVELS = [
  { level: 0, name: "Not started", hint: "No evidence yet." },
  { level: 1, name: "Familiar", hint: "Completed the lesson." },
  { level: 2, name: "Understand", hint: "Scored 75%+ on the lesson quiz or drill." },
  { level: 3, name: "Can implement independently", hint: "Completed the hands-on exercise." },
  { level: 4, name: "Can debug and optimize", hint: "Completed the advanced challenge or a project using it." },
  { level: 5, name: "Can teach and explain", hint: "Self-assessed with a written explanation as evidence." },
] as const;

export interface MasteryEvidence {
  lessonDone: boolean;
  quizBest: number | null; // percent
  drillCorrect: number;
  drillTotal: number;
  exerciseDone: boolean;
  challengeDone: boolean;
  projectDone: boolean;
}

export const PASS_PERCENT = 75;

export function earnedLevel(e: MasteryEvidence): number {
  if (!e.lessonDone && e.drillTotal === 0) return 0;
  let level = e.lessonDone ? 1 : 0;
  const drillPct = e.drillTotal >= 4 ? (100 * e.drillCorrect) / e.drillTotal : 0;
  const understands = (e.quizBest ?? 0) >= PASS_PERCENT || drillPct >= PASS_PERCENT;
  if (level >= 1 && understands) level = 2;
  if (level >= 2 && e.exerciseDone) level = 3;
  if (level >= 3 && (e.challengeDone || e.projectDone)) level = 4;
  return level;
}

/** Manual levels above the earned level need written evidence; level 5 always does. */
export function validateSelfAssessment(target: number, earned: number, evidence: string | null | undefined): string | null {
  if (!Number.isInteger(target) || target < 0 || target > 5) return "Level must be 0 to 5.";
  const words = (evidence ?? "").trim().split(/\s+/).filter(Boolean).length;
  if (target === 5 && words < 25) return "Level 5 needs a written explanation (25+ words) as evidence.";
  if (target > earned && words < 10) return `Your evidence supports level ${earned}. Describe what you built or debugged (10+ words) to claim level ${target}.`;
  return null;
}

/** Next review for a skill, scaled by mastery (stronger skills are revisited less often). */
export function nextSkillReviewDays(level: number): number {
  return [3, 5, 10, 21, 45, 90][Math.max(0, Math.min(5, level))];
}
