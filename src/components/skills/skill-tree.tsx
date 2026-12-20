"use client";

import { ArrowRight } from "lucide-react";
import Link from "next/link";
import { useMemo, useState, useTransition } from "react";
import { toast } from "sonner";
import { setSkillMastery } from "@/app/actions/skills";
import { Bar } from "@/components/common/ui-bits";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Textarea } from "@/components/ui/textarea";
import { MASTERY_LEVELS } from "@/lib/core/mastery";
import { cn } from "@/lib/utils";

interface Node {
  id: string;
  name: string;
  summary: string;
  trackId: string;
  tier: number;
  prereqs: string[];
  level: number;
  earned: number;
  selfAssessed: boolean;
  lessonStatus: string;
  quizBest: number | null;
  exerciseDone: boolean;
  challengeDone: boolean;
  drill: { correct: number; total: number } | null;
  lastReviewedAt: string | null;
  nextReviewAt: string | null;
  notes: string;
  evidence: string;
  projects: { title: string; status: string }[];
}
interface Track {
  id: string;
  code: string;
  name: string;
  color: string;
}

const LEVEL_BG = ["bg-muted", "bg-primary/15", "bg-primary/30", "bg-primary/50", "bg-primary/70", "bg-primary"];

export function SkillTree({ tracks, nodes, pathways }: { tracks: Track[]; nodes: Node[]; pathways: { name: string; ids: string[] }[] }) {
  const byId = useMemo(() => new Map(nodes.map((n) => [n.id, n])), [nodes]);
  const dependents = useMemo(() => {
    const m = new Map<string, string[]>();
    for (const n of nodes) for (const p of n.prereqs) m.set(p, [...(m.get(p) ?? []), n.id]);
    return m;
  }, [nodes]);
  const [hover, setHover] = useState<string | null>(null);
  const [selected, setSelected] = useState<string | null>(null);
  const [pathway, setPathway] = useState<number | null>(null);

  // Transitive prerequisites and dependents of the hovered node.
  const highlight = useMemo(() => {
    if (pathway !== null) return { up: new Set(pathways[pathway].ids), down: new Set<string>() };
    if (!hover) return null;
    const walk = (start: string, next: (id: string) => string[]) => {
      const seen = new Set<string>();
      const stack = [...next(start)];
      while (stack.length) {
        const id = stack.pop()!;
        if (seen.has(id)) continue;
        seen.add(id);
        stack.push(...next(id));
      }
      return seen;
    };
    return { up: walk(hover, (id) => byId.get(id)?.prereqs ?? []), down: walk(hover, (id) => dependents.get(id) ?? []) };
  }, [hover, pathway, pathways, byId, dependents]);

  const sel = selected ? byId.get(selected) : null;

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-xs text-muted-foreground">Pathways:</span>
        {pathways.map((p, i) => {
          const avg = p.ids.reduce((n, id) => n + (byId.get(id)?.level ?? 0), 0) / Math.max(1, p.ids.length);
          return (
            <button
              key={p.name}
              onClick={() => setPathway(pathway === i ? null : i)}
              className={cn("flex items-center gap-2 rounded-md border px-2.5 py-1 text-xs hover:bg-muted", pathway === i && "border-primary bg-primary/10")}
              aria-pressed={pathway === i}
            >
              {p.name}
              <span className="text-muted-foreground tabular">{Math.round((100 * avg) / 5)}%</span>
            </button>
          );
        })}
        <div className="ml-auto flex items-center gap-1 text-[11px] text-muted-foreground">
          {MASTERY_LEVELS.map((l) => (
            <span key={l.level} className="flex items-center gap-1" title={l.name}>
              <span className={cn("size-2.5 rounded-sm border", LEVEL_BG[l.level])} />
              {l.level}
            </span>
          ))}
        </div>
      </div>
      {pathway !== null && (
        <div className="flex flex-wrap items-center gap-1 rounded-lg border bg-card p-2.5 text-xs">
          {pathways[pathway].ids.map((id, i) => (
            <span key={id} className="flex items-center gap-1">
              {i > 0 && <ArrowRight className="size-3 text-muted-foreground" />}
              <button onClick={() => setSelected(id)} className={cn("rounded px-1.5 py-0.5 hover:underline", LEVEL_BG[byId.get(id)?.level ?? 0])}>{byId.get(id)?.name}</button>
            </span>
          ))}
        </div>
      )}

      <div className="overflow-x-auto pb-2">
        <div className="grid min-w-[1100px] grid-cols-8 gap-2">
          {tracks.map((t) => {
            const list = nodes.filter((n) => n.trackId === t.id);
            const tiers = [...new Set(list.map((n) => n.tier))].sort((a, b) => a - b);
            const avg = list.reduce((n, k) => n + k.level, 0) / Math.max(1, list.length);
            return (
              <div key={t.id} className="flex flex-col gap-2 rounded-lg border bg-card p-2">
                <div className="border-b pb-1.5">
                  <div className="flex items-center gap-1.5 text-xs font-medium"><span className="size-2 rounded-full" style={{ background: t.color }} />{t.code} · {t.name}</div>
                  <Bar value={avg} max={5} color={t.color} className="mt-1.5" />
                </div>
                {tiers.map((tier) => (
                  <div key={tier} className="flex flex-col gap-1">
                    <div className="text-[10px] uppercase tracking-wide text-muted-foreground/70">Tier {tier}</div>
                    {list.filter((n) => n.tier === tier).map((n) => {
                      const isUp = highlight?.up.has(n.id);
                      const isDown = highlight?.down.has(n.id);
                      const dim = highlight && !isUp && !isDown && hover !== n.id;
                      return (
                        <button
                          key={n.id}
                          onMouseEnter={() => setHover(n.id)}
                          onMouseLeave={() => setHover(null)}
                          onFocus={() => setHover(n.id)}
                          onBlur={() => setHover(null)}
                          onClick={() => setSelected(n.id)}
                          className={cn(
                            "rounded-md border px-1.5 py-1 text-left text-[11px] leading-tight transition-all",
                            LEVEL_BG[n.level],
                            n.level >= 4 && "text-primary-foreground",
                            isUp && "ring-2 ring-chart-1",
                            isDown && "ring-2 ring-chart-3",
                            hover === n.id && "ring-2 ring-foreground",
                            dim && "opacity-30",
                          )}
                          title={`${n.name}: ${MASTERY_LEVELS[n.level].name}`}
                        >
                          {n.name}
                        </button>
                      );
                    })}
                  </div>
                ))}
              </div>
            );
          })}
        </div>
      </div>
      <p className="text-[11px] text-muted-foreground"><span className="inline-block size-2 rounded-sm ring-2 ring-chart-1" /> prerequisites · <span className="inline-block size-2 rounded-sm ring-2 ring-chart-3" /> unlocks</p>

      <Sheet open={Boolean(sel)} onOpenChange={(o) => !o && setSelected(null)}>
        <SheetContent className="w-full overflow-y-auto sm:max-w-md">
          {sel && <SkillDetail key={sel.id} node={sel} byId={byId} onSelect={setSelected} track={tracks.find((t) => t.id === sel.trackId)!} />}
        </SheetContent>
      </Sheet>
    </div>
  );
}

function SkillDetail({ node: n, byId, onSelect, track }: { node: Node; byId: Map<string, Node>; onSelect: (id: string) => void; track: Track }) {
  const [level, setLevel] = useState(n.level);
  const [evidence, setEvidence] = useState(n.evidence);
  const [notes, setNotes] = useState(n.notes);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const fmt = (d: string | null) => (d ? new Date(d).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" }) : "Never");
  const save = () =>
    start(async () => {
      const r = await setSkillMastery({ skillId: n.id, level, evidence: evidence || null, notes: notes || null });
      if (r.ok) {
        setError(null);
        toast.success("Saved.");
      } else setError(r.error);
    });

  return (
    <div className="flex flex-col gap-4 p-4">
      <SheetHeader className="p-0">
        <div className="flex items-center gap-1.5 text-xs text-muted-foreground"><span className="size-2 rounded-full" style={{ background: track.color }} />{track.name} · Tier {n.tier}</div>
        <SheetTitle>{n.name}</SheetTitle>
        <SheetDescription>{n.summary}</SheetDescription>
      </SheetHeader>
      <div>
        <div className="mb-1 flex justify-between text-xs"><span>{MASTERY_LEVELS[n.level].name}</span><span className="text-muted-foreground tabular">{Math.round((100 * n.level) / 5)}%</span></div>
        <Bar value={n.level} max={5} />
        <p className="mt-1 text-[11px] text-muted-foreground">Evidence supports level {n.earned}{n.selfAssessed ? `; self-assessed at ${n.level}` : ""}.</p>
      </div>
      <dl className="grid grid-cols-2 gap-x-3 gap-y-2 text-xs">
        <dt className="text-muted-foreground">Lesson</dt><dd className="capitalize">{n.lessonStatus.replace("_", " ")}</dd>
        <dt className="text-muted-foreground">Quiz best</dt><dd className="tabular">{n.quizBest !== null ? `${n.quizBest}%` : "n/a"}</dd>
        <dt className="text-muted-foreground">Drill accuracy</dt><dd className="tabular">{n.drill && n.drill.total ? `${Math.round((100 * n.drill.correct) / n.drill.total)}% (${n.drill.total})` : "n/a"}</dd>
        <dt className="text-muted-foreground">Exercise</dt><dd>{n.exerciseDone ? "Done" : "Not yet"}</dd>
        <dt className="text-muted-foreground">Challenge</dt><dd>{n.challengeDone ? "Done" : "Not yet"}</dd>
        <dt className="text-muted-foreground">Last reviewed</dt><dd>{fmt(n.lastReviewedAt)}</dd>
        <dt className="text-muted-foreground">Next review</dt><dd>{n.nextReviewAt ? fmt(n.nextReviewAt) : "Not scheduled"}</dd>
      </dl>
      {n.prereqs.length > 0 && (
        <div>
          <div className="mb-1 text-xs font-medium">Prerequisites</div>
          <div className="flex flex-wrap gap-1">{n.prereqs.map((p) => <button key={p} onClick={() => onSelect(p)}><Badge variant="outline">{byId.get(p)?.name} · L{byId.get(p)?.level}</Badge></button>)}</div>
        </div>
      )}
      <div>
        <div className="mb-1 text-xs font-medium">Projects using this skill</div>
        {n.projects.length ? (
          <ul className="text-xs">{n.projects.map((p) => <li key={p.title} className="flex justify-between"><Link href="/projects" className="hover:underline">{p.title}</Link><span className="capitalize text-muted-foreground">{p.status.replace("_", " ")}</span></li>)}</ul>
        ) : <p className="text-xs text-muted-foreground">None yet.</p>}
      </div>
      <div className="flex gap-2">
        <Link href={`/learn/${n.id}`} className={buttonVariants({ size: "sm" })}>Open lesson</Link>
        <Link href={`/learn/${n.id}#exercise`} className={buttonVariants({ size: "sm", variant: "outline" })}>Exercise</Link>
        <Link href={`/drill/session?skill=${n.id}`} className={buttonVariants({ size: "sm", variant: "outline" })}>Drill</Link>
      </div>
      <div className="flex flex-col gap-2 border-t pt-4">
        <div className="text-xs font-medium">Self-assessment</div>
        <div className="grid grid-cols-6 gap-1" role="radiogroup" aria-label="Mastery level">
          {MASTERY_LEVELS.map((l) => (
            <button key={l.level} role="radio" aria-checked={level === l.level} title={`${l.name}: ${l.hint}`} onClick={() => setLevel(l.level)} className={cn("rounded border py-1 text-xs tabular", level === l.level && "border-primary bg-primary/10")}>{l.level}</button>
          ))}
        </div>
        <p className="text-[11px] text-muted-foreground">{MASTERY_LEVELS[level].name}: {MASTERY_LEVELS[level].hint}</p>
        <Label htmlFor="evidence" className="text-xs">Evidence {level > n.earned || level === 5 ? "(required)" : "(optional)"}</Label>
        <Textarea id="evidence" value={evidence} onChange={(e) => setEvidence(e.target.value)} placeholder="What did you build, debug, optimize or teach? Be specific." className="min-h-16 text-xs" />
        <Label htmlFor="notes" className="text-xs">Notes</Label>
        <Textarea id="notes" value={notes} onChange={(e) => setNotes(e.target.value)} className="min-h-16 text-xs" />
        {error && <p className="text-xs text-destructive">{error}</p>}
        <Button size="sm" onClick={save} disabled={pending} className="self-start">Save</Button>
      </div>
    </div>
  );
}
