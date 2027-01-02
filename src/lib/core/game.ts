// Arcade rules: ranks, daily quests, the weekly boss, badges and scoring. All pure, so the server can rescore every play.
import { diffDays, type ISODate } from "./dates";
import { hashSeed } from "./drill";

// ---------- ranks ----------

const TITLES: { from: number; title: string }[] = [
  { from: 1, title: "Intern" },
  { from: 3, title: "Junior Engineer" },
  { from: 6, title: "Engineer" },
  { from: 10, title: "Senior Engineer" },
  { from: 15, title: "Staff Engineer" },
  { from: 20, title: "Principal Engineer" },
  { from: 27, title: "Distinguished Engineer" },
  { from: 35, title: "Fellow" },
];

/** Total XP needed to reach a level: 0, 50, 150, 300, 500... Each level costs 50 more than the last. */
export const xpForLevel = (level: number) => 25 * level * (level - 1);

export interface Rank {
  level: number;
  title: string;
  totalXp: number;
  into: number; // XP earned inside this level
  span: number; // XP this level takes
  nextTitle: { title: string; level: number } | null;
}

export function rankFor(totalXp: number): Rank {
  const xp = Math.max(0, totalXp);
  let level = 1;
  while (xpForLevel(level + 1) <= xp) level++;
  const next = TITLES.find((t) => t.from > level);
  return {
    level,
    title: TITLES.findLast((t) => t.from <= level)!.title,
    totalXp: xp,
    into: xp - xpForLevel(level),
    span: xpForLevel(level + 1) - xpForLevel(level),
    nextTitle: next ? { title: next.title, level: next.from } : null,
  };
}

// ---------- daily quests ----------

/** What happened today. Every quest is a question about these facts. */
export interface DayFacts {
  xp: number; // rewards excluded
  xpGoal: number;
  minutes: number;
  drills: number;
  lessonQuizzes: number;
  incident: number;
  ballpark: number;
}

interface QuestDef {
  title: string;
  href: string;
  target: (f: DayFacts) => number;
  value: (f: DayFacts) => number;
  unit?: string;
}

const QUESTS = {
  drill: { title: "Finish a morning drill", href: "/drill/session", target: () => 1, value: (f) => f.drills },
  incident: { title: "Close today's incident", href: "/incidents", target: () => 1, value: (f) => f.incident },
  ballpark: { title: "Play today's Ballpark", href: "/ballpark", target: () => 1, value: (f) => f.ballpark },
  xp: { title: "Reach your daily XP goal", href: "/today", target: (f) => f.xpGoal, value: (f) => f.xp, unit: "XP" },
  minutes: { title: "Study for 20 minutes", href: "/today", target: () => 20, value: (f) => f.minutes, unit: "min" },
  quiz: { title: "Take a lesson quiz", href: "/roadmap", target: () => 1, value: (f) => f.lessonQuizzes },
} satisfies Record<string, QuestDef>;

export type QuestId = keyof typeof QUESTS;

export interface Quest {
  id: QuestId;
  title: string;
  href: string;
  value: number; // capped at target
  target: number;
  unit?: string;
  done: boolean;
}

/** Three quests: always the drill, one game that alternates by day, and one that rotates. Stable all day. */
export function questIdsFor(userId: string, date: ISODate): QuestId[] {
  const game: QuestId = Math.abs(diffDays(date, "2026-01-01")) % 2 === 0 ? "incident" : "ballpark";
  const rotating: QuestId[] = ["xp", "minutes", "quiz", game === "incident" ? "ballpark" : "incident"];
  return ["drill", game, rotating[hashSeed(`quest:${userId}:${date}`) % rotating.length]];
}

export function buildQuests(ids: QuestId[], facts: DayFacts): Quest[] {
  return ids.map((id) => {
    const q: QuestDef = QUESTS[id];
    const target = q.target(facts);
    const value = Math.min(target, q.value(facts));
    return { id, title: q.title, href: q.href, unit: q.unit, target, value, done: value >= target };
  });
}

// ---------- weekly boss ----------

/** Every XP earned this week is one point of damage. Five days at your daily goal wins. */
export const BOSS_GOAL_DAYS = 5;
export const bossHp = (dailyXpGoal: number) => dailyXpGoal * BOSS_GOAL_DAYS;
/** Same boss all week, a new one each Monday, no repeats until the list runs out. */
export function bossIndex(monday: ISODate, count: number): number {
  const weeks = Math.floor(diffDays(monday, "2026-01-05") / 7);
  return ((weeks % count) + count) % count;
}

export const REWARD_XP = { chest: 15, boss: 50, brief: 10 } as const;

// ---------- incident room ----------

export const INCIDENT_MINUTES = 60;
export const WRONG_CAUSE_COST = 12;
export const WRONG_FIX_COST = 8;

export interface IncidentRules {
  clues: { cost: number }[];
  cause: { options: string[]; answer: string };
  fix: { options: string[]; answer: string };
}

export interface IncidentMoves {
  clues: number[]; // indexes opened
  causes: string[]; // picks in order, the last one is right
  fixes: string[];
}

const validPicks = (picks: string[], q: { options: string[]; answer: string }) =>
  picks.length > 0 && picks.at(-1) === q.answer && new Set(picks).size === picks.length && picks.every((p) => q.options.includes(p));

/** Minutes left on the clock at any point in a play. */
export function incidentClock(c: IncidentRules, m: IncidentMoves): number {
  const wrong = (picks: string[], answer: string) => picks.filter((p) => p !== answer).length;
  const spent = m.clues.reduce((n, i) => n + c.clues[i].cost, 0) + wrong(m.causes, c.cause.answer) * WRONG_CAUSE_COST + wrong(m.fixes, c.fix.answer) * WRONG_FIX_COST;
  return Math.max(0, INCIDENT_MINUTES - spent);
}

/** Final minutes left, or null when the moves could not have come from a real play. */
export function incidentMinutesLeft(c: IncidentRules, m: IncidentMoves): number | null {
  if (!validPicks(m.causes, c.cause) || !validPicks(m.fixes, c.fix)) return null;
  if (new Set(m.clues).size !== m.clues.length || m.clues.some((i) => !c.clues[i])) return null;
  return incidentClock(c, m);
}

export const incidentStars = (minutesLeft: number): 1 | 2 | 3 => (minutesLeft >= 40 ? 3 : minutesLeft >= 20 ? 2 : 1);
export const incidentXp = (stars: number) => 5 + stars * 5;

// ---------- ballpark ----------

export const BALLPARK_ROUNDS = 5;
export const BALLPARK_MAX = BALLPARK_ROUNDS * 100;
const BULLSEYE_RATIO = 1.15;

/** 100 for within 15%, about 70 when off by 2x, 0 when off by 10x or more. Too high and too low cost the same. */
export function ballparkPoints(guess: number, answer: number): number {
  if (!(guess > 0) || !(answer > 0)) return 0;
  const ratio = Math.max(guess / answer, answer / guess);
  if (ratio <= BULLSEYE_RATIO) return 100;
  return Math.max(0, Math.round(100 * (1 - Math.log10(ratio))));
}

export const ballparkXp = (score: number) => 5 + Math.round((15 * score) / BALLPARK_MAX);

const STEPS = 1000;
export const BALLPARK_STEPS = STEPS;
/** Slider position (0 to 1000) to a value on a log scale, rounded to 2 significant digits. */
export function sliderValue(step: number, lo: number, hi: number): number {
  return Number((lo * Math.pow(hi / lo, step / STEPS)).toPrecision(2));
}

/** 11520 as "11,520" and 0.000012 as "0.000012". */
export const formatQuantity = (n: number) => n.toLocaleString("en-US", { maximumFractionDigits: n < 1 ? 8 : 2 });

/** The next `size` items, walking the list in order and wrapping, so nothing repeats until all have been seen. */
export function dailySlice<T>(items: T[], playsBefore: number, size: number): T[] {
  return Array.from({ length: Math.min(size, items.length) }, (_, i) => items[(playsBefore * size + i) % items.length]);
}

// ---------- badges ----------

export interface GameStats {
  level: number;
  longestStreak: number;
  lessons: number;
  drillUnits: number;
  incidents: number;
  cleanIncidents: number; // 3 stars
  ballparkBest: number;
  bosses: number;
  chests: number;
  briefs: number;
  projects: number;
}

export interface BadgeDef {
  id: string;
  name: string;
  how: string;
  stat: keyof GameStats;
  target: number;
}

export const BADGES: BadgeDef[] = [
  { id: "first-page", name: "First Page", how: "Close your first incident", stat: "incidents", target: 1 },
  { id: "on-call", name: "On Call", how: "Close 10 incidents", stat: "incidents", target: 10 },
  { id: "clean-hands", name: "Clean Hands", how: "Close 5 incidents with 3 stars", stat: "cleanIncidents", target: 5 },
  { id: "calibrated", name: "Calibrated", how: "Score 400 in one Ballpark", stat: "ballparkBest", target: 400 },
  { id: "week-straight", name: "Uptime", how: "Reach a 7 day streak", stat: "longestStreak", target: 7 },
  { id: "month-straight", name: "High Availability", how: "Reach a 30 day streak", stat: "longestStreak", target: 30 },
  { id: "bug-hunter", name: "Bug Hunter", how: "Beat a weekly boss", stat: "bosses", target: 1 },
  { id: "exterminator", name: "Exterminator", how: "Beat 8 weekly bosses", stat: "bosses", target: 8 },
  { id: "quest-log", name: "Quest Log", how: "Open 10 daily chests", stat: "chests", target: 10 },
  { id: "well-read", name: "Well Read", how: "Clear every industry brief", stat: "briefs", target: 9 },
  { id: "foundation", name: "Foundation", how: "Finish 10 lessons", stat: "lessons", target: 10 },
  { id: "deep-stack", name: "Deep Stack", how: "Finish 10 drill units", stat: "drillUnits", target: 10 },
  { id: "shipped", name: "Shipped", how: "Finish a portfolio project", stat: "projects", target: 1 },
  { id: "senior", name: "Senior Material", how: "Reach level 10", stat: "level", target: 10 },
];
