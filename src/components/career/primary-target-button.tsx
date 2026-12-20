"use client";

import { useTransition } from "react";
import { Button } from "@/components/ui/button";
import { setPrimaryCareer } from "@/app/actions/career";

export function PrimaryTargetButton({ careerPathId, pathName, isPrimary, hasPrimary }: { careerPathId: number; pathName: string; isPrimary: boolean; hasPrimary: boolean }) {
  const [pending, start] = useTransition();
  return (
    <div className="flex items-center gap-2">
      {isPrimary ? (
        <span className="text-xs font-medium text-muted-foreground">Primary target</span>
      ) : (
        <Button size="sm" disabled={pending} aria-label={`Set ${pathName} as primary target`} onClick={() => start(() => void setPrimaryCareer({ careerPathId }))}>
          {pending ? "Saving..." : "Set as primary target"}
        </Button>
      )}
      {hasPrimary && (
        <Button size="sm" variant="outline" disabled={pending} onClick={() => start(() => void setPrimaryCareer({ careerPathId: null }))}>
          Clear
        </Button>
      )}
    </div>
  );
}
