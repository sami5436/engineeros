"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { industryById } from "@/content/industry";
import {
  ballparkPoints, ballparkXp, incidentMinutesLeft, incidentStars, incidentXp, REWARD_XP,
} from "@/lib/core/game";
import { getToday, logStudy, REWARD_TYPE } from "@/lib/data";
import { getDailyBallpark, getDailyIncident, getQuestBoard, getRank, getWeeklyBoss, recordResult } from "@/lib/game";
import { requireUserId } from "@/lib/session";

const minutesFrom = (seconds: number) => Math.min(60, Math.max(1, Math.round(z.number().min(0).max(86_400).parse(seconds) / 60)));
const picks = z.array(z.string().max(300)).min(1).max(4);
const movesInput = z.object({ clues: z.array(z.number().int().min(0).max(9)).max(4), causes: picks, fixes: picks });

/** Rescores the play on the server. Replaying a closed case changes nothing and pays nothing. */
export async function submitIncident(caseId: string, input: z.infer<typeof movesInput>, seconds: number) {
  const userId = await requireUserId();
  const { incident, today } = await getDailyIncident(userId);
  if (incident.id !== caseId) throw new Error("That case is not today's");
  const left = incidentMinutesLeft(incident, movesInput.parse(input));
  if (left === null) throw new Error("Invalid play");
  const stars = incidentStars(left);
  const xp = incidentXp(stars);
  const before = await getRank(userId);
  const minutes = minutesFrom(seconds);
  const won = await recordResult(
    { userId, game: "incident", key: today, date: today, refId: incident.id, score: stars, xp },
    { type: "incident", label: `Incident closed: ${incident.name}`, minutes },
  );
  if (won) await logStudy(userId, { minutes, kind: "review" });
  revalidatePath("/", "layout");
  return { minutesLeft: left, stars, xp: won ? xp : 0, totalXpBefore: before.totalXp };
}

export async function submitBallpark(date: string, guesses: number[], seconds: number) {
  const userId = await requireUserId();
  const { items, today } = await getDailyBallpark(userId);
  if (date !== today) throw new Error("That round has ended"); // the questions changed at midnight
  const g = z.array(z.number().positive().finite()).length(items.length).parse(guesses);
  const score = items.reduce((n, it, i) => n + ballparkPoints(g[i], it.answer), 0);
  const xp = ballparkXp(score);
  const before = await getRank(userId);
  const minutes = minutesFrom(seconds);
  const won = await recordResult(
    { userId, game: "ballpark", key: today, date: today, score, xp },
    { type: "ballpark", label: `Ballpark: ${score} points`, minutes },
  );
  if (won) await logStudy(userId, { minutes, kind: "review" });
  revalidatePath("/", "layout");
  return { score, xp: won ? xp : 0, totalXpBefore: before.totalXp };
}

/** All three checks right clears a brief. The XP pays once per brief. */
export async function clearBrief(briefId: string, answers: string[]) {
  const userId = await requireUserId();
  const brief = industryById.get(z.string().max(60).parse(briefId));
  if (!brief) throw new Error("Unknown brief");
  const given = z.array(z.string().max(300)).length(brief.check.length).parse(answers);
  if (!brief.check.every((q, i) => q.answer === given[i])) throw new Error("Not all answers are right");
  const today = await getToday(userId);
  const won = await recordResult(
    { userId, game: "brief", key: brief.id, date: today, xp: REWARD_XP.brief },
    { type: "brief", label: `Industry brief: ${brief.name}` },
  );
  revalidatePath("/", "layout");
  return { xp: won ? REWARD_XP.brief : 0 };
}

export async function claimReward(kind: "chest" | "boss") {
  const userId = await requireUserId();
  const today = await getToday(userId);
  if (z.enum(["chest", "boss"]).parse(kind) === "chest") {
    const { chest } = await getQuestBoard(userId);
    if (chest !== "ready") throw new Error("Finish today's quests first");
    await recordResult({ userId, game: "chest", key: today, date: today, xp: REWARD_XP.chest }, { type: REWARD_TYPE, label: "Daily chest" });
  } else {
    const { state, monday, boss } = await getWeeklyBoss(userId);
    if (state !== "ready") throw new Error("The boss is still standing");
    await recordResult({ userId, game: "boss", key: monday, date: today, refId: boss.id, xp: REWARD_XP.boss }, { type: REWARD_TYPE, label: `Beat ${boss.name}` });
  }
  revalidatePath("/", "layout");
  return { xp: REWARD_XP[kind] };
}
