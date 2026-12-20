"use client";

import { Layers, X } from "lucide-react";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { finishFlashcardSession, reviewFlashcard } from "@/app/actions/learning";
import { Markdown } from "@/components/common/markdown";
import { Button, buttonVariants } from "@/components/ui/button";
import { RATING_LABELS, type Rating, schedule } from "@/lib/core/srs";
import { cn } from "@/lib/utils";

interface Card {
  id: number;
  front: string;
  back: string;
  skillName: string | null;
  ease: number;
  intervalDays: number;
  reps: number;
  lapses: number;
}

const fmtInterval = (days: number) => (days === 0 ? "10m" : days < 30 ? `${days}d` : days < 365 ? `${Math.round(days / 30)}mo` : `${(days / 365).toFixed(1)}y`);

export function ReviewSession({ cards: initial }: { cards: Card[] }) {
  const [queue, setQueue] = useState(initial);
  const [revealed, setRevealed] = useState(false);
  const [reviewed, setReviewed] = useState(0);
  const [finished, setFinished] = useState(false);
  const startedAt = useRef(0);
  useEffect(() => {
    startedAt.current = Date.now();
  }, []);
  const busy = useRef(false);
  const card = queue[0];

  const end = useCallback(async (n: number) => {
    setFinished(true);
    try {
      await finishFlashcardSession(n, Math.round((Date.now() - startedAt.current) / 1000));
    } catch {
      toast.error("Could not log the session.");
    }
  }, []);

  const rate = useCallback(
    async (rating: Rating) => {
      if (!card || !revealed || busy.current) return;
      busy.current = true;
      try {
        await reviewFlashcard(card.id, rating);
        const n = reviewed + 1;
        setReviewed(n);
        setRevealed(false);
        setQueue((q) => {
          const rest = q.slice(1);
          // "Again" cards come back at the end of this session.
          const next = rating === 1 ? [...rest, { ...card, ...schedule(card, 1, new Date()) }] : rest;
          if (next.length === 0) void end(n);
          return next;
        });
      } catch {
        toast.error("Could not save the review.");
      } finally {
        busy.current = false;
      }
    },
    [card, revealed, reviewed, end],
  );

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (finished) return;
      if (e.key === " " || e.key === "Enter") {
        e.preventDefault();
        if (!revealed) setRevealed(true);
        else void rate(3);
      }
      const n = Number(e.key);
      if (revealed && n >= 1 && n <= 4) void rate(n as Rating);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [revealed, rate, finished]);

  if (initial.length === 0 || finished) {
    return (
      <div className="mx-auto flex max-w-md flex-col items-center py-16 text-center">
        <Layers className="size-6 text-muted-foreground" />
        <h1 className="mt-3 text-lg font-semibold">{finished ? `Reviewed ${reviewed} card${reviewed === 1 ? "" : "s"}` : "No cards due"}</h1>
        <p className="mt-1 text-sm text-muted-foreground">{finished ? "Next reviews are scheduled with SM-2." : "Cards unlock when you complete lessons. Come back tomorrow, or add your own."}</p>
        <div className="mt-6 flex gap-2">
          <Link href="/flashcards" className={buttonVariants({ variant: "outline" })}>Deck</Link>
          <Link href="/today" className={buttonVariants()}>Back to Today</Link>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto flex min-h-[calc(100vh-8rem)] max-w-xl flex-col">
      <div className="flex items-center gap-3">
        <Link href="/flashcards" aria-label="End review" onClick={() => reviewed && void finishFlashcardSession(reviewed, Math.round((Date.now() - startedAt.current) / 1000))} className={buttonVariants({ variant: "ghost", size: "icon-sm" })}><X /></Link>
        <div className="h-2 flex-1 overflow-hidden rounded-full bg-muted">
          <div className="h-full rounded-full bg-primary transition-[width]" style={{ width: `${(100 * reviewed) / (reviewed + queue.length)}%` }} />
        </div>
        <span className="text-xs text-muted-foreground tabular">{queue.length} left</span>
      </div>

      <div className="flex flex-1 flex-col justify-center py-8">
        {card.skillName && <div className="mb-2 text-xs text-muted-foreground">{card.skillName}</div>}
        <div className="rounded-lg border bg-card p-5">
          <p className="text-base font-medium leading-snug">{card.front}</p>
          {revealed && (
            <div className="mt-4 border-t pt-4 animate-in fade-in duration-200">
              <Markdown className="text-sm">{card.back}</Markdown>
            </div>
          )}
        </div>
      </div>

      <div className="sticky bottom-0 border-t bg-background py-3">
        {!revealed ? (
          <Button className="w-full" size="lg" onClick={() => setRevealed(true)}>Show answer <span className="ml-1 text-xs opacity-70">Space</span></Button>
        ) : (
          <div className="grid grid-cols-4 gap-2">
            {([1, 2, 3, 4] as Rating[]).map((r) => (
              <Button key={r} variant={r === 3 ? "default" : "outline"} className={cn("h-auto flex-col py-2", r === 1 && "text-destructive")} onClick={() => void rate(r)}>
                <span>{RATING_LABELS[r]}</span>
                <span className="text-[10px] font-normal opacity-70">{r} · {fmtInterval(schedule(card, r, new Date()).intervalDays)}</span>
              </Button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
