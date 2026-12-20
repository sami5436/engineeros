export type QuestionType = "mcq" | "truefalse" | "fill" | "output";

export function normalizeAnswer(s: string): string {
  return s
    .toLowerCase()
    .replace(/[`"']/g, "")
    .replace(/\s+/g, " ")
    .replace(/[.;,!?]+$/g, "")
    .replace(/\(\s*\)$/g, "") // "foo()" == "foo"
    .trim();
}

export function isCorrect(type: QuestionType, expected: string, given: string): boolean {
  if (type === "fill") {
    const g = normalizeAnswer(given);
    return g.length > 0 && expected.split("|").some((alt) => normalizeAnswer(alt) === g);
  }
  if (type === "truefalse") return normalizeAnswer(expected) === normalizeAnswer(given);
  return expected === given;
}
