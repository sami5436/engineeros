"use client";

import { Download, Loader2, Monitor, Moon, Sun } from "lucide-react";
import { useTheme } from "next-themes";
import { useState, useTransition } from "react";
import { toast } from "sonner";
import { deleteAccount, savePreferences, saveTrackWeights } from "@/app/actions/settings";
import { Panel } from "@/components/common/ui-bits";
import { Button, buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { DAY_NAMES } from "@/lib/core/dates";
import { cn } from "@/lib/utils";

interface Prefs {
  timezone: string;
  weeklyBudgetMinutes: number;
  defaultSessionMinutes: 15 | 30 | 60 | 120;
  dailyXpGoal: number;
  studyDays: number[];
}
interface Track {
  id: string;
  code: string;
  name: string;
  color: string;
  defaultWeight: number;
}

const TIMEZONES = typeof Intl.supportedValuesOf === "function" ? Intl.supportedValuesOf("timeZone") : ["UTC", "America/Chicago", "America/New_York", "America/Los_Angeles", "Europe/London"];

export function SettingsForm({ prefs: initial, tracks, weights: initialWeights, career }: { prefs: Prefs; tracks: Track[]; weights: Record<string, number>; career: { name: string; weights: Record<string, number> } | null }) {
  const [p, setP] = useState(initial);
  const [w, setW] = useState(initialWeights);
  const [confirm, setConfirm] = useState("");
  const [pending, start] = useTransition();
  const { theme, setTheme } = useTheme();
  const sum = tracks.reduce((n, t) => n + (w[t.id] ?? 0), 0);

  const run = (fn: () => Promise<unknown>, ok: string) =>
    start(async () => {
      try {
        await fn();
        toast.success(ok);
      } catch (e) {
        toast.error(e instanceof Error && e.message.length < 120 ? e.message : "Could not save.");
      }
    });

  const normalize = () => {
    if (sum === 0) return;
    const scaled = tracks.map((t) => ({ id: t.id, v: ((w[t.id] ?? 0) * 100) / sum }));
    const floored = scaled.map((x) => ({ ...x, f: Math.floor(x.v) }));
    let left = 100 - floored.reduce((n, x) => n + x.f, 0);
    floored.sort((a, b) => (b.v - b.f) - (a.v - a.f)).forEach((x) => { if (left > 0) { x.f++; left--; } });
    setW(Object.fromEntries(floored.map((x) => [x.id, x.f])));
  };

  return (
    <div className="flex flex-col gap-4">
      <Panel title="Learning schedule">
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="budget" className="text-xs">Weekly time budget (hours)</Label>
            <Input id="budget" type="number" min={0.5} max={50} step={0.5} value={p.weeklyBudgetMinutes / 60} onChange={(e) => setP({ ...p, weeklyBudgetMinutes: Math.round(Number(e.target.value) * 60) })} />
            <span className="text-[11px] text-muted-foreground">You said 5 to 10 hours outside work. The planner fills this, no more.</span>
          </div>
          <div className="flex flex-col gap-1.5">
            <Label className="text-xs">Default session length</Label>
            <div className="flex rounded-md border p-0.5" role="radiogroup" aria-label="Default session length">
              {([15, 30, 60, 120] as const).map((m) => (
                <button key={m} role="radio" aria-checked={p.defaultSessionMinutes === m} onClick={() => setP({ ...p, defaultSessionMinutes: m })} className={cn("flex-1 rounded px-2 py-1 text-xs", p.defaultSessionMinutes === m && "bg-muted font-medium")}>{m}m</button>
              ))}
            </div>
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="xp" className="text-xs">Daily XP goal</Label>
            <Input id="xp" type="number" min={5} max={500} value={p.dailyXpGoal} onChange={(e) => setP({ ...p, dailyXpGoal: Number(e.target.value) })} />
            <span className="text-[11px] text-muted-foreground">A drill earns about 10 to 26 XP; a lesson 20.</span>
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="tz" className="text-xs">Timezone</Label>
            <select id="tz" value={p.timezone} onChange={(e) => setP({ ...p, timezone: e.target.value })} className="h-8 rounded-lg border bg-background px-2 text-sm">
              {TIMEZONES.map((tz) => <option key={tz} value={tz}>{tz}</option>)}
            </select>
          </div>
          <div className="flex flex-col gap-1.5 sm:col-span-2">
            <Label className="text-xs">Study days</Label>
            <div className="flex gap-1">
              {DAY_NAMES.map((d, i) => {
                const on = p.studyDays.includes(i);
                return (
                  <button key={d} aria-pressed={on} onClick={() => setP({ ...p, studyDays: on ? p.studyDays.filter((x) => x !== i) : [...p.studyDays, i] })} className={cn("w-11 rounded-md border py-1 text-xs", on && "border-primary bg-primary/10")}>{d}</button>
                );
              })}
            </div>
          </div>
        </div>
        <Button className="mt-4" size="sm" disabled={pending} onClick={() => run(() => savePreferences(p), "Preferences saved.")}>
          {pending && <Loader2 className="animate-spin" />} Save schedule
        </Button>
      </Panel>

      <Panel title="Track weights" action={<span className={cn("text-xs tabular", sum === 100 ? "text-muted-foreground" : "text-destructive")}>Total {sum}%</span>}>
        <p className="mb-3 text-xs text-muted-foreground">Weights decide how often each track appears in your roadmap and daily plan. {career && <>Your career target ({career.name}) is blended in 50/50.</>}</p>
        <div className="flex flex-col gap-2.5">
          {tracks.map((t) => (
            <div key={t.id} className="grid grid-cols-[1fr_auto] items-center gap-3 sm:grid-cols-[200px_1fr_56px]">
              <span className="flex items-center gap-1.5 text-sm"><span className="size-2 rounded-full" style={{ background: t.color }} />{t.code} · {t.name}</span>
              <input type="range" min={0} max={60} value={w[t.id] ?? 0} onChange={(e) => setW({ ...w, [t.id]: Number(e.target.value) })} aria-label={`${t.name} weight`} className="col-span-2 accent-[var(--primary)] sm:col-span-1" />
              <span className="text-right text-xs tabular">{w[t.id] ?? 0}%{career && <span className="block text-[10px] text-muted-foreground">eff. {Math.round(((w[t.id] ?? 0) + (career.weights[t.id] ?? 0)) / 2)}%</span>}</span>
            </div>
          ))}
        </div>
        <div className="mt-4 flex flex-wrap gap-2">
          <Button size="sm" disabled={pending || sum === 0} onClick={() => run(() => saveTrackWeights(w), "Weights saved. Roadmap re-ordered.")}>Save weights</Button>
          <Button size="sm" variant="outline" onClick={normalize} disabled={sum === 100 || sum === 0}>Scale to 100%</Button>
          <Button size="sm" variant="ghost" onClick={() => setW(Object.fromEntries(tracks.map((t) => [t.id, t.defaultWeight])))}>Reset to defaults</Button>
        </div>
      </Panel>

      <Panel title="Appearance">
        <div className="flex gap-1">
          {[{ v: "light", icon: Sun }, { v: "dark", icon: Moon }, { v: "system", icon: Monitor }].map(({ v, icon: Icon }) => (
            <button key={v} onClick={() => setTheme(v)} aria-pressed={theme === v} className={cn("flex items-center gap-1.5 rounded-md border px-3 py-1.5 text-xs capitalize", theme === v && "border-primary bg-primary/10")}><Icon className="size-3.5" />{v}</button>
          ))}
        </div>
        <p className="mt-3 text-[11px] text-muted-foreground">Shortcuts: ⌘K command palette · [ toggle sidebar · g then d/t/m/f/w/r/s/p/l/j/c/o/a to navigate · in drills, 1 to 4 and Enter.</p>
      </Panel>

      <Panel title="Your data">
        <p className="mb-3 text-xs text-muted-foreground">Everything you record is private to your account. Export it any time as JSON.</p>
        <a href="/api/export" className={buttonVariants({ variant: "outline", size: "sm" })}><Download /> Export all data</a>
        <div className="mt-6 border-t pt-4">
          <Label htmlFor="confirm" className="text-xs text-destructive">Delete account and all data</Label>
          <p className="mb-2 text-[11px] text-muted-foreground">Permanent. Type <span className="font-mono">delete my data</span> to confirm.</p>
          <div className="flex gap-2">
            <Input id="confirm" value={confirm} onChange={(e) => setConfirm(e.target.value)} className="h-8 max-w-56 text-xs" />
            <Button size="sm" variant="destructive" disabled={confirm !== "delete my data" || pending} onClick={() => run(() => deleteAccount(confirm), "Deleted.")}>Delete</Button>
          </div>
        </div>
      </Panel>
    </div>
  );
}
