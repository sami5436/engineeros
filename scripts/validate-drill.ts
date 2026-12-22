// Usage: pnpm tsx scripts/validate-drill.ts src/content/drill/rtos.ts [more files]
// Checks teach-first drill units: structure, answer integrity, length, style.
import { skills } from "../src/content/skills";
import type { DrillUnitSeed, QuestionSeed } from "../src/content/types";

async function main() {
  let errors = 0;
  const err = (where: string, msg: string) => {
    errors++;
    console.log(`  ERROR ${where}: ${msg}`);
  };
  const words = (s: string) => s.replace(/```[\s\S]*?```/g, "").split(/\s+/).filter(Boolean).length;

  for (const file of process.argv.slice(2).filter((f) => !f.endsWith("index.ts"))) {
    const mod = await import(`../${file}`);
    const units = Object.values(mod).find(Array.isArray) as DrillUnitSeed[] | undefined;
    if (!units) { console.log(`${file}: no exported array`); errors++; continue; }
    const trackIds = new Set(units.map((u) => skills.find((k) => k.id === u.skillId)?.trackId));
    console.log(`${file}: ${units.length} units`);
    const seen = new Set<string>();
    for (const u of units) {
      const skill = skills.find((k) => k.id === u.skillId);
      if (!skill) { err(u.skillId, "unknown skillId"); continue; }
      if (seen.has(u.skillId)) err(u.skillId, "duplicate unit");
      seen.add(u.skillId);
      if (!Array.isArray(u.levels) || u.levels.length !== 3) { err(u.skillId, "needs exactly 3 levels"); continue; }
      u.levels.forEach((level, li) => {
        if (level.length !== 4) err(`${u.skillId} L${li + 1}`, `needs 4 steps, has ${level.length}`);
        const types = new Set(level.map((s) => s.question.type));
        if (types.size < 2) err(`${u.skillId} L${li + 1}`, "use at least 2 question types per level");
        level.forEach((step, si) => {
          const at = `${u.skillId} L${li + 1}.${si + 1}`;
          const w = words(step.teach);
          const min = step.teach.includes("```") ? 20 : 35;
          if (w < min || w > 130) err(at, `teach is ${w} words prose (${min} to 130)`);
          for (const block of step.teach.match(/```[\s\S]*?```/g) ?? []) if (block.split("\n").length - 2 > 12) err(at, "code block over 12 lines");
          if ((step.teach.match(/```/g) ?? []).length % 2) err(at, "unclosed code fence");
          checkQuestion(at, step.question, err);
          const text = JSON.stringify(step);
          if (/\u2014/.test(text)) err(at, "em dash");
          if (/https?:\/\//.test(text)) err(at, "URL");
        });
      });
    }
    for (const t of trackIds) {
      for (const k of skills.filter((x) => x.trackId === t)) if (!seen.has(k.id)) console.log(`  missing unit for ${k.id}`);
    }
  }
  console.log(errors ? `${errors} error(s)` : "OK");
  process.exit(errors ? 1 : 0);
}

function checkQuestion(at: string, q: QuestionSeed, err: (w: string, m: string) => void) {
  if (!q.prompt?.trim()) err(at, "empty prompt");
  if (!q.explanation?.trim()) err(at, "empty explanation");
  if (q.type === "mcq" || q.type === "output") {
    if (!q.options || q.options.length < 3 || q.options.length > 4) err(at, "mcq/output needs 3 or 4 options");
    else if (!q.options.includes(q.answer)) err(at, "answer not in options");
    else if (new Set(q.options).size !== q.options.length) err(at, "duplicate options");
    if (q.type === "output" && !q.code) err(at, "output question needs code");
  } else if (q.type === "truefalse") {
    if (q.answer !== "true" && q.answer !== "false") err(at, "truefalse answer must be true or false");
    if (q.options) err(at, "truefalse must not have options");
  } else if (q.type === "fill") {
    if (!q.answer.trim()) err(at, "fill needs an answer");
    if (q.answer.split("|").some((a) => a.trim().split(/\s+/).length > 4)) err(at, "fill answers must be short (4 words max)");
  } else err(at, `unknown type ${(q as QuestionSeed).type}`);
}

void main();
