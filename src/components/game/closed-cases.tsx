import Link from "next/link";
import { Panel } from "@/components/common/ui-bits";
import { incidentById, incidents } from "@/content/incidents";
import { Stars } from "./stars";

/** Cases already closed, newest first. Repeats show their best result once. */
export function ClosedCases({ plays }: { plays: { refId: string | null; score: number; date: string }[] }) {
  const best = new Map<string, number>();
  for (const p of [...plays].sort((a, b) => b.date.localeCompare(a.date))) if (p.refId) best.set(p.refId, Math.max(best.get(p.refId) ?? 0, p.score));
  if (best.size === 0) return null;
  return (
    <Panel title="Case files" action={<span className="text-xs text-muted-foreground tabular">{best.size} of {incidents.length}</span>} bodyClassName="p-0">
      <ul className="grid sm:grid-cols-2 lg:grid-cols-3">
        {[...best].map(([id, score]) => {
          const c = incidentById.get(id);
          return c && (
            <li key={id}>
              <Link href={`/incidents/${id}`} className="flex items-center gap-3 px-3.5 py-2.5 text-sm hover:bg-muted/40">
                <span className="min-w-0 flex-1"><span className="block truncate">{c.name}</span><span className="text-xs text-muted-foreground tabular">{c.year}</span></span>
                <Stars n={score} />
              </Link>
            </li>
          );
        })}
      </ul>
    </Panel>
  );
}
