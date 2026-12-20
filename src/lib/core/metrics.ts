// Productivity experiments and career readiness calculations.

export interface Experiment {
  baselineMinutes: number;
  baselineKind: "estimated" | "measured";
  aiMinutes: number;
  verificationMinutes: number;
}

export function experimentSavings(e: Experiment) {
  const aiTotal = e.aiMinutes + e.verificationMinutes;
  const saved = e.baselineMinutes - aiTotal;
  const pct = e.baselineMinutes > 0 ? saved / e.baselineMinutes : 0;
  return { aiTotal, saved, pct };
}

export function summarizeExperiments(list: Experiment[]) {
  const sum = (kind: Experiment["baselineKind"]) => {
    const items = list.filter((e) => e.baselineKind === kind);
    const baseline = items.reduce((n, e) => n + e.baselineMinutes, 0);
    const saved = items.reduce((n, e) => n + experimentSavings(e).saved, 0);
    return { count: items.length, baseline, saved, pct: baseline > 0 ? saved / baseline : 0 };
  };
  return { measured: sum("measured"), estimated: sum("estimated") };
}

export interface CompetencyInput {
  requiredLevel: number;
  skillLevels: number[]; // user's mastery for the competency's skills
}

/** Average mastery across the competency's skills. */
export function competencyLevel(c: CompetencyInput): number {
  if (c.skillLevels.length === 0) return 0;
  return c.skillLevels.reduce((a, b) => a + b, 0) / c.skillLevels.length;
}

/** Self-assessment indicator 0-100: average of min(current/required, 1). Not a hiring probability. */
export function readinessIndicator(comps: CompetencyInput[]): number {
  if (comps.length === 0) return 0;
  const total = comps.reduce((n, c) => n + Math.min(1, competencyLevel(c) / Math.max(1, c.requiredLevel)), 0);
  return Math.round((100 * total) / comps.length);
}

/** Effective track weights: user weights blended 50/50 with the career target's weights. */
export function blendWeights(user: Record<string, number>, career: Record<string, number> | null): Record<string, number> {
  if (!career) return user;
  const out: Record<string, number> = {};
  for (const k of new Set([...Object.keys(user), ...Object.keys(career)])) {
    out[k] = Math.round(((user[k] ?? 0) + (career[k] ?? 0)) / 2);
  }
  return out;
}
