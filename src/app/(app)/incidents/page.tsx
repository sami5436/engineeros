import Link from "next/link";
import { PageHeader } from "@/components/common/ui-bits";
import { CaseDebrief } from "@/components/game/case-debrief";
import { ClosedCases } from "@/components/game/closed-cases";
import { IncidentRunner } from "@/components/game/incident-runner";
import { NextChallenge } from "@/components/game/next-challenge";
import { Stars } from "@/components/game/stars";
import { buttonVariants } from "@/components/ui/button";
import { hashSeed, seededRandom, shuffle } from "@/lib/core/drill";
import { getChallengesDone, getDailyIncident } from "@/lib/game";
import { requireUserId } from "@/lib/session";

export const metadata = { title: "Incident Room" };

export default async function IncidentsPage() {
  const userId = await requireUserId();
  const { incident: c, number, played, closed, today } = await getDailyIncident(userId);
  const challengesDone = await getChallengesDone(userId);
  // The runner keeps its own result screen, so it must stay mounted when saving refreshes this page.
  const mix = (options: string[], salt: string) => shuffle(options, seededRandom(hashSeed(`${c.id}:${salt}`)));
  const shuffled = { ...c, cause: { ...c.cause, options: mix(c.cause.options, "cause") }, fix: { ...c.fix, options: mix(c.fix.options, "fix") } };
  return (
    <div className="flex flex-col gap-6">
      <div>
        <PageHeader
          title="Incident Room"
          description="One real engineering failure a day. Spend minutes on clues, name the cause, pick the fix. Then find out who it happened to."
          actions={played && <span className="flex items-center gap-2 text-sm text-muted-foreground"><Stars n={played.score} /> Closed today</span>}
        />
        <IncidentRunner key={today} incident={shuffled} number={number} challengesDone={challengesDone} closedToday={played ? <PlayedToday next={<NextChallenge done={challengesDone} className="mx-auto max-w-md" />}><CaseDebrief incident={c} /></PlayedToday> : null} />
      </div>
      <ClosedCases plays={closed.filter((p) => p.key !== today)} />
    </div>
  );
}

function PlayedToday({ next, children }: { next: React.ReactNode; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-4">
      {children}
      {next}
      <div className="flex items-center justify-center gap-3 text-sm text-muted-foreground">
        The next case opens at midnight.
        <Link href="/arcade" className={buttonVariants({ variant: "outline", size: "sm" })}>Back to Arcade</Link>
      </div>
    </div>
  );
}
