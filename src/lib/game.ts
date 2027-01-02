import "server-only";
import { and, eq, gte, lte, ne, sql } from "drizzle-orm";
import { cache } from "react";
import { bosses } from "@/content/bosses";
import { incidents } from "@/content/incidents";
import { ballpark } from "@/content/ballpark";
import { db, schema as s } from "@/db";
import { CHALLENGES, type ChallengeId } from "@/lib/core/daily-run";
import { addDays, mondayOf, type ISODate } from "@/lib/core/dates";
import { levelPassed, NODE_CROWNS } from "@/lib/core/drill";
import {
  BALLPARK_ROUNDS, bossHp, bossIndex, buildQuests, dailySlice, questIdsFor, rankFor,
  type GameStats,
} from "@/lib/core/game";
import { getDrillDoneToday, getLessonProgress, getPrefs, getStreak, getToday, REWARD_TYPE } from "@/lib/data";
import { getDrillPath } from "@/lib/drill-path";

type Result = typeof s.gameResults.$inferInsert;

export const getGameResults = cache((userId: string) => db.select().from(s.gameResults).where(eq(s.gameResults.userId, userId)));

export const getRank = cache(async (userId: string) => {
  const [row] = await db.select({ xp: sql<number>`coalesce(sum(${s.activityLog.xp}), 0)::int` }).from(s.activityLog).where(eq(s.activityLog.userId, userId));
  return rankFor(row?.xp ?? 0);
});

/**
 * Records a win and its XP in one statement. The primary key makes a repeat do nothing,
 * so a double click or a retry cannot pay twice. Returns false when it was already recorded.
 */
export async function recordResult(r: Omit<Result, "createdAt">, activity: { type: string; label: string; minutes?: number }): Promise<boolean> {
  const res = await db.execute(sql`
    with won as (
      insert into ${s.gameResults} (user_id, game, key, date, ref_id, score, xp)
      values (${r.userId}, ${r.game}, ${r.key}, ${r.date}, ${r.refId ?? null}, ${r.score ?? 0}, ${r.xp ?? 0})
      on conflict do nothing
      returning user_id, date, ref_id, xp
    )
    insert into ${s.activityLog} (user_id, date, type, xp, minutes, ref_id, label)
    select user_id, date, ${activity.type}, xp, ${activity.minutes ?? 0}, ref_id, ${activity.label} from won
    returning id`);
  return res.rows.length > 0;
}

/** Today's case: the next one in order, counted from plays before today so it holds still all day. */
export async function getDailyIncident(userId: string) {
  const [results, today] = await Promise.all([getGameResults(userId), getToday(userId)]);
  const plays = results.filter((r) => r.game === "incident");
  const before = plays.filter((r) => r.date < today).length;
  return { today, number: before + 1, incident: dailySlice(incidents, before, 1)[0], played: plays.find((r) => r.key === today) ?? null, closed: plays };
}

export async function getDailyBallpark(userId: string) {
  const [results, today] = await Promise.all([getGameResults(userId), getToday(userId)]);
  const plays = results.filter((r) => r.game === "ballpark");
  const before = plays.filter((r) => r.date < today).length;
  return {
    today,
    items: dailySlice(ballpark, before, BALLPARK_ROUNDS),
    played: plays.find((r) => r.key === today) ?? null,
    best: plays.reduce((n, r) => Math.max(n, r.score), 0),
  };
}

/** Challenges done today. With the whole path finished there is no drill left to do, so it counts as done. */
export const getChallengesDone = cache(async (userId: string): Promise<ChallengeId[]> => {
  const [today, drillDone, { current }, results] = await Promise.all([getToday(userId), getDrillDoneToday(userId), getDrillPath(userId), getGameResults(userId)]);
  return CHALLENGES.map((c) => c.id).filter((id) =>
    id === "drill" ? drillDone || !current?.level : results.some((r) => r.game === id && r.key === today),
  );
});

async function getDayFacts(userId: string, date: ISODate) {
  const [prefs, types, [study]] = await Promise.all([
    getPrefs(userId),
    db
      .select({ type: s.activityLog.type, n: sql<number>`count(*)::int`, xp: sql<number>`sum(${s.activityLog.xp})::int` })
      .from(s.activityLog)
      .where(and(eq(s.activityLog.userId, userId), eq(s.activityLog.date, date), ne(s.activityLog.type, REWARD_TYPE)))
      .groupBy(s.activityLog.type),
    db.select({ minutes: sql<number>`coalesce(sum(${s.studySessions.minutes}), 0)::int` }).from(s.studySessions).where(and(eq(s.studySessions.userId, userId), eq(s.studySessions.date, date))),
  ]);
  const n = (type: string) => types.find((t) => t.type === type)?.n ?? 0;
  return {
    xp: types.reduce((sum, t) => sum + t.xp, 0),
    xpGoal: prefs.dailyXpGoal,
    minutes: study.minutes,
    drills: n("drill"),
    lessonQuizzes: n("quiz"),
    incident: n("incident"),
    ballpark: n("ballpark"),
  };
}

export type ClaimState = "locked" | "ready" | "claimed";
const claimState = (won: boolean, claimed: boolean): ClaimState => (claimed ? "claimed" : won ? "ready" : "locked");

export const getQuestBoard = cache(async (userId: string) => {
  const today = await getToday(userId);
  const [facts, results] = await Promise.all([getDayFacts(userId, today), getGameResults(userId)]);
  const quests = buildQuests(questIdsFor(userId, today), facts);
  return { today, quests, chest: claimState(quests.every((q) => q.done), results.some((r) => r.game === "chest" && r.key === today)) };
});

export const getWeeklyBoss = cache(async (userId: string) => {
  const [today, prefs, results] = await Promise.all([getToday(userId), getPrefs(userId), getGameResults(userId)]);
  const monday = mondayOf(today);
  const [row] = await db
    .select({ xp: sql<number>`coalesce(sum(${s.activityLog.xp}), 0)::int` })
    .from(s.activityLog)
    .where(and(eq(s.activityLog.userId, userId), gte(s.activityLog.date, monday), lte(s.activityLog.date, addDays(monday, 6)), ne(s.activityLog.type, REWARD_TYPE)));
  const claimed = results.some((r) => r.game === "boss" && r.key === monday);
  const hp = bossHp(prefs.dailyXpGoal);
  const damage = Math.min(hp, row?.xp ?? 0);
  // Raising the daily goal after a win must not bring the boss back to life.
  return { monday, boss: bosses[bossIndex(monday, bosses.length)], hp, left: claimed ? 0 : hp - damage, state: claimState(damage >= hp, claimed) };
});

export async function getGameStats(userId: string): Promise<GameStats> {
  const [results, rank, streak, progress, attempts, [projects]] = await Promise.all([
    getGameResults(userId),
    getRank(userId),
    getStreak(userId),
    getLessonProgress(userId),
    db
      .select({ skillId: s.assessmentAttempts.lessonId, correct: s.assessmentAttempts.correct, total: s.assessmentAttempts.total })
      .from(s.assessmentAttempts)
      .where(and(eq(s.assessmentAttempts.userId, userId), eq(s.assessmentAttempts.kind, "drill"))),
    db.select({ n: sql<number>`count(*)::int` }).from(s.projects).where(and(eq(s.projects.userId, userId), eq(s.projects.status, "done"))),
  ]);
  const passes = new Map<string, number>();
  for (const a of attempts) if (a.skillId && levelPassed(a.correct, a.total)) passes.set(a.skillId, (passes.get(a.skillId) ?? 0) + 1);
  const of = (g: Result["game"]) => results.filter((r) => r.game === g);
  return {
    level: rank.level,
    longestStreak: streak.longest,
    lessons: [...progress.values()].filter((p) => p.status === "done").length,
    drillUnits: [...passes.values()].filter((n) => n >= NODE_CROWNS).length,
    incidents: of("incident").length,
    cleanIncidents: of("incident").filter((r) => r.score === 3).length,
    ballparkBest: of("ballpark").reduce((n, r) => Math.max(n, r.score), 0),
    bosses: of("boss").length,
    chests: of("chest").length,
    briefs: of("brief").length,
    projects: projects.n,
  };
}
