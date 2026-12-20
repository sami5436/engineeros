"use client";

import { Check, Clock, ExternalLink, Plus, Trash2 } from "lucide-react";
import Link from "next/link";
import { useState, useTransition } from "react";
import { toast } from "sonner";
import { addMilestone, createProject, deleteMilestone, deleteProject, toggleMilestone, updateProject } from "@/app/actions/projects";
import { Bar } from "@/components/common/ui-bits";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";

type Status = "not_started" | "in_progress" | "done";
interface Project {
  id: number;
  title: string;
  description: string;
  difficulty: "beginner" | "intermediate" | "advanced";
  status: Status;
  isCustom: boolean;
  estimatedHours: number;
  repoUrl: string;
  notes: string;
  learningObjectives: string[];
  acceptanceCriteria: string[];
  testingRequirements: string[];
  milestones: { id: number; title: string; done: boolean }[];
  skills: { id: string; name: string; level: number }[];
}

const STATUS_LABEL: Record<Status, string> = { not_started: "Not started", in_progress: "In progress", done: "Done" };
const selectCls = "h-8 rounded-lg border bg-background px-2 text-xs";

export function ProjectBoard({ projects, allSkills }: { projects: Project[]; allSkills: { id: string; name: string; track: string }[] }) {
  const [filter, setFilter] = useState<Status | "all">("all");
  const [openId, setOpenId] = useState<number | null>(null);
  const open = projects.find((p) => p.id === openId) ?? null;
  const shown = projects.filter((p) => filter === "all" || p.status === filter);

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center gap-2">
        {(["all", "in_progress", "not_started", "done"] as const).map((f) => (
          <button key={f} onClick={() => setFilter(f)} className={cn("rounded-md border px-2.5 py-1 text-xs", filter === f ? "border-primary bg-primary/10" : "hover:bg-muted")}>
            {f === "all" ? "All" : STATUS_LABEL[f]} <span className="text-muted-foreground tabular">{f === "all" ? projects.length : projects.filter((p) => p.status === f).length}</span>
          </button>
        ))}
        <NewProject allSkills={allSkills} />
      </div>
      {(["beginner", "intermediate", "advanced"] as const).map((d) => {
        const list = shown.filter((p) => p.difficulty === d);
        if (!list.length) return null;
        return (
          <section key={d}>
            <h2 className="mb-2 text-sm font-semibold capitalize">{d}</h2>
            <div className="grid gap-2 md:grid-cols-2 xl:grid-cols-3">
              {list.map((p) => {
                const done = p.milestones.filter((m) => m.done).length;
                return (
                  <button key={p.id} onClick={() => setOpenId(p.id)} className="flex flex-col gap-2 rounded-lg border bg-card p-3 text-left transition-colors hover:border-foreground/20">
                    <div className="flex items-start justify-between gap-2">
                      <span className="text-sm font-medium">{p.title}</span>
                      <Badge variant={p.status === "done" ? "default" : "outline"} className="shrink-0">{STATUS_LABEL[p.status]}</Badge>
                    </div>
                    <p className="line-clamp-2 text-xs text-muted-foreground">{p.description}</p>
                    <div className="mt-auto flex items-center gap-2 text-[11px] text-muted-foreground">
                      <Clock className="size-3" /> ~{p.estimatedHours}h
                      <span className="tabular">· {done}/{p.milestones.length} milestones</span>
                      {p.isCustom && <span>· custom</span>}
                    </div>
                    <Bar value={done} max={Math.max(1, p.milestones.length)} />
                  </button>
                );
              })}
            </div>
          </section>
        );
      })}

      <Sheet open={Boolean(open)} onOpenChange={(o) => !o && setOpenId(null)}>
        <SheetContent className="w-full overflow-y-auto sm:max-w-lg">{open && <ProjectDetail key={open.id} p={open} onClose={() => setOpenId(null)} />}</SheetContent>
      </Sheet>
    </div>
  );
}

function ProjectDetail({ p, onClose }: { p: Project; onClose: () => void }) {
  const [pending, start] = useTransition();
  const [repo, setRepo] = useState(p.repoUrl);
  const [notes, setNotes] = useState(p.notes);
  const [milestone, setMilestone] = useState("");
  const run = (fn: () => Promise<unknown>, ok?: string) =>
    start(async () => {
      try {
        await fn();
        if (ok) toast.success(ok);
      } catch (e) {
        toast.error(e instanceof Error && e.message.length < 120 ? e.message : "Could not save.");
      }
    });

  return (
    <div className="flex flex-col gap-4 p-4">
      <SheetHeader className="p-0">
        <div className="text-xs capitalize text-muted-foreground">{p.difficulty} · ~{p.estimatedHours} hours</div>
        <SheetTitle>{p.title}</SheetTitle>
        <SheetDescription>{p.description}</SheetDescription>
      </SheetHeader>
      <div className="flex items-center gap-2">
        <Label htmlFor="status" className="text-xs">Status</Label>
        <select id="status" className={selectCls} value={p.status} onChange={(e) => run(() => updateProject(p.id, { status: e.target.value as Status }), "Status updated.")}>
          {(Object.keys(STATUS_LABEL) as Status[]).map((s) => <option key={s} value={s}>{STATUS_LABEL[s]}</option>)}
        </select>
      </div>
      <Section title="Required skills">
        <div className="flex flex-wrap gap-1">
          {p.skills.map((k) => <Link key={k.id} href={`/learn/${k.id}`}><Badge variant="outline">{k.name} · L{k.level}</Badge></Link>)}
          {p.skills.length === 0 && <span className="text-xs text-muted-foreground">None linked.</span>}
        </div>
      </Section>
      <List title="Learning objectives" items={p.learningObjectives} />
      <Section title="Milestones">
        <ul className="flex flex-col gap-1.5">
          {p.milestones.map((m) => (
            <li key={m.id} className="group flex items-start gap-2 text-sm">
              <Checkbox checked={m.done} onCheckedChange={(v) => run(() => toggleMilestone(m.id, Boolean(v)))} aria-label={`Mark ${m.title} done`} className="mt-0.5" />
              <span className={cn("flex-1", m.done && "text-muted-foreground line-through")}>{m.title}</span>
              <button onClick={() => run(() => deleteMilestone(m.id))} aria-label="Delete milestone" className="opacity-0 group-hover:opacity-100"><Trash2 className="size-3 text-muted-foreground" /></button>
            </li>
          ))}
        </ul>
        <form className="mt-2 flex gap-2" onSubmit={(e) => { e.preventDefault(); if (milestone.trim()) run(async () => { await addMilestone(p.id, milestone); setMilestone(""); }); }}>
          <Input value={milestone} onChange={(e) => setMilestone(e.target.value)} placeholder="Add milestone" className="h-7 text-xs" aria-label="New milestone" />
          <Button size="sm" variant="outline" type="submit" disabled={pending}><Plus /></Button>
        </form>
      </Section>
      <List title="Acceptance criteria" items={p.acceptanceCriteria} check />
      <List title="Testing requirements" items={p.testingRequirements} />
      <Section title="GitHub repository">
        <div className="flex gap-2">
          <Input value={repo} onChange={(e) => setRepo(e.target.value)} placeholder="https://github.com/you/project" className="h-8 text-xs" aria-label="Repository URL" />
          <Button size="sm" variant="outline" disabled={pending || repo === p.repoUrl} onClick={() => run(() => updateProject(p.id, { repoUrl: repo }), "Saved.")}>Save</Button>
          {p.repoUrl && <a href={p.repoUrl} target="_blank" rel="noreferrer" className="grid place-items-center px-1" aria-label="Open repository"><ExternalLink className="size-4" /></a>}
        </div>
      </Section>
      <Section title="Notes">
        <Textarea value={notes} onChange={(e) => setNotes(e.target.value)} onBlur={() => notes !== p.notes && run(() => updateProject(p.id, { notes }))} className="min-h-24 text-xs" placeholder="Design decisions, blockers, what you learned" />
      </Section>
      {p.isCustom && (
        <Button variant="destructive" size="sm" className="self-start" onClick={() => { if (confirm(`Delete "${p.title}"? This cannot be undone.`)) run(async () => { await deleteProject(p.id); onClose(); }, "Deleted."); }}>
          <Trash2 /> Delete project
        </Button>
      )}
    </div>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div>
      <div className="mb-1.5 text-xs font-medium">{title}</div>
      {children}
    </div>
  );
}

function List({ title, items, check }: { title: string; items: string[]; check?: boolean }) {
  if (!items.length) return null;
  return (
    <Section title={title}>
      <ul className="flex flex-col gap-1 text-[13px]">
        {items.map((x, i) => (
          <li key={i} className="flex gap-2">{check ? <Check className="mt-0.5 size-3.5 shrink-0 text-muted-foreground" /> : <span className="text-muted-foreground">·</span>}{x}</li>
        ))}
      </ul>
    </Section>
  );
}

function NewProject({ allSkills }: { allSkills: { id: string; name: string; track: string }[] }) {
  const [open, setOpen] = useState(false);
  const [pending, start] = useTransition();
  const [skills, setSkills] = useState<string[]>([]);
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger render={<Button size="sm" className="ml-auto" />}><Plus /> Custom project</DialogTrigger>
      <DialogContent className="max-h-[85vh] overflow-y-auto sm:max-w-lg">
        <DialogHeader><DialogTitle>New project</DialogTitle></DialogHeader>
        <form
          className="flex flex-col gap-2.5"
          onSubmit={(e) => {
            e.preventDefault();
            const f = new FormData(e.currentTarget);
            const str = (k: string) => String(f.get(k) ?? "");
            start(async () => {
              try {
                await createProject({
                  title: str("title"),
                  description: str("description"),
                  difficulty: str("difficulty") as "beginner",
                  estimatedHours: Number(str("hours")) || 10,
                  learningObjectives: str("objectives"),
                  acceptanceCriteria: str("criteria"),
                  testingRequirements: str("testing"),
                  milestones: str("milestones"),
                  skillIds: skills,
                });
                toast.success("Project created.");
                setOpen(false);
                setSkills([]);
              } catch {
                toast.error("Check the title and description.");
              }
            });
          }}
        >
          <Input name="title" placeholder="Title" required aria-label="Title" />
          <Textarea name="description" placeholder="Description" required aria-label="Description" className="min-h-16 text-sm" />
          <div className="flex gap-2">
            <select name="difficulty" className={cn(selectCls, "flex-1")} aria-label="Difficulty" defaultValue="beginner">
              <option value="beginner">Beginner</option><option value="intermediate">Intermediate</option><option value="advanced">Advanced</option>
            </select>
            <Input name="hours" type="number" min={1} max={1000} placeholder="Est. hours" aria-label="Estimated hours" className="w-32" />
          </div>
          <Textarea name="milestones" placeholder="Milestones, one per line" aria-label="Milestones" className="min-h-16 text-xs" />
          <Textarea name="objectives" placeholder="Learning objectives, one per line" aria-label="Learning objectives" className="min-h-12 text-xs" />
          <Textarea name="criteria" placeholder="Acceptance criteria, one per line" aria-label="Acceptance criteria" className="min-h-12 text-xs" />
          <Textarea name="testing" placeholder="Testing requirements, one per line" aria-label="Testing requirements" className="min-h-12 text-xs" />
          <select aria-label="Add required skill" className={selectCls} value="" onChange={(e) => e.target.value && setSkills((s) => [...new Set([...s, e.target.value])])}>
            <option value="">Add a required skill...</option>
            {allSkills.map((k) => <option key={k.id} value={k.id}>{k.track}: {k.name}</option>)}
          </select>
          {skills.length > 0 && (
            <div className="flex flex-wrap gap-1">
              {skills.map((id) => <button type="button" key={id} onClick={() => setSkills((s) => s.filter((x) => x !== id))}><Badge variant="secondary">{allSkills.find((k) => k.id === id)?.name} ×</Badge></button>)}
            </div>
          )}
          <Button type="submit" disabled={pending}>Create project</Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}
