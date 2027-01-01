import { Check } from "lucide-react";
import Link from "next/link";
import { PageHeader, TrackDot } from "@/components/common/ui-bits";
import { industry } from "@/content/industry";
import { getCurriculum } from "@/lib/data";
import { getGameResults } from "@/lib/game";
import { requireUserId } from "@/lib/session";

export const metadata = { title: "Industry" };

export default async function IndustryPage() {
  const userId = await requireUserId();
  const [cur, results] = await Promise.all([getCurriculum(), getGameResults(userId)]);
  const cleared = new Set(results.filter((r) => r.game === "brief").map((r) => r.key));
  return (
    <div>
      <PageHeader title="Industry" description={`What the work is really like in ${industry.length} fields: the stack, the rules, the words people use and what interviews test. ${cleared.size} of ${industry.length} cleared.`} />
      <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {industry.map((b) => (
          <li key={b.id}>
            <Link href={`/industry/${b.id}`} className="flex h-full flex-col rounded-lg border bg-card p-4 transition-colors hover:border-foreground/20">
              <span className="flex items-center gap-2 font-semibold">
                <TrackDot color={cur.trackById.get(b.trackId)!.color} />
                <span className="flex-1">{b.name}</span>
                {cleared.has(b.id) && <Check className="size-4 text-success" aria-label="Cleared" />}
              </span>
              <span className="mt-1.5 text-sm text-muted-foreground">{b.tagline}</span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
