"use client";

import { ArrowRight, Check } from "lucide-react";
import Link from "next/link";
import { useEffect, useRef } from "react";
import { buttonVariants } from "@/components/ui/button";
import { CHALLENGES, type ChallengeId, nextChallenge } from "@/lib/core/daily-run";
import { cn } from "@/lib/utils";

/**
 * Progress through today's run and one button to the next challenge.
 * `finished` counts as done right away, before the page has refreshed with the saved result.
 */
export function NextChallenge({ done, finished, moreHref = "/drill/session", autoFocus, className }: { done: ChallengeId[]; finished?: ChallengeId; moreHref?: string; autoFocus?: boolean; className?: string }) {
  // The autoFocus attribute does nothing on a link. Focusing it lets Enter continue the run.
  const button = useRef<HTMLAnchorElement>(null);
  useEffect(() => {
    if (autoFocus) button.current?.focus({ preventScroll: true });
  }, [autoFocus]);
  const all = new Set(finished ? [...done, finished] : done);
  const next = nextChallenge(all);
  return (
    <section aria-label="Today's challenges" className={cn("w-full rounded-lg border bg-card p-3.5 text-left", className)}>
      <ol className="grid grid-cols-3 gap-2">
        {CHALLENGES.map((c) => {
          const isDone = all.has(c.id);
          return (
            <li key={c.id} className={cn("border-t-2 pt-2 text-xs", isDone ? "border-primary text-foreground" : "border-muted text-muted-foreground")}>
              <span className="flex items-center gap-1">{isDone && <Check className="size-3 shrink-0 text-primary" aria-label="Done" />}{c.name}</span>
            </li>
          );
        })}
      </ol>
      <Link ref={button} href={next?.href ?? moreHref} className={cn(buttonVariants({ size: "lg" }), "mt-3.5 w-full")}>
        {next ? `Next: ${next.name}` : "All done. Do another drill level"} <ArrowRight />
      </Link>
    </section>
  );
}
