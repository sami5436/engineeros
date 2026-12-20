"use client";

import { Check, Copy, Pencil, Plus, Trash2 } from "lucide-react";
import { useMemo, useState, useTransition } from "react";
import { toast } from "sonner";
import { createAchievement, deleteAchievement, updateAchievement } from "@/app/actions/journal";
import { Empty, Panel } from "@/components/common/ui-bits";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";
import { COMPETENCIES, JOURNAL_CATEGORIES, selectClass } from "./constants";
import { countBy, fmtMinutes, periodLabel, periodOf, reviewSummary, type EntryView, type PeriodKind } from "./review";

interface Props {
  entries: EntryView[];
  skills: { id: string; name: string }[];
  today: string;
  startOpen: boolean;
}

export function JournalClient({ entries, skills, today, startOpen }: Props) {
  const skillName = useMemo(() => {
    const m = new Map(skills.map((s) => [s.id, s.name]));
    return (id: string) => m.get(id) ?? id;
  }, [skills]);

  const [formOpen, setFormOpen] = useState(startOpen);
  const [editing, setEditing] = useState<EntryView | null>(null);
  const [category, setCategory] = useState("");
  const [tag, setTag] = useState("");
  const [kind, setKind] = useState<PeriodKind>("month");
  const [period, setPeriod] = useState("");

  const tagOptions = useMemo(
    () => [
      ...COMPETENCIES.map((c) => ({ value: `c:${c}`, label: `Competency: ${c}` })),
      ...skills.filter((s) => entries.some((e) => e.skillIds.includes(s.id))).map((s) => ({ value: `s:${s.id}`, label: `Skill: ${s.name}` })),
    ],
    [skills, entries],
  );

  const filtered = useMemo(
    () =>
      entries.filter((e) => {
        if (category && e.category !== category) return false;
        if (!tag) return true;
        return tag.startsWith("c:") ? e.competencies.includes(tag.slice(2)) : e.skillIds.includes(tag.slice(2));
      }),
    [entries, category, tag],
  );

  const grouped = useMemo(() => {
    const m = new Map<string, EntryView[]>();
    for (const e of filtered) {
      const k = periodOf(e.date, "month");
      m.set(k, [...(m.get(k) ?? []), e]);
    }
    return [...m].sort((a, b) => b[0].localeCompare(a[0]));
  }, [filtered]);

  const periods = useMemo(() => [...new Set(entries.map((e) => periodOf(e.date, kind)))].sort().reverse(), [entries, kind]);
  const activePeriod = periods.includes(period) ? period : (periods[0] ?? "");

  function openNew() {
    setEditing(null);
    setFormOpen(true);
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <Button size="sm" onClick={openNew}><Plus className="size-3.5" /> New entry</Button>
        <div className="ml-auto flex flex-wrap items-center gap-2">
          <select aria-label="Filter by category" value={category} onChange={(e) => setCategory(e.target.value)} className={cn(selectClass, "w-44 capitalize")}>
            <option value="">All categories</option>
            {JOURNAL_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
          </select>
          <select aria-label="Filter by tag" value={tag} onChange={(e) => setTag(e.target.value)} className={cn(selectClass, "w-52")}>
            <option value="">All tags</option>
            {tagOptions.map((t) => <option key={t.value} value={t.value}>{t.label}</option>)}
          </select>
        </div>
      </div>

      {formOpen && (
        <EntryForm
          key={editing?.id ?? "new"}
          entry={editing}
          skills={skills}
          today={today}
          onDone={() => {
            setFormOpen(false);
            setEditing(null);
          }}
        />
      )}

      <div className="grid gap-4 lg:grid-cols-[1fr_20rem]">
        <div className="space-y-4">
          {entries.length === 0 ? (
            <Empty title="Nothing logged yet" action={<Button size="sm" onClick={openNew}>Log your first win</Button>}>
              Small wins add up. Capture what you solved, learned or improved while it is fresh.
            </Empty>
          ) : grouped.length === 0 ? (
            <Empty title="No entries match these filters">Clear a filter to see more.</Empty>
          ) : (
            grouped.map(([key, list]) => (
              <section key={key} aria-label={periodLabel(key)}>
                <h2 className="mb-1.5 text-xs font-medium text-muted-foreground">{periodLabel(key)} · {list.length}</h2>
                <ul className="divide-y rounded-lg border bg-card">
                  {list.map((e) => (
                    <EntryRow
                      key={e.id}
                      entry={e}
                      skillName={skillName}
                      onEdit={() => {
                        setEditing(e);
                        setFormOpen(true);
                        window.scrollTo({ top: 0, behavior: "smooth" });
                      }}
                    />
                  ))}
                </ul>
              </section>
            ))
          )}
        </div>
        <Summary entries={entries} kind={kind} setKind={setKind} periods={periods} period={activePeriod} setPeriod={setPeriod} skillName={skillName} />
      </div>
    </div>
  );
}

function EntryRow({ entry: e, skillName, onEdit }: { entry: EntryView; skillName: (id: string) => string; onEdit: () => void }) {
  const [pending, start] = useTransition();
  const [confirm, setConfirm] = useState(false);
  const remove = () =>
    start(async () => {
      try {
        await deleteAchievement(e.id);
        toast.success("Entry deleted");
      } catch {
        toast.error("Could not delete");
      }
    });
  return (
    <li className="px-3 py-2.5 text-sm">
      <div className="flex items-start gap-2">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
            <span className="font-medium">{e.title}</span>
            <span className="rounded border px-1.5 text-[11px] capitalize text-muted-foreground">{e.category}</span>
            <span className="text-xs tabular text-muted-foreground">{e.date}</span>
            {e.minutesSaved ? <span className="text-xs tabular text-muted-foreground">saved {fmtMinutes(e.minutesSaved)}</span> : null}
          </div>
          {e.description && <p className="mt-1 whitespace-pre-wrap text-xs text-muted-foreground">{e.description}</p>}
          {e.impact && <p className="mt-1 whitespace-pre-wrap text-xs"><span className="font-medium">Impact: </span>{e.impact}</p>}
          {(e.skillIds.length > 0 || e.competencies.length > 0) && (
            <div className="mt-1.5 flex flex-wrap gap-1">
              {e.skillIds.map((id) => <span key={id} className="rounded bg-muted px-1.5 text-[11px]">{skillName(id)}</span>)}
              {e.competencies.map((c) => <span key={c} className="rounded border px-1.5 text-[11px] text-muted-foreground">{c}</span>)}
            </div>
          )}
        </div>
        <div className="flex shrink-0 items-center gap-0.5">
          <Button variant="ghost" size="icon-xs" onClick={onEdit} aria-label={`Edit ${e.title}`}><Pencil className="size-3.5" /></Button>
          {confirm ? (
            <>
              <Button variant="destructive" size="xs" disabled={pending} onClick={remove}>Confirm</Button>
              <Button variant="ghost" size="xs" onClick={() => setConfirm(false)}>Cancel</Button>
            </>
          ) : (
            <Button variant="ghost" size="icon-xs" onClick={() => setConfirm(true)} aria-label={`Delete ${e.title}`}><Trash2 className="size-3.5" /></Button>
          )}
        </div>
      </div>
    </li>
  );
}

function EntryForm({ entry, skills, today, onDone }: { entry: EntryView | null; skills: { id: string; name: string }[]; today: string; onDone: () => void }) {
  const [pending, start] = useTransition();
  const [skillIds, setSkillIds] = useState<string[]>(entry?.skillIds ?? []);
  const [comps, setComps] = useState<string[]>(entry?.competencies ?? []);
  const [skillQ, setSkillQ] = useState("");
  const toggle = (list: string[], v: string) => (list.includes(v) ? list.filter((x) => x !== v) : [...list, v]);
  const visibleSkills = skills.filter((s) => !skillQ.trim() || s.name.toLowerCase().includes(skillQ.trim().toLowerCase()));

  function submit(ev: React.FormEvent<HTMLFormElement>) {
    ev.preventDefault();
    const f = new FormData(ev.currentTarget);
    const get = (k: string) => String(f.get(k) ?? "");
    const mins = get("minutesSaved");
    const payload = {
      date: get("date"),
      category: get("category") as (typeof JOURNAL_CATEGORIES)[number],
      title: get("title"),
      description: get("description"),
      impact: get("impact"),
      minutesSaved: mins === "" ? null : Number(mins),
      skillIds,
      competencies: comps as (typeof COMPETENCIES)[number][],
    };
    start(async () => {
      try {
        if (entry) await updateAchievement(entry.id, payload);
        else await createAchievement(payload);
        toast.success(entry ? "Entry updated" : "Entry saved");
        onDone();
      } catch {
        toast.error("Check the fields and try again");
      }
    });
  }

  return (
    <form onSubmit={submit} aria-label={entry ? "Edit entry" : "New entry"} className="space-y-3 rounded-lg border bg-card p-3.5">
      <div className="grid gap-3 sm:grid-cols-4">
        <F label="Date" id="j-date"><Input id="j-date" name="date" type="date" required defaultValue={entry?.date ?? today} /></F>
        <F label="Category" id="j-cat">
          <select id="j-cat" name="category" required defaultValue={entry?.category ?? JOURNAL_CATEGORIES[0]} className={cn(selectClass, "capitalize")}>
            {JOURNAL_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
          </select>
        </F>
        <div className="sm:col-span-2"><F label="Title" id="j-title"><Input id="j-title" name="title" required minLength={3} maxLength={160} defaultValue={entry?.title} /></F></div>
      </div>
      <F label="Description" id="j-desc"><Textarea id="j-desc" name="description" rows={3} maxLength={3000} defaultValue={entry?.description} /></F>
      <div className="grid gap-3 sm:grid-cols-[1fr_10rem]">
        <F label="Impact" id="j-impact"><Textarea id="j-impact" name="impact" rows={2} maxLength={1500} defaultValue={entry?.impact} /></F>
        <F label="Minutes saved (optional)" id="j-min"><Input id="j-min" name="minutesSaved" type="number" min={0} max={100000} defaultValue={entry?.minutesSaved ?? ""} /></F>
      </div>
      <fieldset className="space-y-1.5">
        <legend className="text-xs font-medium">Competency tags</legend>
        <div className="flex flex-wrap gap-1.5">
          {COMPETENCIES.map((c) => (
            <button key={c} type="button" aria-pressed={comps.includes(c)} onClick={() => setComps(toggle(comps, c))}
              className={cn("rounded-full border px-2.5 py-0.5 text-xs transition-colors", comps.includes(c) ? "border-primary bg-primary text-primary-foreground" : "text-muted-foreground hover:bg-muted")}>
              {c}
            </button>
          ))}
        </div>
      </fieldset>
      <fieldset className="space-y-1.5">
        <legend className="text-xs font-medium">Skill tags ({skillIds.length} selected)</legend>
        <Input aria-label="Search skills" placeholder="Search skills" value={skillQ} onChange={(e) => setSkillQ(e.target.value)} />
        <div className="max-h-32 overflow-y-auto rounded-md border p-1.5">
          <div className="flex flex-wrap gap-1.5">
            {visibleSkills.map((s) => (
              <button key={s.id} type="button" aria-pressed={skillIds.includes(s.id)} onClick={() => setSkillIds(toggle(skillIds, s.id))}
                className={cn("rounded border px-2 py-0.5 text-xs transition-colors", skillIds.includes(s.id) ? "border-primary bg-primary text-primary-foreground" : "text-muted-foreground hover:bg-muted")}>
                {s.name}
              </button>
            ))}
            {visibleSkills.length === 0 && <span className="text-xs text-muted-foreground">No skills match.</span>}
          </div>
        </div>
      </fieldset>
      <div className="flex gap-2">
        <Button type="submit" size="sm" disabled={pending}>{entry ? "Save changes" : "Save entry"}</Button>
        <Button type="button" size="sm" variant="ghost" onClick={onDone}>Cancel</Button>
      </div>
    </form>
  );
}

function F({ label, id, children }: { label: string; id: string; children: React.ReactNode }) {
  return (
    <div className="space-y-1">
      <Label htmlFor={id} className="text-xs">{label}</Label>
      {children}
    </div>
  );
}

function Summary({ entries, kind, setKind, periods, period, setPeriod, skillName }: {
  entries: EntryView[];
  kind: PeriodKind;
  setKind: (k: PeriodKind) => void;
  periods: string[];
  period: string;
  setPeriod: (p: string) => void;
  skillName: (id: string) => string;
}) {
  const [copied, setCopied] = useState(false);
  const inPeriod = useMemo(() => entries.filter((e) => periodOf(e.date, kind) === period), [entries, kind, period]);
  const byCat = countBy(inPeriod, (e) => [e.category]);
  const skills = countBy(inPeriod, (e) => e.skillIds).slice(0, 5);
  const comps = countBy(inPeriod, (e) => e.competencies).slice(0, 5);
  const saved = inPeriod.reduce((n, e) => n + (e.minutesSaved ?? 0), 0);
  const text = useMemo(() => reviewSummary(inPeriod, period ? periodLabel(period) : "", skillName), [inPeriod, period, skillName]);

  async function copy() {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
      toast.success("Review prep copied");
    } catch {
      toast.error("Clipboard unavailable");
    }
  }

  return (
    <Panel
      title="Review prep"
      className="h-fit lg:sticky lg:top-4"
      action={
        <div className="flex gap-1" role="group" aria-label="Period type">
          {(["month", "quarter"] as const).map((k) => (
            <Button key={k} size="xs" variant={kind === k ? "default" : "ghost"} aria-pressed={kind === k} onClick={() => setKind(k)} className="capitalize">{k}</Button>
          ))}
        </div>
      }
    >
      {periods.length === 0 ? (
        <p className="text-xs text-muted-foreground">Summaries appear once you log entries.</p>
      ) : (
        <div className="space-y-3 text-xs">
          <select aria-label="Period" value={period} onChange={(e) => setPeriod(e.target.value)} className={selectClass}>
            {periods.map((p) => <option key={p} value={p}>{periodLabel(p)}</option>)}
          </select>
          <div className="flex justify-between"><span className="text-muted-foreground">Entries</span><span className="tabular">{inPeriod.length}</span></div>
          <div className="flex justify-between"><span className="text-muted-foreground">Time saved</span><span className="tabular">{fmtMinutes(saved)}</span></div>
          <List title="By category" rows={byCat} />
          <List title="Top skills" rows={skills.map(([k, n]) => [skillName(k), n])} />
          <List title="Top competencies" rows={comps} />
          <div>
            <div className="mb-1 flex items-center justify-between">
              <span className="font-medium">Summary text</span>
              <Button size="xs" variant="outline" onClick={copy}>{copied ? <Check /> : <Copy />} {copied ? "Copied" : "Copy"}</Button>
            </div>
            <pre className="max-h-64 overflow-auto whitespace-pre-wrap rounded-md border bg-muted/40 p-2 font-mono text-[11px]">{text}</pre>
          </div>
        </div>
      )}
    </Panel>
  );
}

function List({ title, rows }: { title: string; rows: (readonly [string, number])[] | [string, number][] }) {
  if (rows.length === 0) return null;
  return (
    <div>
      <div className="mb-1 font-medium">{title}</div>
      <ul className="space-y-0.5">
        {rows.map(([k, n]) => (
          <li key={k} className="flex justify-between gap-2"><span className="truncate capitalize text-muted-foreground">{k}</span><span className="tabular">{n}</span></li>
        ))}
      </ul>
    </div>
  );
}
