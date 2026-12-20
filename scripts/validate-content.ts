// Usage: pnpm tsx scripts/validate-content.ts src/content/lessons/cpp.ts [more files]
// Validates lesson seed files against skills.ts and resources.ts.
import path from "node:path";
import { pathToFileURL } from "node:url";
import { skillById } from "../src/content/skills";
import { resources } from "../src/content/resources";
import type { LessonSeed } from "../src/content/types";

const resourceIds = new Set(resources.map((r) => r.id));
let errors = 0;
const err = (m: string) => { errors++; console.error("  x " + m); };

async function main() {
for (const file of process.argv.slice(2)) {
  const mod = await import(pathToFileURL(path.resolve(file)).href);
  const lessons = Object.values(mod).find(Array.isArray) as LessonSeed[] | undefined;
  console.log(`${file}: ${lessons?.length ?? 0} lessons`);
  if (!lessons) { err("no exported array"); continue; }
  const seen = new Set<string>();
  for (const l of lessons) {
    const where = `[${l.skillId}]`;
    const skill = skillById.get(l.skillId);
    if (!skill) err(`${where} unknown skillId`);
    if (seen.has(l.skillId)) err(`${where} duplicate lesson for skill`);
    seen.add(l.skillId);
    const words = l.explanation.split(/\s+/).length;
    if (words < 120 || words > 400) err(`${where} explanation is ${words} words (want 150-300)`);
    if (![15, 30, 45, 60].includes(l.estimatedMinutes)) err(`${where} bad estimatedMinutes`);
    for (const r of l.resourceIds) if (!resourceIds.has(r)) err(`${where} unknown resource id ${r}`);
    if (l.resourceIds.length < 1) err(`${where} needs at least one resource`);
    if (l.questions.length !== 4) err(`${where} needs exactly 4 questions, has ${l.questions.length}`);
    if (l.flashcards.length !== 3) err(`${where} needs exactly 3 flashcards, has ${l.flashcards.length}`);
    for (const q of l.questions) {
      if (q.type === "mcq" || q.type === "output") {
        if (!q.options || q.options.length < 3) err(`${where} ${q.type} needs 3-4 options: ${q.prompt}`);
        else if (!q.options.includes(q.answer)) err(`${where} answer not in options: ${q.prompt}`);
        if (new Set(q.options).size !== q.options?.length) err(`${where} duplicate options: ${q.prompt}`);
      }
      if (q.type === "truefalse" && !["true", "false"].includes(q.answer)) err(`${where} truefalse answer must be "true"/"false"`);
      if (q.type === "fill" && q.answer.trim().length === 0) err(`${where} empty fill answer`);
      if (q.type === "output" && !q.code) err(`${where} output question needs code`);
    }
    const text = JSON.stringify(l);
    if (text.includes("\u2014")) err(`${where} contains an em dash; use a comma, colon or parentheses`);
    if (/https?:\/\//.test(text)) err(`${where} contains a URL; reference resources by id only`);
  }
  const trackOfFile = lessons[0] ? skillById.get(lessons[0].skillId)?.trackId : undefined;
  if (trackOfFile) {
    const missing = [...skillById.values()].filter((s) => s.trackId === trackOfFile && !seen.has(s.id)).map((s) => s.id);
    if (missing.length) err(`missing lessons for: ${missing.join(", ")}`);
  }
}
if (errors) { console.error(`${errors} error(s)`); process.exit(1); }
console.log("OK");
}
void main();
