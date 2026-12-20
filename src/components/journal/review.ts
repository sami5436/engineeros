// Deterministic review-prep text and period grouping. Pure, no AI.

export interface EntryView {
  id: number;
  date: string; // YYYY-MM-DD
  category: string;
  title: string;
  description: string;
  impact: string;
  minutesSaved: number | null;
  skillIds: string[];
  competencies: string[];
}

export type PeriodKind = "month" | "quarter";

export function periodOf(date: string, kind: PeriodKind): string {
  const [y, m] = date.split("-");
  return kind === "month" ? `${y}-${m}` : `${y}-Q${Math.ceil(Number(m) / 3)}`;
}

export function periodLabel(key: string): string {
  if (key.includes("Q")) return key.replace("-", " ");
  const [y, m] = key.split("-");
  return new Date(Date.UTC(Number(y), Number(m) - 1, 1)).toLocaleDateString("en-US", { month: "long", year: "numeric", timeZone: "UTC" });
}

export function countBy<T>(items: T[], keys: (t: T) => string[]): [string, number][] {
  const m = new Map<string, number>();
  for (const it of items) for (const k of new Set(keys(it))) m.set(k, (m.get(k) ?? 0) + 1);
  return [...m].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
}

export function fmtMinutes(n: number): string {
  if (n < 60) return `${n} min`;
  const h = Math.floor(n / 60);
  const r = n % 60;
  return r ? `${h}h ${r}m` : `${h}h`;
}

export function reviewSummary(entries: EntryView[], label: string, skillName: (id: string) => string): string {
  if (entries.length === 0) return `${label}: no entries.`;
  const byCat = countBy(entries, (e) => [e.category]);
  const saved = entries.reduce((n, e) => n + (e.minutesSaved ?? 0), 0);
  const skills = countBy(entries, (e) => e.skillIds).slice(0, 5);
  const comps = countBy(entries, (e) => e.competencies).slice(0, 5);
  const lines = [`Review prep: ${label}`, `- ${entries.length} ${entries.length === 1 ? "entry" : "entries"} logged`];
  lines.push(`- By category: ${byCat.map(([c, n]) => `${c} (${n})`).join(", ")}`);
  if (saved > 0) lines.push(`- Time saved: ${fmtMinutes(saved)} in total`);
  if (skills.length) lines.push(`- Top skills: ${skills.map(([k, n]) => `${skillName(k)} (${n})`).join(", ")}`);
  if (comps.length) lines.push(`- Top competencies: ${comps.map(([k, n]) => `${k} (${n})`).join(", ")}`);
  lines.push("- Highlights:");
  const sorted = [...entries].sort((a, b) => (b.minutesSaved ?? 0) - (a.minutesSaved ?? 0) || (b.impact ? 1 : 0) - (a.impact ? 1 : 0) || b.date.localeCompare(a.date));
  for (const e of sorted.slice(0, 8)) {
    const bits = [e.impact, e.minutesSaved ? `saved ${fmtMinutes(e.minutesSaved)}` : ""].filter(Boolean).join("; ");
    lines.push(`  - ${e.date}: ${e.title} (${e.category})${bits ? `. Impact: ${bits}` : ""}`);
  }
  if (sorted.length > 8) lines.push(`  - plus ${sorted.length - 8} more`);
  return lines.join("\n");
}
