"use client";

import { Plus, Trash2 } from "lucide-react";
import { useState, useTransition } from "react";
import { toast } from "sonner";
import { createExperiment, deleteExperiment } from "@/app/actions/lab";
import { Empty } from "@/components/common/ui-bits";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Textarea } from "@/components/ui/textarea";
import { experimentSavings } from "@/lib/core/metrics";
import { cn } from "@/lib/utils";
import { EXPERIMENT_CATEGORIES, selectClass } from "./constants";

export interface ExperimentView {
  id: number;
  date: string;
  category: string;
  description: string;
  baselineMinutes: number;
  baselineKind: "estimated" | "measured";
  aiMinutes: number;
  verificationMinutes: number;
  accuracy: number;
  wouldReuse: boolean;
  promptTitle: string | null;
}

export function ExperimentsPanel({ experiments, prompts, today, startOpen }: { experiments: ExperimentView[]; prompts: { id: number; title: string }[]; today: string; startOpen: boolean }) {
  const [open, setOpen] = useState(startOpen);
  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <h2 className="text-[13px] font-medium">Experiments</h2>
        <Button size="sm" variant={open ? "outline" : "default"} onClick={() => setOpen((v) => !v)} aria-expanded={open}>
          <Plus className="size-3.5" /> {open ? "Close form" : "New experiment"}
        </Button>
      </div>
      {open && <ExperimentForm prompts={prompts} today={today} onDone={() => setOpen(false)} />}
      {experiments.length === 0 ? (
        <Empty title="No experiments yet">Time a comparable task with and without AI, then log it here. Verification time counts against the savings.</Empty>
      ) : (
        <ExperimentTable experiments={experiments} />
      )}
    </div>
  );
}

function ExperimentForm({ prompts, today, onDone }: { prompts: { id: number; title: string }[]; today: string; onDone: () => void }) {
  const [pending, start] = useTransition();
  const [kind, setKind] = useState<"estimated" | "measured">("estimated");
  const [reuse, setReuse] = useState(true);

  function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const get = (k: string) => String(f.get(k) ?? "");
    const pid = get("promptId");
    start(async () => {
      try {
        await createExperiment({
          date: get("date"),
          category: get("category") as (typeof EXPERIMENT_CATEGORIES)[number],
          description: get("description"),
          baselineMinutes: Number(get("baselineMinutes")),
          baselineKind: kind,
          aiMinutes: Number(get("aiMinutes")),
          verificationMinutes: Number(get("verificationMinutes") || 0),
          accuracy: Number(get("accuracy")),
          lessons: get("lessons"),
          wouldReuse: reuse,
          promptId: pid ? Number(pid) : null,
        });
        toast.success("Experiment logged");
        onDone();
      } catch {
        toast.error("Check the fields and try again");
      }
    });
  }

  return (
    <form onSubmit={submit} className="space-y-3 rounded-lg border bg-card p-3.5" aria-label="New experiment">
      <p className="text-xs text-muted-foreground">Describe the task in sanitized, generic terms. Do not include code, ticket text, names or anything confidential.</p>
      <div className="grid gap-3 sm:grid-cols-3">
        <F label="Date" id="x-date"><Input id="x-date" name="date" type="date" required defaultValue={today} /></F>
        <F label="Task category" id="x-cat">
          <select id="x-cat" name="category" required defaultValue="debugging" className={cn(selectClass, "capitalize")}>
            {EXPERIMENT_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
          </select>
        </F>
        <F label="Linked prompt (optional)" id="x-prompt">
          <select id="x-prompt" name="promptId" defaultValue="" className={selectClass}>
            <option value="">None</option>
            {prompts.map((p) => <option key={p.id} value={p.id}>{p.title}</option>)}
          </select>
        </F>
      </div>
      <F label="Description (sanitized)" id="x-desc"><Input id="x-desc" name="description" required minLength={3} maxLength={500} placeholder="e.g. Triage a flaky integration test" /></F>
      <div className="grid gap-3 sm:grid-cols-4">
        <F label="Traditional time (min)" id="x-base"><Input id="x-base" name="baselineMinutes" type="number" min={0} max={10000} required /></F>
        <F label="AI-assisted (min)" id="x-ai"><Input id="x-ai" name="aiMinutes" type="number" min={0} max={10000} required /></F>
        <F label="Verification (min)" id="x-ver"><Input id="x-ver" name="verificationMinutes" type="number" min={0} max={10000} defaultValue={0} /></F>
        <F label="Accuracy (1-5)" id="x-acc"><Input id="x-acc" name="accuracy" type="number" min={1} max={5} required defaultValue={4} /></F>
      </div>
      <fieldset className="space-y-1.5">
        <legend className="text-xs font-medium">Baseline kind</legend>
        <RadioGroup value={kind} onValueChange={(v) => setKind(v as "estimated" | "measured")} className="gap-1.5">
          <label className="flex items-start gap-2 text-xs"><RadioGroupItem value="estimated" className="mt-0.5" /><span><b className="font-medium">Estimated</b>: your guess at how long it would have taken without AI.</span></label>
          <label className="flex items-start gap-2 text-xs"><RadioGroupItem value="measured" className="mt-0.5" /><span><b className="font-medium">Measured</b>: you timed a comparable task without AI.</span></label>
        </RadioGroup>
      </fieldset>
      <F label="Lessons learned" id="x-less"><Textarea id="x-less" name="lessons" rows={2} maxLength={2000} /></F>
      <label className="flex items-center gap-2 text-sm"><Checkbox checked={reuse} onCheckedChange={(v) => setReuse(v === true)} /> Would reuse this approach</label>
      <div className="flex gap-2">
        <Button type="submit" size="sm" disabled={pending}>Log experiment</Button>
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

function ExperimentTable({ experiments }: { experiments: ExperimentView[] }) {
  const [pending, start] = useTransition();
  const remove = (id: number) =>
    start(async () => {
      try {
        await deleteExperiment(id);
        toast.success("Experiment deleted");
      } catch {
        toast.error("Could not delete");
      }
    });
  return (
    <div className="overflow-x-auto rounded-lg border bg-card">
      <Table className="text-xs">
        <TableHeader>
          <TableRow>
            <TableHead>Date</TableHead>
            <TableHead>Task</TableHead>
            <TableHead>Baseline</TableHead>
            <TableHead className="text-right">Trad.</TableHead>
            <TableHead className="text-right">AI + verify</TableHead>
            <TableHead className="text-right">Saved</TableHead>
            <TableHead className="text-right">Acc.</TableHead>
            <TableHead className="text-right"><span className="sr-only">Actions</span></TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {experiments.map((e) => {
            const r = experimentSavings(e);
            return (
              <TableRow key={e.id}>
                <TableCell className="whitespace-nowrap tabular">{e.date}</TableCell>
                <TableCell className="max-w-64">
                  <div className="truncate" title={e.description}>{e.description}</div>
                  <div className="text-muted-foreground capitalize">{e.category}{e.promptTitle ? ` · ${e.promptTitle}` : ""}{e.wouldReuse ? "" : " · would not reuse"}</div>
                </TableCell>
                <TableCell className="capitalize">{e.baselineKind}</TableCell>
                <TableCell className="text-right tabular">{e.baselineMinutes}m</TableCell>
                <TableCell className="text-right tabular">{r.aiTotal}m</TableCell>
                <TableCell className={cn("whitespace-nowrap text-right tabular font-medium", r.saved < 0 && "text-destructive")}>
                  {r.saved > 0 ? "+" : ""}{r.saved}m ({Math.round(r.pct * 100)}%)
                </TableCell>
                <TableCell className="text-right tabular">{e.accuracy}/5</TableCell>
                <TableCell className="text-right">
                  <Button variant="ghost" size="icon-xs" disabled={pending} onClick={() => remove(e.id)} aria-label={`Delete experiment from ${e.date}`}>
                    <Trash2 className="size-3.5" />
                  </Button>
                </TableCell>
              </TableRow>
            );
          })}
        </TableBody>
      </Table>
    </div>
  );
}
