import "server-only";
import { and, eq, gte } from "drizzle-orm";
import { db, schema as s } from "@/db";
import { addDays, mondayOf, todayIn, type ISODate } from "@/lib/core/dates";
import { MASTERY_LEVELS } from "@/lib/core/mastery";
import { experimentSavings } from "@/lib/core/metrics";
import { getCurriculum, getMinutesByDate, getPrefs, getSkillLevels, getStreak, getToday, getLessonProgress } from "@/lib/data";

export const RANGES = ["week", "month", "quarter", "year"] as const;
export type Range = (typeof RANGES)[number];
const DAYS: Record<Range, number> = { week: 7, month: 30, quarter: 90, year: 365 };

export function parseRange(v: unknown): Range {
  return RANGES.includes(v as Range) ? (v as Range) : "month";
}

type Granularity = "day" | "week" | "month";
const bucketOf = (d: ISODate, g: Granularity) => (g === "day" ? d : g === "week" ? mondayOf(d) : d.slice(0, 7));

function buckets(from: ISODate, to: ISODate, g: Granularity): string[] {
  const out: string[] = [];
  if (g === "month") {
    let [y, m] = from.split("-").map(Number);
    const [ty, tm] = to.split("-").map(Number);
    while (y < ty || (y === ty && m <= tm)) {
      out.push(`${y}-${String(m).padStart(2, "0")}`);
      m += 1;
      if (m > 12) { m = 1; y += 1; }
    }
    return out;
  }
  let d = g === "week" ? mondayOf(from) : from;
  while (d <= to) {
    out.push(d);
    d = addDays(d, g === "week" ? 7 : 1);
  }
  return out;
}

export async function getAnalytics(userId: string, range: Range) {
  const [today, prefs, cur, levels, streak, progress] = await Promise.all([
    getToday(userId),
    getPrefs(userId),
    getCurriculum(),
    getSkillLevels(userId),
    getStreak(userId),
    getLessonProgress(userId),
  ]);
  const tz = prefs.timezone;
  const from = addDays(today, -(DAYS[range] - 1));
  const longRange = range === "quarter" || range === "year";
  const g: Granularity = longRange ? "week" : "day";
  const monthsBack = range === "year" ? 11 : 5;
  const [ty0, tm0] = today.split("-").map(Number);
  const idx = ty0 * 12 + (tm0 - 1) - monthsBack;
  const monthFrom = `${Math.floor(idx / 12)}-${String((idx % 12) + 1).padStart(2, "0")}`;
  const monthKeys = buckets(monthFrom, today, "month");
  const monthStart = `${monthKeys[0]}-01`;
  const dateIn = (d: Date) => todayIn(tz, d);

  const [sessions, heat, attempts, reviews, projects, experiments, achievements] = await Promise.all([
    db.select({ date: s.studySessions.date, minutes: s.studySessions.minutes, trackId: s.studySessions.trackId }).from(s.studySessions).where(and(eq(s.studySessions.userId, userId), gte(s.studySessions.date, from))),
    getMinutesByDate(userId, addDays(today, -7 * 52)),
    db.select({ kind: s.assessmentAttempts.kind, correct: s.assessmentAttempts.correct, total: s.assessmentAttempts.total, createdAt: s.assessmentAttempts.createdAt }).from(s.assessmentAttempts).where(and(eq(s.assessmentAttempts.userId, userId), gte(s.assessmentAttempts.createdAt, new Date(`${addDays(from, -1)}T00:00:00Z`)))),
    db.select({ rating: s.flashcardReviews.rating, at: s.flashcardReviews.reviewedAt }).from(s.flashcardReviews).where(and(eq(s.flashcardReviews.userId, userId), gte(s.flashcardReviews.reviewedAt, new Date(`${addDays(from, -1)}T00:00:00Z`)))),
    db.select({ status: s.projects.status, completedAt: s.projects.completedAt }).from(s.projects).where(eq(s.projects.userId, userId)),
    db.select().from(s.productivityExperiments).where(and(eq(s.productivityExperiments.userId, userId), gte(s.productivityExperiments.date, monthStart))),
    db.select({ date: s.workAchievements.date }).from(s.workAchievements).where(and(eq(s.workAchievements.userId, userId), gte(s.workAchievements.date, monthStart))),
  ]);

  // 1. Study minutes per day, plus weekly totals for long ranges.
  const dayMinutes = new Map<string, number>();
  for (const r of sessions) dayMinutes.set(r.date, (dayMinutes.get(r.date) ?? 0) + r.minutes);
  const dailyMinutes = buckets(from, today, "day").map((d) => ({ date: d, minutes: dayMinutes.get(d) ?? 0 }));
  const totalMinutes = dailyMinutes.reduce((n, d) => n + d.minutes, 0);
  const weeklyMinutes = longRange
    ? buckets(from, today, "week").map((w) => ({ week: w, minutes: dailyMinutes.filter((d) => mondayOf(d.date) === w).reduce((n, d) => n + d.minutes, 0) }))
    : [];

  // 2. Heatmap and streak.
  const heatValues: [string, number][] = [...heat.entries()];

  // 3. Time by track.
  const byTrack = new Map<string, number>();
  for (const r of sessions) byTrack.set(r.trackId ?? "none", (byTrack.get(r.trackId ?? "none") ?? 0) + r.minutes);
  const trackTime = [
    ...cur.tracks.map((t) => ({ name: t.code || t.name, full: t.name, value: byTrack.get(t.id) ?? 0, color: t.color })),
    ...(byTrack.has("none") ? [{ name: "Other", full: "No track", value: byTrack.get("none")!, color: "var(--muted-foreground)" }] : []),
  ].filter((t) => t.value > 0);

  // 4. Mastery distribution and average per track.
  const dist = MASTERY_LEVELS.map((l) => ({ name: `L${l.level}`, full: l.name, value: [...levels.values()].filter((v) => v.level === l.level).length, color: `var(--chart-${(l.level % 8) + 1})` }));
  const avgByTrack = cur.tracks.map((t) => {
    const ids = cur.skills.filter((k) => k.trackId === t.id).map((k) => levels.get(k.id)?.level ?? 0);
    return { name: t.code || t.name, full: t.name, value: ids.length ? Math.round((10 * ids.reduce((a, b) => a + b, 0)) / ids.length) / 10 : 0, color: t.color };
  });
  const anyMastery = [...levels.values()].some((v) => v.level > 0);

  // 5. Curriculum completion.
  const doneLessons = [...progress.values()].filter((p) => p.status === "done" && p.completedAt);
  const doneDates = doneLessons.map((p) => dateIn(p.completedAt!));
  let running = doneDates.filter((d) => d < from).length;
  const completion = buckets(from, today, g).map((b) => {
    running += doneDates.filter((d) => d >= from && bucketOf(d, g) === b).length;
    return { date: b, lessons: running };
  });
  const perTrack = cur.tracks.map((t) => {
    const lessons = cur.lessons.filter((l) => cur.skillById.get(l.skillId)?.trackId === t.id);
    const done = lessons.filter((l) => progress.get(l.id)?.status === "done").length;
    return { id: t.id, name: t.name, color: t.color, done, total: lessons.length };
  });

  // 6. Assessment accuracy by kind.
  const kinds = ["lesson", "drill", "weekly"] as const;
  const accAgg = new Map<string, { c: number; t: number }>();
  for (const a of attempts) {
    const d = dateIn(a.createdAt);
    if (d < from || !(kinds as readonly string[]).includes(a.kind)) continue;
    const k = `${bucketOf(d, g)}|${a.kind}`;
    const v = accAgg.get(k) ?? { c: 0, t: 0 };
    accAgg.set(k, { c: v.c + a.correct, t: v.t + a.total });
  }
  const accuracy = buckets(from, today, g).map((b) => {
    const row: Record<string, string | number | null> = { date: b };
    for (const k of kinds) {
      const v = accAgg.get(`${b}|${k}`);
      row[k] = v ? Math.round((100 * v.c) / v.t) : null;
    }
    return row;
  });
  const hasAccuracy = accAgg.size > 0;

  // 7. Flashcard retention per week.
  const revWeeks = new Map<string, number[]>();
  for (const r of reviews) {
    const d = dateIn(r.at);
    if (d < from) continue;
    revWeeks.set(mondayOf(d), [...(revWeeks.get(mondayOf(d)) ?? []), r.rating]);
  }
  const totalReviews = [...revWeeks.values()].reduce((n, a) => n + a.length, 0);
  const retention = buckets(from, today, "week").map((w) => {
    const r = revWeeks.get(w);
    return { week: w, retention: r && r.length ? Math.round((100 * r.filter((x) => x >= 2).length) / r.length) : null };
  });

  // 8. Projects.
  const statusCounts = [
    { name: "Not started", value: projects.filter((p) => p.status === "not_started").length, color: "var(--chart-3)" },
    { name: "In progress", value: projects.filter((p) => p.status === "in_progress").length, color: "var(--chart-2)" },
    { name: "Done", value: projects.filter((p) => p.status === "done").length, color: "var(--chart-1)" },
  ];
  const projDone = projects.filter((p) => p.completedAt).map((p) => dateIn(p.completedAt!));
  const projectsOverTime = monthKeys.map((m) => ({ month: m, completed: projDone.filter((d) => d.startsWith(m)).length }));

  // 9. Productivity (AI time saved per month).
  const prod = monthKeys.map((m) => {
    const inMonth = experiments.filter((e) => e.date.startsWith(m));
    const sum = (kind: "measured" | "estimated") => inMonth.filter((e) => e.baselineKind === kind).reduce((n, e) => n + experimentSavings(e).saved, 0);
    return { month: m, measured: sum("measured"), estimated: sum("estimated") };
  });

  // 10. Monthly accomplishments.
  const accomplishments = monthKeys.map((m) => ({ month: m, count: achievements.filter((a) => a.date.startsWith(m)).length }));

  return {
    today,
    range,
    longRange,
    streak,
    totalMinutes,
    dailyMinutes,
    weeklyMinutes,
    heatValues,
    trackTime,
    dist,
    avgByTrack,
    anyMastery,
    completion,
    hasCompletion: doneDates.length > 0,
    perTrack,
    accuracy,
    hasAccuracy,
    retention,
    totalReviews,
    statusCounts,
    projectCount: projects.length,
    projectsOverTime,
    prod,
    hasProd: experiments.length > 0,
    accomplishments,
    hasAccomplishments: achievements.length > 0,
    monthsLabel: `last ${monthKeys.length} months`,
  };
}
