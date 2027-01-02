import { Check, ChevronRight } from "lucide-react";
import Link from "next/link";
import { Bar, Panel } from "@/components/common/ui-bits";
import { REWARD_XP, type Quest } from "@/lib/core/game";
import type { ClaimState } from "@/lib/game";
import { cn } from "@/lib/utils";
import { ClaimButton } from "./claim-button";

export function QuestBoard({ quests, chest, className }: { quests: Quest[]; chest: ClaimState; className?: string }) {
  const done = quests.filter((q) => q.done).length;
  return (
    <Panel
      title="Daily quests"
      className={className}
      bodyClassName="p-0"
      action={
        <div className="flex items-center gap-2.5">
          <span className="text-xs text-muted-foreground tabular">{done} of {quests.length}</span>
          <ClaimButton kind="chest" state={chest} xp={REWARD_XP.chest} className="h-7" />
        </div>
      }
    >
      <ul className="grid divide-y sm:grid-cols-3 sm:divide-x sm:divide-y-0">
        {quests.map((q) => (
          <li key={q.id}>
            <Link href={q.href} className="group flex h-full items-center gap-3 px-3.5 py-3 hover:bg-muted/40">
              <span className={cn("grid size-6 shrink-0 place-items-center rounded-md border", q.done && "border-success bg-success/15 text-success")}>
                {q.done ? <Check className="size-3.5" /> : <ChevronRight className="size-3.5 text-muted-foreground transition-transform group-hover:translate-x-0.5" />}
              </span>
              <span className="min-w-0 flex-1">
                <span className={cn("block text-sm", q.done && "text-muted-foreground")}>{q.title}</span>
                {q.target > 1 && (
                  <span className="mt-1.5 flex items-center gap-2">
                    <Bar value={q.value} max={q.target} className="flex-1" />
                    <span className="text-[11px] text-muted-foreground tabular">{q.value}/{q.target} {q.unit}</span>
                  </span>
                )}
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </Panel>
  );
}
