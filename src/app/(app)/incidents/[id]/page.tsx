import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { CaseDebrief } from "@/components/game/case-debrief";
import { incidentById } from "@/content/incidents";
import { getGameResults } from "@/lib/game";
import { requireUserId } from "@/lib/session";

export const metadata = { title: "Case file" };

export default async function CasePage({ params }: PageProps<"/incidents/[id]">) {
  const { id } = await params;
  const results = await getGameResults(await requireUserId());
  const incident = incidentById.get(id);
  // An open case has no file yet, so reading ahead cannot spoil it.
  if (!incident || !results.some((r) => r.game === "incident" && r.refId === id)) notFound();
  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-4">
      <Link href="/incidents" className="flex w-fit items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground"><ArrowLeft className="size-3.5" /> Incident Room</Link>
      <CaseDebrief incident={incident} />
    </div>
  );
}
