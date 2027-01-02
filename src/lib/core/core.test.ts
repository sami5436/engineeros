import { describe, expect, it } from "vitest";
import { skills } from "@/content/skills";
import { tracks } from "@/content/tracks";
import { addDays, diffDays, mondayOf, todayIn, weekday } from "./dates";
import { canRecall, levelForPasses, levelPassed, pickReview } from "./drill";
import { isCorrect } from "./grading";
import { dueAtFor, nextBox } from "./leitner";
import { earnedLevel, validateSelfAssessment } from "./mastery";
import { blendWeights, experimentSavings, readinessIndicator, summarizeExperiments } from "./metrics";
import { planDay, planWeek, rescheduleOverdue, type DayPlanInput } from "./planner";
import { buildRoadmap, currentWeek, findCycle, MILESTONE_WEEKS, projectedFinish, type RoadmapSkill } from "./roadmap";
import { schedule } from "./srs";
import { computeStreak } from "./streak";

const roadmapSkills: RoadmapSkill[] = skills.map((s, i) => ({ id: s.id, trackId: s.trackId, tier: s.tier, sortOrder: i, prereqs: s.prereqs }));
const defaultWeights = Object.fromEntries(tracks.map((t) => [t.id, t.defaultWeight]));

describe("dates", () => {
  it("computes Monday and weekday", () => {
    expect(weekday("2026-12-20")).toBe(0); // Sunday
    expect(mondayOf("2026-12-20")).toBe("2026-12-14");
    expect(mondayOf("2026-12-21")).toBe("2026-12-21");
    expect(addDays("2026-12-31", 1)).toBe("2027-01-01");
    expect(diffDays("2027-01-01", "2026-12-25")).toBe(7);
  });
  it("respects timezone", () => {
    const now = new Date("2026-12-21T03:00:00Z");
    expect(todayIn("America/Chicago", now)).toBe("2026-12-20");
    expect(todayIn("UTC", now)).toBe("2026-12-21");
  });
});

describe("curriculum graph", () => {
  it("has unique ids, valid prereqs and no cycles", () => {
    const ids = new Set(skills.map((s) => s.id));
    expect(ids.size).toBe(skills.length);
    for (const s of skills) for (const p of s.prereqs) expect(ids.has(p), `${s.id} -> ${p}`).toBe(true);
    expect(findCycle(roadmapSkills)).toBeNull();
  });
  it("default track weights sum to 100", () => {
    expect(tracks.reduce((n, t) => n + t.defaultWeight, 0)).toBe(100);
  });
});

describe("roadmap", () => {
  const roadmap = buildRoadmap(roadmapSkills, defaultWeights);
  const weekOf = new Map(roadmap.flatMap((w) => w.skillIds.map((id) => [id, w.week] as const)));

  it("schedules every skill exactly once within 52 weeks", () => {
    const all = roadmap.flatMap((w) => w.skillIds);
    expect(new Set(all).size).toBe(skills.length);
    expect(all.length).toBe(skills.length);
    expect(Math.max(...roadmap.filter((w) => w.skillIds.length).map((w) => w.week))).toBeLessThanOrEqual(52);
    expect(roadmap.length).toBeGreaterThanOrEqual(52);
  });
  it("puts every prerequisite before the skill", () => {
    const pos = new Map(roadmap.flatMap((w) => w.skillIds).map((id, i) => [id, i] as const));
    for (const s of skills) for (const p of s.prereqs) {
      expect(weekOf.get(p)!, `${p} before ${s.id}`).toBeLessThanOrEqual(weekOf.get(s.id)!);
      expect(pos.get(p)!).toBeLessThan(pos.get(s.id)!);
    }
  });
  it("keeps milestone weeks free and focuses on at most 3 tracks", () => {
    for (const w of roadmap) {
      if (MILESTONE_WEEKS.has(w.week)) expect(w.skillIds).toHaveLength(0);
      expect(w.focusTracks.length).toBeLessThanOrEqual(3);
      expect(w.skillIds.length).toBeLessThanOrEqual(3);
    }
  });
  it("front-loads heavier tracks", () => {
    const firstHalf = roadmap.filter((w) => w.week <= 26).flatMap((w) => w.skillIds);
    const count = (t: string) => firstHalf.filter((id) => skills.find((s) => s.id === id)!.trackId === t).length;
    expect(count("rtos")).toBeGreaterThan(count("pro"));
  });
  it("reacts to weights", () => {
    const heavyGpu = buildRoadmap(roadmapSkills, { ...defaultWeights, gpu: 60, rtos: 2 });
    const gpuWeek = (r: typeof roadmap) => r.find((w) => w.skillIds.some((id) => id.startsWith("gpu-")))!.week;
    expect(gpuWeek(heavyGpu)).toBeLessThanOrEqual(gpuWeek(roadmap));
  });
  it("is deterministic and pins completed skills first", () => {
    expect(buildRoadmap(roadmapSkills, defaultWeights)).toEqual(roadmap);
    const pinned = buildRoadmap(roadmapSkills, defaultWeights, { completedInOrder: ["pro-git-internals", "linux-cmake"] });
    expect(pinned[0].skillIds.slice(0, 2)).toEqual(["pro-git-internals", "linux-cmake"]);
  });
  it("finds the current week from progress", () => {
    const done = new Set(roadmap[0].skillIds);
    expect(currentWeek(roadmap, done)?.week).toBe(2);
  });
  it("projects finish dates", () => {
    const today = new Date("2026-01-01T00:00:00Z");
    expect(projectedFinish(30, 3, today)?.toISOString().slice(0, 10)).toBe("2026-03-12");
    expect(projectedFinish(30, 0, today)).toBeNull();
    expect(projectedFinish(140, 0.25, today)).toBeNull(); // one lesson in 4 weeks is not a pace
  });
});

describe("SM-2 flashcards", () => {
  const fresh = { ease: 2.5, intervalDays: 0, reps: 0, lapses: 0 };
  const now = new Date("2026-01-01T00:00:00Z");
  it("grows intervals on Good", () => {
    const a = schedule(fresh, 3, now);
    expect(a.intervalDays).toBe(1);
    const b = schedule(a, 3, now);
    expect(b.intervalDays).toBe(6);
    const c = schedule(b, 3, now);
    expect(c.intervalDays).toBe(15);
  });
  it("resets on Again and lowers ease with a floor", () => {
    let s = { ...fresh, ease: 1.35, reps: 3, intervalDays: 20 };
    const r = schedule(s, 1, now);
    expect(r.reps).toBe(0);
    expect(r.lapses).toBe(1);
    expect(r.ease).toBe(1.3);
    expect(r.dueAt.getTime() - now.getTime()).toBe(10 * 60_000);
    s = r;
  });
  it("orders Hard < Good < Easy", () => {
    const base = { ease: 2.5, intervalDays: 10, reps: 3, lapses: 0 };
    const [h, g, e] = ([2, 3, 4] as const).map((r) => schedule(base, r, now).intervalDays);
    expect(h).toBeLessThan(g);
    expect(g).toBeLessThan(e);
  });
});

describe("Leitner drill memory", () => {
  it("moves boxes", () => {
    expect(nextBox(2, true)).toBe(3);
    expect(nextBox(5, true)).toBe(5);
    expect(nextBox(4, false)).toBe(0);
    const now = new Date("2026-01-01T00:00:00Z");
    expect(dueAtFor(3, now).toISOString().slice(0, 10)).toBe("2026-01-08");
  });
});

describe("streaks", () => {
  it("counts consecutive days and keeps yesterday's streak alive", () => {
    const days = ["2026-12-15", "2026-12-17", "2026-12-18", "2026-12-19"];
    expect(computeStreak(days, "2026-12-20")).toMatchObject({ current: 3, longest: 3, activeToday: false });
    expect(computeStreak([...days, "2026-12-20"], "2026-12-20").current).toBe(4);
    expect(computeStreak(days, "2026-12-22").current).toBe(0);
  });
});

describe("grading", () => {
  it("accepts fill alternates loosely", () => {
    expect(isCorrect("fill", "std::move|move", " `std::move` ")).toBe(true);
    expect(isCorrect("fill", "RAII", "raii.")).toBe(true);
    expect(isCorrect("fill", "RAII", "")).toBe(false);
    expect(isCorrect("truefalse", "true", "True")).toBe(true);
    expect(isCorrect("mcq", "A", "B")).toBe(false);
  });
});

describe("mastery", () => {
  const none = { lessonDone: false, quizBest: null, drillCorrect: 0, drillTotal: 0, exerciseDone: false, challengeDone: false, projectDone: false };
  it("requires evidence per level", () => {
    expect(earnedLevel(none)).toBe(0);
    expect(earnedLevel({ ...none, lessonDone: true })).toBe(1);
    expect(earnedLevel({ ...none, lessonDone: true, quizBest: 75 })).toBe(2);
    expect(earnedLevel({ ...none, lessonDone: true, quizBest: 50, exerciseDone: true })).toBe(1);
    expect(earnedLevel({ ...none, lessonDone: true, quizBest: 100, exerciseDone: true })).toBe(3);
    expect(earnedLevel({ ...none, lessonDone: true, quizBest: 100, exerciseDone: true, projectDone: true })).toBe(4);
  });
  it("never grants level 5 without written evidence", () => {
    expect(validateSelfAssessment(5, 4, "short")).not.toBeNull();
    expect(validateSelfAssessment(3, 1, "")).not.toBeNull();
    expect(validateSelfAssessment(1, 3, "")).toBeNull();
    expect(validateSelfAssessment(3, 1, "I built a lock free SPSC ring buffer and verified it with TSan under load")).toBeNull();
  });
});

describe("daily planner", () => {
  const base: DayPlanInput = {
    sessionMinutes: 30,
    busy: false,
    drillDoneToday: false,
    dueFlashcards: 12,
    scheduledTasks: [],
    nextLessons: [
      { lessonId: "a", skillId: "a", title: "A", trackName: "C++", estimatedMinutes: 30, inProgress: false, quizPassed: false, exerciseDone: false },
      { lessonId: "b", skillId: "b", title: "B", trackName: "RTOS", estimatedMinutes: 15, inProgress: false, quizPassed: false, exerciseDone: false },
    ],
    revisionSkills: [{ skillId: "z", name: "Z", reason: "low quiz score" }],
  };
  const total = (items: { minutes: number }[]) => items.reduce((n, i) => n + i.minutes, 0);

  it("starts with the drill and stays within budget", () => {
    for (const m of [15, 30, 60, 120] as const) {
      const items = planDay({ ...base, sessionMinutes: m });
      expect(items[0].kind).toBe("drill");
      expect(total(items)).toBeLessThanOrEqual(m);
      expect(items.some((i) => i.kind === "lesson")).toBe(true);
    }
  });
  it("busy mode is short but meaningful", () => {
    const items = planDay({ ...base, busy: true });
    expect(total(items)).toBeLessThanOrEqual(15);
    expect(items.map((i) => i.kind)).toEqual(["drill", "flashcards", "review"]);
  });
  it("prefers exercises after a passed quiz and planner tasks first", () => {
    const items = planDay({
      ...base,
      dueFlashcards: 0,
      drillDoneToday: true,
      sessionMinutes: 60,
      nextLessons: [{ ...base.nextLessons[0], quizPassed: true }],
      scheduledTasks: [{ id: 9, title: "Project block", kind: "project", minutes: 20, lessonId: null }],
    });
    expect(items[0]).toMatchObject({ kind: "project", taskId: 9 });
    expect(items[1].kind).toBe("exercise");
  });
});

describe("weekly planner", () => {
  const lessons = [
    { lessonId: "a", title: "A", estimatedMinutes: 45, done: false },
    { lessonId: "b", title: "B", estimatedMinutes: 30, done: false },
    { lessonId: "c", title: "C", estimatedMinutes: 30, done: true },
  ];
  it("spreads work across study days and ends with an assessment", () => {
    const tasks = planWeek({ monday: "2026-12-21", budgetMinutes: 420, studyDays: [1, 2, 3, 4, 5], lessons, revisitSkills: [{ name: "R", lessonId: "r" }], project: { title: "Queue" }, milestone: false });
    expect(tasks.every((t) => weekday(t.date) >= 1 && weekday(t.date) <= 5)).toBe(true);
    expect(tasks.filter((t) => t.kind === "lesson").map((t) => t.lessonId)).toEqual(["a", "b"]);
    expect(tasks.at(-1)).toMatchObject({ kind: "assessment", date: "2026-12-25" });
    expect(new Set(tasks.map((t) => t.date)).size).toBeGreaterThan(1);
    expect(tasks.some((t) => t.kind === "review")).toBe(true);
  });
  it("never plans into past days", () => {
    const tasks = planWeek({ monday: "2026-12-21", budgetMinutes: 420, studyDays: [1, 2, 3, 4, 5], lessons, revisitSkills: [], project: null, milestone: false, fromDate: "2026-12-24" });
    expect(tasks.every((t) => t.date >= "2026-12-24")).toBe(true);
    const sunday = planWeek({ monday: "2026-12-14", budgetMinutes: 420, studyDays: [1, 2, 3, 4, 5], lessons, revisitSkills: [], project: null, milestone: false, fromDate: "2026-12-20" });
    expect(new Set(sunday.map((t) => t.date))).toEqual(new Set(["2026-12-20"]));
  });
  it("returns nothing without study days", () => {
    expect(planWeek({ monday: "2026-12-21", budgetMinutes: 300, studyDays: [], lessons, revisitSkills: [], project: null, milestone: false })).toEqual([]);
  });
  it("reschedules overdue pending tasks to the next study day", () => {
    const moves = rescheduleOverdue(
      [
        { id: 1, date: "2026-12-18", status: "pending" },
        { id: 2, date: "2026-12-18", status: "done" },
        { id: 3, date: "2026-12-21", status: "pending" },
      ],
      "2026-12-20", // Sunday
      [1, 2, 3, 4, 5],
    );
    expect([...moves.entries()]).toEqual([[1, "2026-12-21"]]);
  });
});

describe("recall questions", () => {
  it("hides the options only when the question stands on its own", () => {
    expect(canRecall({ type: "mcq", prompt: "Why is a navigation goal sent as an action?" })).toBe(true);
    expect(canRecall({ type: "output", prompt: "What does this print?" })).toBe(true);
    expect(canRecall({ type: "mcq", prompt: "Which constraint is best?" })).toBe(false);
    expect(canRecall({ type: "mcq", prompt: "What do the following share?" })).toBe(false);
    expect(canRecall({ type: "truefalse", prompt: "What the kernel runs is fixed." })).toBe(false);
  });
});

describe("drill path", () => {
  const now = new Date("2026-01-10T00:00:00Z");
  const day = 86_400_000;
  it("moves through levels 1 to 3 in order, then completes", () => {
    expect([0, 1, 2, 3, 7].map(levelForPasses)).toEqual([1, 2, 3, null, null]);
  });
  it("passes a 4-step level at 3 correct, not 2", () => {
    expect(levelPassed(3, 4)).toBe(true);
    expect(levelPassed(2, 4)).toBe(false);
    expect(levelPassed(0, 0)).toBe(false);
  });
  it("picks due review in a fixed order: weakest box, most overdue, then id", () => {
    const pool = [1, 2, 3, 4, 5].map((id) => ({ id, skillId: "s" }));
    const state = new Map([
      [1, { questionId: 1, box: 2, dueAt: new Date(now.getTime() - day), wrongCount: 0 }],
      [2, { questionId: 2, box: 0, dueAt: new Date(now.getTime() - day), wrongCount: 1 }],
      [3, { questionId: 3, box: 0, dueAt: new Date(now.getTime() - 3 * day), wrongCount: 0 }],
      [4, { questionId: 4, box: 1, dueAt: new Date(now.getTime() + day), wrongCount: 0 }],
    ]);
    expect(pickReview(pool, state, now, 3)).toEqual([3, 2, 1]);
    expect(pickReview(pool, state, now, 3)).toEqual(pickReview(pool, state, now, 3));
    expect(pickReview(pool, state, now, 3, new Set([3]))).toEqual([2, 1]);
  });
});
describe("metrics", () => {
  it("separates measured from estimated savings and includes verification time", () => {
    expect(experimentSavings({ baselineMinutes: 60, baselineKind: "measured", aiMinutes: 20, verificationMinutes: 10 })).toEqual({ aiTotal: 30, saved: 30, pct: 0.5 });
    const s = summarizeExperiments([
      { baselineMinutes: 60, baselineKind: "measured", aiMinutes: 20, verificationMinutes: 10 },
      { baselineMinutes: 100, baselineKind: "estimated", aiMinutes: 90, verificationMinutes: 30 },
    ]);
    expect(s.measured.saved).toBe(30);
    expect(s.estimated.saved).toBe(-20);
  });
  it("computes a capped readiness indicator", () => {
    expect(readinessIndicator([{ requiredLevel: 2, skillLevels: [4, 4] }, { requiredLevel: 4, skillLevels: [2] }])).toBe(75);
    expect(readinessIndicator([])).toBe(0);
  });
  it("blends weights with a career target", () => {
    expect(blendWeights({ a: 50, b: 50 }, { a: 100, b: 0 })).toEqual({ a: 75, b: 25 });
    expect(blendWeights({ a: 1 }, null)).toEqual({ a: 1 });
  });
});
