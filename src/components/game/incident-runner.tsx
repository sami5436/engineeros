"use client";

import { Clock, Loader2, Search, Siren, X } from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useState, useTransition } from "react";
import { toast } from "sonner";
import { submitIncident } from "@/app/actions/game";
import { withInlineCode } from "@/components/common/inline-code";
import { Button, buttonVariants } from "@/components/ui/button";
import type { Incident } from "@/content/incidents";
import { INCIDENT_MINUTES, incidentClock, type IncidentMoves, incidentStars, WRONG_CAUSE_COST, WRONG_FIX_COST } from "@/lib/core/game";
import { cn } from "@/lib/utils";
import type { ChallengeId } from "@/lib/core/daily-run";
import { CaseDebrief } from "./case-debrief";
import { NextChallenge } from "./next-challenge";
import { Stars } from "./stars";
import { XpResult } from "./xp-result";

type Result = Awaited<ReturnType<typeof submitIncident>>;

/** `incident` arrives with its options already in a fixed shuffled order. */
export function IncidentRunner({ incident: c, number, challengesDone, closedToday }: { incident: Incident; number: number; challengesDone: ChallengeId[]; closedToday: React.ReactNode }) {
  const [moves, setMoves] = useState<IncidentMoves>({ clues: [], causes: [], fixes: [] });
  const [result, setResult] = useState<Result | null>(null);
  const [saving, startSave] = useTransition();
  const startedAt = useRef(0);
  useEffect(() => {
    startedAt.current = Date.now();
  }, []);

  const left = incidentClock(c, moves);
  const causeFound = moves.causes.at(-1) === c.cause.answer;
  const fixed = moves.fixes.at(-1) === c.fix.answer;

  const close = () =>
    startSave(async () => {
      try {
        setResult(await submitIncident(c.id, moves, (Date.now() - startedAt.current) / 1000));
        window.scrollTo({ top: 0 });
      } catch {
        toast.error("Could not close the case. If it is past midnight, reload for the new one.");
      }
    });

  if (result) {
    return (
      <div className="flex flex-col gap-4">
        <div className="flex flex-col items-center gap-3 py-2 text-center">
          <Stars n={result.stars} className="size-7" />
          <h1 className="text-xl font-semibold">Case {number} closed with {result.minutesLeft} minutes left</h1>
          <div className="w-full max-w-md"><XpResult before={result.totalXpBefore} gained={result.xp} /></div>
        </div>
        <CaseDebrief incident={c} />
        <NextChallenge done={challengesDone} finished="incident" className="mx-auto max-w-md" />
        <Link href="/arcade" className={buttonVariants({ variant: "ghost", className: "self-center" })}>Back to Arcade</Link>
      </div>
    );
  }

  if (closedToday && !saving) return closedToday;

  return (
    <div className="grid items-start gap-4 lg:grid-cols-[1fr_22rem]">
      <div className="flex min-w-0 flex-col gap-4">
        <section className="rounded-lg border border-destructive/40 bg-destructive/5 p-4 sm:p-5">
          <div className="flex items-center gap-1.5 text-xs font-medium text-destructive"><Siren className="size-3.5" /> Case {number}</div>
          <h1 className="mt-1 text-xl font-semibold tracking-tight">{c.codename}</h1>
          <p className="mt-2 text-[15px] leading-relaxed">{c.page}</p>
        </section>

        <section aria-label="Investigation" className="rounded-lg border bg-card">
          <div className="flex h-10 items-center border-b px-3.5 text-[13px] font-medium">Investigate</div>
          <ul className="divide-y">
            {c.clues.map((clue, i) => {
              const open = moves.clues.includes(i);
              return (
                <li key={clue.label}>
                  {open ? (
                    <div className="animate-in fade-in px-3.5 py-3 duration-300">
                      <div className="text-xs text-muted-foreground">{clue.label}</div>
                      <p className="mt-1 text-sm leading-relaxed [overflow-wrap:anywhere]">{withInlineCode(clue.text)}</p>
                    </div>
                  ) : (
                    <button type="button" disabled={fixed} onClick={() => setMoves((m) => ({ ...m, clues: [...m.clues, i] }))} className="flex w-full items-center gap-2.5 px-3.5 py-3 text-left text-sm transition-colors hover:bg-muted/40 disabled:opacity-50">
                      <Search className="size-4 text-muted-foreground" />
                      <span className="flex-1">{clue.label}</span>
                      <span className="text-xs text-muted-foreground tabular">{clue.cost} min</span>
                    </button>
                  )}
                </li>
              );
            })}
          </ul>
        </section>
      </div>

      <div className="flex flex-col gap-4 lg:sticky lg:top-6">
        <IncidentClock left={left} />
        <Decision
          key="cause"
          title="What is the root cause?"
          note={`A wrong call costs ${WRONG_CAUSE_COST} minutes.`}
          q={c.cause}
          picks={moves.causes}
          onPick={(p) => setMoves((m) => ({ ...m, causes: [...m.causes, p] }))}
        />
        {causeFound && (
          <Decision
            key="fix"
            title={c.fix.prompt}
            note={`A wrong call costs ${WRONG_FIX_COST} minutes.`}
            q={c.fix}
            picks={moves.fixes}
            onPick={(p) => setMoves((m) => ({ ...m, fixes: [...m.fixes, p] }))}
          />
        )}
        {fixed && (
          <Button size="lg" onClick={close} disabled={saving} autoFocus>
            {saving && <Loader2 className="animate-spin" />} Close the case
          </Button>
        )}
      </div>
    </div>
  );
}

function IncidentClock({ left }: { left: number }) {
  return (
    <div className="rounded-lg border bg-card p-3.5">
      <div className="flex items-center justify-between">
        <span className="flex items-center gap-1.5 text-xs text-muted-foreground"><Clock className="size-3.5" /> Time to resolve</span>
        <Stars n={incidentStars(left)} />
      </div>
      <div className="mt-1 text-3xl font-semibold tabular tracking-tight" aria-live="polite">{left}<span className="text-sm font-normal text-muted-foreground"> minutes</span></div>
      <div className="relative mt-2.5 h-2 rounded-full bg-muted">
        <div className={cn("h-full rounded-full transition-[width] duration-500", left >= 20 ? "bg-primary" : "bg-destructive")} style={{ width: `${(100 * left) / INCIDENT_MINUTES}%` }} />
        {[20, 40].map((m) => <span key={m} aria-hidden className="absolute inset-y-0 w-0.5 bg-background" style={{ left: `${(100 * m) / INCIDENT_MINUTES}%` }} />)}
      </div>
    </div>
  );
}

function Decision({ title, note, q, picks, onPick }: { title: string; note: string; q: { options: string[]; answer: string }; picks: string[]; onPick: (p: string) => void }) {
  const solved = picks.at(-1) === q.answer;
  return (
    <section className="animate-in fade-in rounded-lg border bg-card p-3.5 duration-300">
      <h2 className="text-sm font-medium">{title}</h2>
      {!solved && <p className="mt-0.5 text-xs text-muted-foreground">{note}</p>}
      <div className="mt-3 grid gap-2">
        {(solved ? [q.answer] : q.options).map((o) => {
          const wrong = picks.includes(o) && o !== q.answer;
          return (
            <button
              key={o}
              type="button"
              disabled={solved || wrong}
              onClick={() => onPick(o)}
              className={cn(
                "flex items-start gap-2 rounded-md border px-3 py-2.5 text-left text-sm transition-colors",
                !solved && !wrong && "hover:border-foreground/25 hover:bg-muted/40",
                solved && "border-success bg-success/10",
                wrong && "border-destructive/40 text-muted-foreground line-through",
              )}
            >
              {wrong && <X className="mt-0.5 size-3.5 shrink-0 text-destructive" />}
              {withInlineCode(o)}
            </button>
          );
        })}
      </div>
    </section>
  );
}
