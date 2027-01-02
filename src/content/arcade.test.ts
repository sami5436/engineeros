import { describe, expect, it } from "vitest";
import { BADGES, INCIDENT_MINUTES, ballparkPoints, sliderValue, BALLPARK_STEPS } from "@/lib/core/game";
import { ballpark } from "./ballpark";
import { allDrillUnits } from "./drill";
import { bosses } from "./bosses";
import { incidentById, incidents } from "./incidents";
import { industry } from "./industry";
import { skillById } from "./skills";

const unique = (a: string[]) => new Set(a).size === a.length;
const choices = [
  ...incidents.flatMap((c) => [{ at: `${c.id} cause`, ...c.cause }, { at: `${c.id} fix`, ...c.fix }]),
  ...industry.flatMap((b) => b.check.map((q, i) => ({ at: `${b.id} check ${i}`, ...q }))),
];

describe("arcade content", () => {
  it("has unique ids", () => {
    for (const list of [incidents, bosses, ballpark, industry]) expect(unique(list.map((x) => x.id))).toBe(true);
  });
  it("gives every question one answer among 4 different options", () => {
    for (const q of choices) {
      expect(q.options, q.at).toHaveLength(4);
      expect(unique(q.options), q.at).toBe(true);
      expect(q.options, q.at).toContain(q.answer);
    }
  });
  it("links only to skills and incidents that exist", () => {
    for (const x of [...incidents, ...bosses]) expect(skillById.has(x.skillId), x.id).toBe(true);
    for (const b of industry) {
      for (const k of b.skillIds) expect(skillById.has(k), `${b.id} ${k}`).toBe(true);
      for (const k of b.incidentIds) expect(incidentById.has(k), `${b.id} ${k}`).toBe(true);
      expect(b.check, b.id).toHaveLength(3);
    }
  });
  it("keeps incidents winnable: opening every clue leaves time, but costs the third star", () => {
    for (const c of incidents) {
      expect(c.clues, c.id).toHaveLength(4);
      const left = INCIDENT_MINUTES - c.clues.reduce((n, k) => n + k.cost, 0);
      expect(left, c.id).toBeGreaterThan(0);
      expect(left, c.id).toBeLessThan(40);
    }
  });
  it("never gives away the company before the reveal", () => {
    for (const c of incidents) {
      const shown = JSON.stringify([c.codename, c.page, c.clues, c.cause, c.fix.prompt, c.fix.options]);
      for (const word of c.name.split(/[\s,]+/).filter((w) => /^[A-Z]\w{4,}/.test(w) && !["Service", "Control", "Management", "Northeast", "Climate"].includes(w))) {
        expect(shown.includes(word), `${c.id} leaks "${word}"`).toBe(false);
      }
    }
  });
  it("puts every Ballpark answer inside its slider, reachable as a bullseye, and not at the middle", () => {
    for (const b of ballpark) {
      const [lo, hi] = b.range;
      const at = Math.log(b.answer / lo) / Math.log(hi / lo);
      expect(at, b.id).toBeGreaterThan(0.1);
      expect(at, b.id).toBeLessThan(0.9);
      expect(ballparkPoints(sliderValue(Math.round(at * BALLPARK_STEPS), lo, hi), b.answer), b.id).toBe(100);
      // Leaving the slider where it starts must not score well.
      expect(ballparkPoints(sliderValue(BALLPARK_STEPS / 2, lo, hi), b.answer), b.id).toBeLessThanOrEqual(71);
    }
  });
  it("cites sources over https", () => {
    for (const x of [...incidents, ...industry]) {
      expect(x.sources.length, x.id).toBeGreaterThan(0);
      for (const src of x.sources) expect(src.url.startsWith("https://"), src.url).toBe(true);
    }
  });
  it("uses no em or en dashes", () => {
    expect(JSON.stringify([incidents, bosses, ballpark, industry, BADGES])).not.toMatch(/[\u2013\u2014]/);
  });
  it("asks for exactly as many briefs as exist", () => {
    expect(BADGES.find((b) => b.stat === "briefs")!.target).toBe(industry.length);
  });
  it("does not make the longest option the right one most of the time", () => {
    const longest = choices.filter((q) => q.options.every((o) => o.length <= q.answer.length)).length;
    expect(longest / choices.length).toBeLessThan(0.34);
  });
});

describe("drill options", () => {
  // A ratchet: lower the limit when options are rewritten, never raise it.
  const LONGEST_IS_ANSWER_LIMIT = 865;
  it("does not add questions whose longest option is the answer", () => {
    const qs = allDrillUnits.flatMap((u) => u.levels.flat().map((step) => step.question)).filter((q) => q.type === "mcq" || q.type === "output");
    const giveaways = qs.filter((q) => q.options!.every((o) => o.length <= q.answer.length)).length;
    expect(giveaways).toBeLessThanOrEqual(LONGEST_IS_ANSWER_LIMIT);
  });
});
