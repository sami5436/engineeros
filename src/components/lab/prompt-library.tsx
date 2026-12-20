"use client";

import { Check, ChevronDown, ChevronRight, Copy, Plus, Search, Star, Trash2 } from "lucide-react";
import { useMemo, useState, useTransition } from "react";
import { toast } from "sonner";
import { Empty } from "@/components/common/ui-bits";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { createPrompt, deletePrompt, recordPromptUse, setPromptFavorite } from "@/app/actions/lab";
import { cn } from "@/lib/utils";

export interface PromptView {
  id: number;
  own: boolean;
  category: string;
  title: string;
  template: string;
  instructions: string;
  expectedOutput: string;
  pitfalls: string[];
  favorite: boolean;
  useCount: number;
}

const PLACEHOLDER = /\{\{\s*([^{}\n]+?)\s*\}\}/g;

export function placeholdersOf(template: string): string[] {
  return [...new Set([...template.matchAll(PLACEHOLDER)].map((m) => m[1]))];
}

export function fillTemplate(template: string, values: Record<string, string>): string {
  return template.replace(PLACEHOLDER, (whole, name: string) => (values[name]?.trim() ? values[name] : whole));
}

export function PromptLibrary({ prompts }: { prompts: PromptView[] }) {
  const [q, setQ] = useState("");
  const [category, setCategory] = useState<string | null>(null);
  const [favOnly, setFavOnly] = useState(false);
  const [openId, setOpenId] = useState<number | null>(null);

  const categories = useMemo(() => [...new Set(prompts.map((p) => p.category))].sort(), [prompts]);
  const shown = useMemo(() => {
    const needle = q.trim().toLowerCase();
    return prompts
      .filter((p) => (!category || p.category === category) && (!favOnly || p.favorite))
      .filter((p) => !needle || `${p.title} ${p.category} ${p.template}`.toLowerCase().includes(needle))
      .sort((a, b) => b.useCount - a.useCount || a.title.localeCompare(b.title));
  }, [prompts, q, category, favOnly]);

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        <div className="relative min-w-52 flex-1">
          <Search className="pointer-events-none absolute left-2.5 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground" />
          <Input aria-label="Search prompts" placeholder="Search title, category, template" className="pl-8" value={q} onChange={(e) => setQ(e.target.value)} />
        </div>
        <Button variant={favOnly ? "default" : "outline"} size="sm" aria-pressed={favOnly} onClick={() => setFavOnly((v) => !v)}>
          <Star className="size-3.5" /> Favorites
        </Button>
        <NewPromptDialog />
      </div>
      <div className="flex flex-wrap gap-1.5" role="group" aria-label="Filter by category">
        <Chip active={category === null} onClick={() => setCategory(null)}>All</Chip>
        {categories.map((c) => (
          <Chip key={c} active={category === c} onClick={() => setCategory(category === c ? null : c)}>{c}</Chip>
        ))}
      </div>

      {shown.length === 0 ? (
        <Empty icon={Search} title="No prompts match">Clear the filters or create your own template.</Empty>
      ) : (
        <ul className="space-y-2">
          {shown.map((p) => (
            <PromptCard key={p.id} prompt={p} open={openId === p.id} onToggle={() => setOpenId(openId === p.id ? null : p.id)} />
          ))}
        </ul>
      )}
    </div>
  );
}

function Chip({ active, onClick, children }: { active: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className={cn("rounded-full border px-2.5 py-0.5 text-xs capitalize transition-colors", active ? "border-primary bg-primary text-primary-foreground" : "text-muted-foreground hover:bg-muted hover:text-foreground")}
    >
      {children}
    </button>
  );
}

function PromptCard({ prompt: p, open, onToggle }: { prompt: PromptView; open: boolean; onToggle: () => void }) {
  const [pending, start] = useTransition();
  const fav = () =>
    start(async () => {
      try {
        await setPromptFavorite(p.id, !p.favorite);
      } catch {
        toast.error("Could not update favorite");
      }
    });
  return (
    <li className="rounded-lg border bg-card">
      <div className="flex items-center gap-2 px-3 py-2">
        <button type="button" aria-expanded={open} onClick={onToggle} className="flex min-w-0 flex-1 items-center gap-2 text-left">
          {open ? <ChevronDown className="size-3.5 shrink-0 text-muted-foreground" /> : <ChevronRight className="size-3.5 shrink-0 text-muted-foreground" />}
          <span className="truncate text-sm font-medium">{p.title}</span>
          <span className="shrink-0 rounded border px-1.5 text-[11px] capitalize text-muted-foreground">{p.category}</span>
          {p.own && <span className="shrink-0 text-[11px] text-muted-foreground">yours</span>}
        </button>
        <span className="shrink-0 text-xs tabular text-muted-foreground" title="Times copied">{p.useCount} uses</span>
        <Button variant="ghost" size="icon-xs" disabled={pending} onClick={fav} aria-pressed={p.favorite} aria-label={p.favorite ? `Unfavorite ${p.title}` : `Favorite ${p.title}`}>
          <Star className={cn("size-3.5", p.favorite && "fill-amber-400 text-amber-400")} />
        </Button>
      </div>
      {open && <PromptDetail prompt={p} />}
    </li>
  );
}

function PromptDetail({ prompt: p }: { prompt: PromptView }) {
  const names = useMemo(() => placeholdersOf(p.template), [p.template]);
  const [values, setValues] = useState<Record<string, string>>({});
  const [copied, setCopied] = useState(false);
  const [pending, start] = useTransition();
  const filled = fillTemplate(p.template, values);

  const copy = () =>
    start(async () => {
      try {
        await navigator.clipboard.writeText(filled);
      } catch {
        toast.error("Clipboard unavailable");
        return;
      }
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
      toast.success("Copied. Paste it into your approved assistant.");
      try {
        await recordPromptUse(p.id);
      } catch {
        toast.error("Copied, but the use was not recorded");
      }
    });

  const remove = () =>
    start(async () => {
      try {
        await deletePrompt(p.id);
        toast.success("Prompt deleted");
      } catch {
        toast.error("Could not delete prompt");
      }
    });

  return (
    <div className="space-y-3 border-t px-3 py-3 text-sm">
      {p.instructions && (
        <Section title="How to use">
          <p className="whitespace-pre-wrap text-muted-foreground">{p.instructions}</p>
        </Section>
      )}
      {names.length > 0 && (
        <Section title="Fill in placeholders">
          <div className="grid gap-2 sm:grid-cols-2">
            {names.map((n) => (
              <div key={n} className="space-y-1">
                <Label htmlFor={`ph-${p.id}-${n}`} className="text-xs">{n}</Label>
                <Input id={`ph-${p.id}-${n}`} value={values[n] ?? ""} placeholder={`{{${n}}}`} onChange={(e) => setValues((v) => ({ ...v, [n]: e.target.value }))} />
              </div>
            ))}
          </div>
        </Section>
      )}
      <Section title="Preview">
        <pre className="max-h-72 overflow-auto whitespace-pre-wrap rounded-md border bg-muted/40 p-2.5 font-mono text-xs">{filled}</pre>
        <div className="mt-2 flex items-center gap-2">
          <Button size="sm" onClick={copy} disabled={pending}>
            {copied ? <Check className="size-3.5" /> : <Copy className="size-3.5" />} {copied ? "Copied" : "Copy"}
          </Button>
          {p.own && (
            <Button size="sm" variant="destructive" onClick={remove} disabled={pending}>
              <Trash2 className="size-3.5" /> Delete
            </Button>
          )}
        </div>
      </Section>
      {p.expectedOutput && (
        <Section title="Expected output">
          <p className="whitespace-pre-wrap text-muted-foreground">{p.expectedOutput}</p>
        </Section>
      )}
      {p.pitfalls.length > 0 && (
        <Section title="Common pitfalls">
          <ul className="list-disc space-y-0.5 pl-4 text-muted-foreground">
            {p.pitfalls.map((x, i) => <li key={i}>{x}</li>)}
          </ul>
        </Section>
      )}
    </div>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div>
      <div className="mb-1 text-xs font-medium">{title}</div>
      {children}
    </div>
  );
}

function NewPromptDialog() {
  const [open, setOpen] = useState(false);
  const [pending, start] = useTransition();

  function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const get = (k: string) => String(f.get(k) ?? "");
    start(async () => {
      try {
        await createPrompt({
          category: get("category"),
          title: get("title"),
          template: get("template"),
          instructions: get("instructions"),
          expectedOutput: get("expectedOutput"),
          pitfalls: get("pitfalls").split("\n").map((l) => l.trim()).filter(Boolean),
        });
        toast.success("Prompt created");
        setOpen(false);
      } catch {
        toast.error("Check the fields and try again");
      }
    });
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger render={<Button variant="outline" size="sm" />}>
        <Plus className="size-3.5" /> New prompt
      </DialogTrigger>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>New prompt template</DialogTitle>
          <DialogDescription>Use {"{{placeholder}}"} for values you fill in later. Keep it generic: no confidential content.</DialogDescription>
        </DialogHeader>
        <form onSubmit={submit} className="space-y-3">
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Title" name="title" required maxLength={120} />
            <Field label="Category" name="category" required maxLength={40} placeholder="e.g. debugging" />
          </div>
          <div className="space-y-1">
            <Label htmlFor="np-template" className="text-xs">Template</Label>
            <Textarea id="np-template" name="template" required minLength={10} maxLength={6000} rows={5} className="font-mono text-xs" />
          </div>
          <div className="space-y-1">
            <Label htmlFor="np-instructions" className="text-xs">Usage instructions</Label>
            <Textarea id="np-instructions" name="instructions" maxLength={2000} rows={2} />
          </div>
          <div className="space-y-1">
            <Label htmlFor="np-expected" className="text-xs">Expected output</Label>
            <Textarea id="np-expected" name="expectedOutput" maxLength={2000} rows={2} />
          </div>
          <div className="space-y-1">
            <Label htmlFor="np-pitfalls" className="text-xs">Common pitfalls (one per line)</Label>
            <Textarea id="np-pitfalls" name="pitfalls" rows={3} />
          </div>
          <Button type="submit" size="sm" disabled={pending}>Create prompt</Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function Field({ label, name, ...rest }: { label: string; name: string } & React.ComponentProps<"input">) {
  return (
    <div className="space-y-1">
      <Label htmlFor={`np-${name}`} className="text-xs">{label}</Label>
      <Input id={`np-${name}`} name={name} {...rest} />
    </div>
  );
}
