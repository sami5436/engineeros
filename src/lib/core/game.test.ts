import { describe, expect, it } from "vitest";
import { addDays } from "./dates";
import {
  ballparkPoints, ballparkXp, bossIndex, buildQuests, dailySlice, incidentMinutesLeft, incidentStars,
  questIdsFor, rankFor, sliderValue, xpForLevel, type DayFacts, type IncidentRules,
} from "./game";
import { computeStreak } from "./streak";

const run = (from: string, n: number) => Array.from({ length: n }, (_, i) => addDays(from, i));

describe("streak shields", () => {
  it("absorbs one missed day after 7 active days, then ends on the second", () => {
    const week = run("2026-12-01", 7);
    expect(computeStreak(week, "2026-12-07")).toMatchObject({ current: 7, shields: 1 });
    expect(computeStreak([...week, "2026-12-09"], "2026-12-09")).toMatchObject({ current: 8, shields: 0 });
    expect(computeStreak([...week, "2026-12-10"], "2026-12-10")).toMatchObject({ current: 1, longest: 7 });
  });
  it("does not spend a shield on today before it is over", () => {
    expect(computeStreak(run("2026-12-01", 7), "2026-12-08")).toMatchObject({ current: 7, shields: 1, activeToday: false });
  });
  it("holds at most two shields", () => {
    expect(computeStreak(run("2026-11-01", 28), "2026-11-28").shields).toBe(2);
  });
  it("gives a new user nothing", () => {
    expect(computeStreak([], "2026-12-01")).toEqual({ current: 0, longest: 0, activeToday: false, shields: 0 });
  });
});

describe("ranks", () => {
  it("levels up exactly at the threshold", () => {
    expect(rankFor(0)).toMatchObject({ level: 1, title: "Intern", into: 0, span: 50 });
    expect(rankFor(49).level).toBe(1);
    expect(rankFor(50)).toMatchObject({ level: 2, into: 0, span: 100 });
    expect(rankFor(xpForLevel(10))).toMatchObject({ level: 10, title: "Senior Engineer" });
  });
  it("has no next title at the top", () => {
    expect(rankFor(xpForLevel(35)).nextTitle).toBeNull();
  });
});

describe("quests", () => {
  const facts: DayFacts = { xp: 12, xpGoal: 30, minutes: 25, drills: 2, lessonQuizzes: 0, incident: 0, ballpark: 1 };
  it("picks three different quests, the same ones all day", () => {
    for (const d of run("2026-12-01", 40)) {
      const ids = questIdsFor("u1", d);
      expect(new Set(ids).size).toBe(3);
      expect(ids[0]).toBe("drill");
      expect(questIdsFor("u1", d)).toEqual(ids);
    }
  });
  it("caps progress at the target", () => {
    const [drill, xp, minutes] = buildQuests(["drill", "xp", "minutes"], facts);
    expect(drill).toMatchObject({ value: 1, target: 1, done: true });
    expect(xp).toMatchObject({ value: 12, target: 30, done: false });
    expect(minutes).toMatchObject({ value: 20, done: true });
  });
});

describe("weekly boss", () => {
  it("moves to the next boss each Monday and wraps, including before the epoch", () => {
    expect(bossIndex("2026-01-05", 8)).toBe(0);
    expect(bossIndex("2026-01-12", 8)).toBe(1);
    expect(bossIndex("2026-03-02", 8)).toBe(0);
    expect(bossIndex("2025-12-29", 8)).toBe(7);
  });
});

describe("incident scoring", () => {
  const c: IncidentRules = { clues: [{ cost: 5 }, { cost: 10 }], cause: { options: ["a", "b", "c"], answer: "b" }, fix: { options: ["x", "y"], answer: "x" } };
  it("charges for clues and wrong picks", () => {
    expect(incidentMinutesLeft(c, { clues: [], causes: ["b"], fixes: ["x"] })).toBe(60);
    expect(incidentMinutesLeft(c, { clues: [0, 1], causes: ["a", "b"], fixes: ["y", "x"] })).toBe(25);
  });
  it("rejects plays that could not happen", () => {
    expect(incidentMinutesLeft(c, { clues: [0, 0], causes: ["b"], fixes: ["x"] })).toBeNull();
    expect(incidentMinutesLeft(c, { clues: [9], causes: ["b"], fixes: ["x"] })).toBeNull();
    expect(incidentMinutesLeft(c, { clues: [], causes: ["a"], fixes: ["x"] })).toBeNull();
    expect(incidentMinutesLeft(c, { clues: [], causes: ["z", "b"], fixes: ["x"] })).toBeNull();
  });
  it("maps minutes to stars", () => {
    expect([60, 40, 39, 20, 19, 0].map(incidentStars)).toEqual([3, 3, 2, 2, 1, 1]);
  });
});

describe("ballpark scoring", () => {
  it("is symmetric and fades to zero at 10x", () => {
    expect(ballparkPoints(110, 100)).toBe(100);
    expect(ballparkPoints(200, 100)).toBe(70);
    expect(ballparkPoints(50, 100)).toBe(70);
    expect(ballparkPoints(1000, 100)).toBe(0);
    expect(ballparkPoints(Number.NaN, 100)).toBe(0);
  });
  it("turns a perfect game into 20 XP", () => {
    expect(ballparkXp(500)).toBe(20);
    expect(ballparkXp(0)).toBe(5);
  });
  it("covers the slider range on a log scale", () => {
    expect([0, 500, 1000].map((s) => sliderValue(s, 1, 10000))).toEqual([1, 100, 10000]);
  });
  it("walks the whole list before repeating", () => {
    const items = run("2026-01-01", 10);
    expect(new Set([...dailySlice(items, 0, 5), ...dailySlice(items, 1, 5)]).size).toBe(10);
    expect(dailySlice(items, 2, 5)).toEqual(dailySlice(items, 0, 5));
  });
});
