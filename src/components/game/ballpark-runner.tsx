"use client";

import { Loader2 } from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useState, useTransition } from "react";
import { toast } from "sonner";
import { submitBallpark } from "@/app/actions/game";
import { withInlineCode } from "@/components/common/inline-code";
import { Button, buttonVariants } from "@/components/ui/button";
import type { BallparkItem } from "@/content/ballpark";
import type { ChallengeId } from "@/lib/core/daily-run";
import { BALLPARK_MAX, BALLPARK_STEPS, ballparkPoints, formatQuantity, sliderValue } from "@/lib/core/game";
import { cn } from "@/lib/utils";
import { NextChallenge } from "./next-challenge";
import { Burst, XpResult } from "./xp-result";

type Result = Awaited<ReturnType<typeof submitBallpark>>;
const START = BALLPARK_STEPS / 2;
const quality = (points: number) => (points === 100 ? "Bullseye" : points >= 70 ? "Close" : points >= 30 ? "Right neighborhood" : "Way off");

export function BallparkRunner({ items, date, challengesDone, playedToday }: { items: BallparkItem[]; date: string; challengesDone: ChallengeId[]; playedToday: React.ReactNode }) {
  const [guesses, setGuesses] = useState<number[]>([]);
  const [step, setStep] = useState(START);
  const [revealed, setRevealed] = useState(false);
  const [result, setResult] = useState<Result | null>(null);
  const [saving, startSave] = useTransition();
  const startedAt = useRef(0);
  useEffect(() => {
    startedAt.current = Date.now();
  }, []);

  const round = revealed ? guesses.length - 1 : guesses.length;
  const item = items[round];
  const score = guesses.reduce((n, g, i) => n + ballparkPoints(g, items[i].answer), 0);

  if (result) {
    return (
      <div className="mx-auto flex max-w-xl flex-col gap-4">
        <div className="text-center">
          <div className="text-4xl font-semibold tabular tracking-tight">{result.score}<span className="text-base font-normal text-muted-foreground"> of {BALLPARK_MAX}</span></div>
          <p className="mt-1 text-sm text-muted-foreground">{result.score >= 400 ? "Your intuition is well calibrated." : result.score >= 250 ? "Good instincts. The misses are the ones to remember." : "Every miss is a number you now know."}</p>
        </div>
        <XpResult before={result.totalXpBefore} gained={result.xp} />
        <ul className="divide-y rounded-lg border bg-card">
          {items.map((it, i) => (
            <li key={it.id} className="flex items-baseline gap-3 px-3.5 py-2.5 text-sm">
              <span className="min-w-0 flex-1">{it.prompt}</span>
              <span className="shrink-0 font-medium tabular">{formatQuantity(it.answer)} {it.unit}</span>
              <span className="w-8 shrink-0 text-right text-xs text-muted-foreground tabular">{ballparkPoints(guesses[i], it.answer)}</span>
            </li>
          ))}
        </ul>
        <NextChallenge done={challengesDone} finished="ballpark" autoFocus />
        <Link href="/arcade" className={cn(buttonVariants({ variant: "ghost" }), "self-center")}>Back to Arcade</Link>
      </div>
    );
  }

  if (playedToday && !saving) return playedToday;

  const [lo, hi] = item.range;
  const guess = revealed ? guesses[round] : sliderValue(step, lo, hi);
  const points = ballparkPoints(guess, item.answer);
  const at = (v: number) => `${(100 * Math.log(v / lo)) / Math.log(hi / lo)}%`;
  const last = round === items.length - 1;

  const lock = () => {
    setGuesses((g) => [...g, guess]);
    setRevealed(true);
  };
  const next = () => {
    if (!last) {
      setStep(START);
      setRevealed(false);
      return;
    }
    startSave(async () => {
      try {
        setResult(await submitBallpark(date, guesses, (Date.now() - startedAt.current) / 1000));
      } catch {
        toast.error("Could not save the round. If it is past midnight, reload for new questions.");
      }
    });
  };

  return (
    <div className="mx-auto max-w-xl">
      <div className="mb-4 flex items-center justify-between text-xs text-muted-foreground tabular">
        <span>Question {round + 1} of {items.length}</span>
        <span>{score} points</span>
      </div>
      <form
        key={item.id}
        className="animate-in fade-in slide-in-from-right-2 rounded-lg border bg-card p-4 duration-200 sm:p-6"
        onSubmit={(e) => {
          e.preventDefault();
          if (revealed) next();
          else lock();
        }}
      >
        <label htmlFor="guess" className="block text-base font-medium leading-snug">{item.prompt}</label>
        <div className="my-6 text-center text-4xl font-semibold tabular tracking-tight">
          {formatQuantity(guess)}<span className="text-lg font-normal text-muted-foreground"> {item.unit}</span>
        </div>
        {revealed ? (
          <div className="relative mx-2 my-7 h-2 rounded-full bg-muted" role="img" aria-label={`You said ${formatQuantity(guess)}, the answer is ${formatQuantity(item.answer)} ${item.unit}`}>
            <span className="absolute -top-1 h-4 w-1 -translate-x-1/2 rounded-full bg-muted-foreground" style={{ left: at(guess) }} />
            <span className="absolute -top-2 h-6 w-1.5 -translate-x-1/2 rounded-full bg-success" style={{ left: at(item.answer) }} />
          </div>
        ) : (
          <input
            id="guess"
            type="range"
            min={0}
            max={BALLPARK_STEPS}
            value={step}
            autoFocus
            onChange={(e) => setStep(Number(e.target.value))}
            aria-valuetext={`${formatQuantity(guess)} ${item.unit}`}
            className="my-4 h-6 w-full cursor-pointer accent-primary"
          />
        )}
        <div className="flex justify-between text-[11px] text-muted-foreground tabular"><span>{formatQuantity(lo)}</span><span>{formatQuantity(hi)}</span></div>

        {revealed && (
          <div className="animate-in fade-in mt-5 border-t pt-4 duration-300">
            <div className="flex items-baseline justify-between gap-3">
              <p className="text-sm">Answer: <span className="font-semibold tabular">{formatQuantity(item.answer)} {item.unit}</span></p>
              <p className={cn("relative text-sm font-medium tabular", points >= 70 ? "text-success" : "text-muted-foreground")}>{points === 100 && <Burst />}{quality(points)}, {points}</p>
            </div>
            <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{withInlineCode(item.why)}</p>
          </div>
        )}
        <Button type="submit" size="lg" className="mt-5 w-full" disabled={saving} autoFocus={revealed} key={revealed ? "next" : "lock"}>
          {saving && <Loader2 className="animate-spin" />} {revealed ? (last ? "See your score" : "Next") : "Lock it in"}
        </Button>
      </form>
    </div>
  );
}
