// Deterministic 52-week roadmap. Skills are interleaved by track weight while
// respecting prerequisites. Each lesson week focuses on two (sometimes three) tracks.
// Every 13th week is a milestone week: review, quarterly assessment, project push.

export interface RoadmapSkill {
  id: string;
  trackId: string;
  tier: number;
  sortOrder: number;
  prereqs: string[];
}

export interface RoadmapWeek {
  week: number; // 1-based
  milestone: boolean;
  quarter: number; // 1..4 (5+ for overflow)
  focusTracks: string[];
  skillIds: string[];
}

export const WEEKS = 52;
export const LESSONS_PER_WEEK = 3;
export const MILESTONE_WEEKS = new Set([13, 26, 39, 52]);

export interface BuildOptions {
  /** Skills already completed, in completion order. They are placed first so history stays stable. */
  completedInOrder?: string[];
  lessonsPerWeek?: number;
}

export function buildRoadmap(
  skills: RoadmapSkill[],
  weights: Record<string, number>,
  opts: BuildOptions = {},
): RoadmapWeek[] {
  const perWeek = opts.lessonsPerWeek ?? LESSONS_PER_WEEK;
  const byId = new Map(skills.map((s) => [s.id, s]));
  const weekOf = new Map<string, number>();
  const weeks: RoadmapWeek[] = [];

  const remaining = new Map<string, RoadmapSkill[]>();
  for (const s of [...skills].sort((a, b) => a.tier - b.tier || a.sortOrder - b.sortOrder)) {
    if (!remaining.has(s.trackId)) remaining.set(s.trackId, []);
    remaining.get(s.trackId)!.push(s);
  }
  const take = (s: RoadmapSkill, week: number) => {
    weekOf.set(s.id, week);
    const list = remaining.get(s.trackId)!;
    list.splice(list.indexOf(s), 1);
  };

  let week = 0;
  const nextWeek = (): RoadmapWeek => {
    week++;
    while (MILESTONE_WEEKS.has(week)) {
      weeks.push({ week, milestone: true, quarter: quarterOf(week), focusTracks: [], skillIds: [] });
      week++;
    }
    const w: RoadmapWeek = { week, milestone: false, quarter: quarterOf(week), focusTracks: [], skillIds: [] };
    weeks.push(w);
    return w;
  };

  // 1) Pin completed skills first, packed into early weeks.
  const completed = (opts.completedInOrder ?? []).filter((id) => byId.has(id));
  for (let i = 0; i < completed.length; i += perWeek) {
    const w = nextWeek();
    for (const id of completed.slice(i, i + perWeek)) {
      const s = byId.get(id)!;
      take(s, w.week);
      w.skillIds.push(id);
      if (!w.focusTracks.includes(s.trackId)) w.focusTracks.push(s.trackId);
    }
  }

  // 2) Weighted interleaving for the rest.
  const credit = new Map<string, number>([...remaining.keys()].map((t) => [t, 0]));
  const totalLeft = () => [...remaining.values()].reduce((n, l) => n + l.length, 0);

  let guard = 0;
  while (totalLeft() > 0 && guard++ < 1000) {
    const w = nextWeek();
    // A prereq counts if it is scheduled earlier, or earlier in this same week.
    const isAvailable = (s: RoadmapSkill) =>
      s.prereqs.every((p) => !byId.has(p) || (weekOf.has(p) && weekOf.get(p)! <= w.week));
    const available = (t: string) => (remaining.get(t) ?? []).filter(isAvailable);

    const active = [...remaining.entries()].filter(([, l]) => l.length > 0).map(([t]) => t);
    const activeWeight = active.reduce((n, t) => n + Math.max(0, weights[t] ?? 0), 0);
    for (const t of active) credit.set(t, (credit.get(t) ?? 0) + Math.max(0, weights[t] ?? 0));
    const cost = activeWeight > 0 ? activeWeight / perWeek : 1;

    const ranked = active
      .filter((t) => available(t).length > 0)
      .sort((a, b) => (credit.get(b)! - credit.get(a)!) || a.localeCompare(b));
    const positive = ranked.filter((t) => (weights[t] ?? 0) > 0);
    const order = [...positive, ...ranked.filter((t) => !positive.includes(t))];

    const plan: [string, number][] = [];
    if (order[0]) plan.push([order[0], perWeek - 1]);
    if (order[1]) plan.push([order[1], 1]);

    const pick = (t: string, n: number) => {
      let picked = 0;
      while (picked < n && w.skillIds.length < perWeek) {
        const s = available(t)[0];
        if (!s) break;
        take(s, w.week);
        w.skillIds.push(s.id);
        picked++;
      }
      if (picked > 0) {
        if (!w.focusTracks.includes(t)) w.focusTracks.push(t);
        credit.set(t, credit.get(t)! - picked * cost);
      }
    };
    for (const [t, n] of plan) pick(t, n);
    // Fill any gap (e.g. primary track ran out of available skills).
    for (const t of order) {
      if (w.skillIds.length >= perWeek) break;
      pick(t, perWeek - w.skillIds.length);
    }
    if (w.skillIds.length === 0) break; // unreachable prerequisites: stop rather than loop
  }

  // Always show a full year, even if the content finished early.
  while (weeks.length < WEEKS) {
    week++;
    weeks.push({ week, milestone: MILESTONE_WEEKS.has(week), quarter: quarterOf(week), focusTracks: [], skillIds: [] });
  }
  return weeks;
}

function quarterOf(week: number) {
  return Math.ceil(week / 13);
}

/** First week that still has unfinished lessons; milestone weeks are skipped. */
export function currentWeek(roadmap: RoadmapWeek[], done: Set<string>): RoadmapWeek | undefined {
  return roadmap.find((w) => !w.milestone && w.skillIds.some((id) => !done.has(id)));
}

/** Projected completion date for the remaining roadmap, given recent pace (lessons per week). */
/** Below one lesson a week there is too little history to extrapolate a date from. */
export const MIN_PROJECTABLE_PACE = 1;

export function projectedFinish(remainingLessons: number, lessonsPerWeekPace: number, today: Date): Date | null {
  if (remainingLessons === 0) return today;
  if (lessonsPerWeekPace < MIN_PROJECTABLE_PACE) return null;
  const weeksNeeded = remainingLessons / lessonsPerWeekPace;
  return new Date(today.getTime() + weeksNeeded * 7 * 86_400_000);
}

/** Detects prerequisite cycles; returns the ids involved in one, or null. */
export function findCycle(skills: RoadmapSkill[]): string[] | null {
  const byId = new Map(skills.map((s) => [s.id, s]));
  const state = new Map<string, 1 | 2>();
  const stack: string[] = [];
  const visit = (id: string): string[] | null => {
    if (state.get(id) === 2) return null;
    if (state.get(id) === 1) return stack.slice(stack.indexOf(id)).concat(id);
    state.set(id, 1);
    stack.push(id);
    for (const p of byId.get(id)?.prereqs ?? []) {
      if (!byId.has(p)) continue;
      const c = visit(p);
      if (c) return c;
    }
    stack.pop();
    state.set(id, 2);
    return null;
  };
  for (const s of skills) {
    const c = visit(s.id);
    if (c) return c;
  }
  return null;
}
