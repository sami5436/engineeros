import { describe, expect, it } from "vitest";
import { type ChallengeId, nextChallenge } from "./daily-run";

const next = (...done: ChallengeId[]) => nextChallenge(new Set(done))?.id ?? null;

describe("daily run", () => {
  it("starts with the drill and then walks the games in order", () => {
    expect(next()).toBe("drill");
    expect(next("drill")).toBe("incident");
    expect(next("drill", "incident")).toBe("ballpark");
    expect(next("drill", "incident", "ballpark")).toBeNull();
  });
  it("still asks for the drill first when a game was played early", () => {
    expect(next("ballpark")).toBe("drill");
    expect(next("drill", "ballpark")).toBe("incident");
  });
});
