"use client";

import { Check, Loader2 } from "lucide-react";
import { useState, useTransition } from "react";
import { toast } from "sonner";
import { clearBrief } from "@/app/actions/game";
import { Panel } from "@/components/common/ui-bits";
import { withInlineCode } from "@/components/common/inline-code";
import { Button } from "@/components/ui/button";
import type { IndustryBrief } from "@/content/industry";
import { REWARD_XP } from "@/lib/core/game";
import { cn } from "@/lib/utils";

/** Three questions. Misses can be retried, because the goal is to understand, not to score. */
export function BriefCheck({ briefId, questions, cleared }: { briefId: string; questions: IndustryBrief["check"]; cleared: boolean }) {
  const [picks, setPicks] = useState<(string | undefined)[]>(() => questions.map(() => undefined));
  const [saving, startSave] = useTransition();
  const allRight = questions.every((q, i) => picks[i] === q.answer);

  const save = () =>
    startSave(async () => {
      try {
        const { xp } = await clearBrief(briefId, picks as string[]);
        toast.success(xp > 0 ? `Brief cleared. +${xp} XP` : "Brief cleared.");
      } catch {
        toast.error("Could not save that. Try again.");
      }
    });

  return (
    <Panel title="Check yourself" action={cleared ? <span className="flex items-center gap-1 text-xs text-success"><Check className="size-3.5" /> Cleared</span> : <span className="text-xs text-muted-foreground">{REWARD_XP.brief} XP</span>}>
      <ol className="flex flex-col gap-6">
        {questions.map((q, i) => {
          const pick = picks[i];
          const right = pick === q.answer;
          return (
            <li key={q.prompt}>
              <p className="text-sm font-medium">{withInlineCode(q.prompt)}</p>
              <div className="mt-2.5 grid gap-2">
                {q.options.map((o) => (
                  <button
                    key={o}
                    type="button"
                    disabled={right}
                    onClick={() => setPicks((p) => p.map((x, k) => (k === i ? o : x)))}
                    className={cn(
                      "rounded-md border px-3 py-2 text-left text-sm transition-colors",
                      !right && "hover:border-foreground/25 hover:bg-muted/40",
                      pick === o && (right ? "border-success bg-success/10" : "border-destructive bg-destructive/10"),
                      right && pick !== o && "opacity-50",
                    )}
                  >
                    {withInlineCode(o)}
                  </button>
                ))}
              </div>
              {pick !== undefined && <p className="mt-2 text-sm text-muted-foreground" aria-live="polite">{right ? withInlineCode(q.why) : "Not that one. Look again."}</p>}
            </li>
          );
        })}
      </ol>
      {!cleared && allRight && <Button className="mt-5 w-full" onClick={save} disabled={saving}>{saving && <Loader2 className="animate-spin" />} Clear this brief</Button>}
    </Panel>
  );
}
