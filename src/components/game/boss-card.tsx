import Link from "next/link";
import { Panel } from "@/components/common/ui-bits";
import { withInlineCode } from "@/components/common/inline-code";
import type { Boss } from "@/content/bosses";
import { REWARD_XP } from "@/lib/core/game";
import type { ClaimState } from "@/lib/game";
import { cn } from "@/lib/utils";
import { ClaimButton } from "./claim-button";
import { PixelSprite } from "./pixel-sprite";

export function BossCard({ boss, hp, left, state, className }: { boss: Boss; hp: number; left: number; state: ClaimState; className?: string }) {
  const beaten = state !== "locked";
  return (
    <Panel title="Weekly boss" className={className} action={<ClaimButton kind="boss" state={state} xp={REWARD_XP.boss} className="h-7" />}>
      <div className="flex items-center gap-4">
        <PixelSprite seed={boss.id} className={cn("size-16 shrink-0 text-destructive", beaten ? "rotate-180 opacity-30" : "boss-idle")} />
        <div className="min-w-0 flex-1">
          <div className="font-medium">{boss.name}</div>
          <p className="text-xs text-muted-foreground">{boss.tagline}</p>
          <div className="mt-2.5 h-2.5 overflow-hidden rounded-sm bg-muted" role="progressbar" aria-label="Boss health" aria-valuenow={left} aria-valuemin={0} aria-valuemax={hp}>
            <div className="h-full bg-destructive transition-[width] duration-700" style={{ width: `${(100 * left) / hp}%` }} />
          </div>
          <p className="mt-1 text-[11px] text-muted-foreground tabular">{beaten ? "Defeated. A new one arrives on Monday." : `${left} of ${hp} HP. Every XP you earn this week is one hit.`}</p>
        </div>
      </div>
      <p className="mt-3.5 border-t pt-3 text-[13px] leading-relaxed">
        <span className="font-medium">In real life: </span>{withInlineCode(boss.howTo)}{" "}
        <Link href={`/learn/${boss.skillId}`} className="text-primary hover:underline">Open the lesson</Link>
      </p>
    </Panel>
  );
}
