"use client";

import { Check, Gift, Loader2, Lock } from "lucide-react";
import { useState, useTransition } from "react";
import { toast } from "sonner";
import { claimReward } from "@/app/actions/game";
import { Button } from "@/components/ui/button";
import type { ClaimState } from "@/lib/game";
import { Burst } from "./xp-result";

export function ClaimButton({ kind, state, xp, className }: { kind: "chest" | "boss"; state: ClaimState; xp: number; className?: string }) {
  const [pending, start] = useTransition();
  const [justClaimed, setJustClaimed] = useState(false);
  const claim = () =>
    start(async () => {
      try {
        await claimReward(kind);
        setJustClaimed(true);
      } catch {
        toast.error("Could not claim that. Reload and try again.");
      }
    });
  return (
    <span className="relative inline-flex">
      {justClaimed && <Burst />}
      <Button size="sm" variant={state === "ready" ? "default" : "outline"} disabled={state !== "ready" || pending} onClick={claim} className={className}>
        {pending ? <Loader2 className="animate-spin" /> : state === "claimed" ? <Check /> : state === "ready" ? <Gift /> : <Lock />}
        {state === "claimed" ? "Claimed" : state === "ready" ? `Claim ${xp} XP` : `${xp} XP`}
      </Button>
    </span>
  );
}
