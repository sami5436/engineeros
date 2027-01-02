"use client";

import { useEffect, useState } from "react";
import { rankFor } from "@/lib/core/game";

/** The level bar after an activity: fills from where it was to where it is, and calls out a level up. */
export function XpResult({ before, gained }: { before: number; gained: number }) {
  const [shown, setShown] = useState(before);
  useEffect(() => {
    const t = setTimeout(() => setShown(before + gained), 250);
    return () => clearTimeout(t);
  }, [before, gained]);
  const from = rankFor(before);
  const to = rankFor(before + gained);
  const now = rankFor(shown);
  const leveled = to.level > from.level;
  return (
    <div className="relative w-full rounded-lg border bg-card p-3 text-left">
      {leveled && <Burst />}
      <div className="mb-1.5 flex items-center justify-between gap-2 text-xs">
        <span className={leveled ? "font-medium text-primary" : "text-muted-foreground"}>
          {leveled ? `Level up. You are level ${to.level}${to.title !== from.title ? `, ${to.title}` : ""}.` : `Level ${to.level}, ${to.title}`}
        </span>
        <span className="shrink-0 tabular">{gained > 0 && <span className="mr-2 font-medium text-primary">+{gained} XP</span>}{now.into}/{now.span}</span>
      </div>
      <div className="h-2 overflow-hidden rounded-full bg-muted">
        <div key={now.level} className="h-full rounded-full bg-primary transition-[width] duration-700" style={{ width: `${(100 * now.into) / now.span}%` }} />
      </div>
    </div>
  );
}

const PIECES = Array.from({ length: 18 }, (_, i) => ({ angle: (i * 360) / 18, far: 56 + (i % 3) * 22, color: `var(--chart-${(i % 7) + 1})` }));

/** A short ring of pixels. Hidden when the user prefers reduced motion. */
export function Burst() {
  return (
    <span aria-hidden className="pointer-events-none absolute left-1/2 top-1/2 motion-reduce:hidden">
      {PIECES.map((p) => (
        <span key={p.angle} className="burst-piece" style={{ background: p.color, "--angle": `${p.angle}deg`, "--far": `${p.far}px` } as React.CSSProperties} />
      ))}
    </span>
  );
}
