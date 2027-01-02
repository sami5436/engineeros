// The daily run: three challenges in a fixed order. The home page opens the drill until it is done,
// and every result screen leads to the next one.

export const CHALLENGES = [
  { id: "drill", name: "Morning Drill", href: "/drill/session" },
  { id: "incident", name: "Incident Room", href: "/incidents" },
  { id: "ballpark", name: "Ballpark", href: "/ballpark" },
] as const;

export type Challenge = (typeof CHALLENGES)[number];
export type ChallengeId = Challenge["id"];

/** The first challenge not done today, or null when the run is complete. */
export function nextChallenge(done: ReadonlySet<ChallengeId>): Challenge | null {
  return CHALLENGES.find((c) => !done.has(c.id)) ?? null;
}
