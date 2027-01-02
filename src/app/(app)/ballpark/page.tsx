import Link from "next/link";
import { PageHeader } from "@/components/common/ui-bits";
import { BallparkRunner } from "@/components/game/ballpark-runner";
import { withInlineCode } from "@/components/common/inline-code";
import { NextChallenge } from "@/components/game/next-challenge";
import { buttonVariants } from "@/components/ui/button";
import { BALLPARK_MAX, formatQuantity } from "@/lib/core/game";
import { getChallengesDone, getDailyBallpark } from "@/lib/game";
import { requireUserId } from "@/lib/session";

export const metadata = { title: "Ballpark" };

export default async function BallparkPage() {
  const userId = await requireUserId();
  const [{ items, played, best, today }, challengesDone] = await Promise.all([getDailyBallpark(userId), getChallengesDone(userId)]);
  return (
    <div>
      <PageHeader title="Ballpark" description="Five numbers a good engineer can estimate. The slider is logarithmic, so aim for the right order of magnitude first." />
      <BallparkRunner
        key={today}
        items={items}
        date={today}
        challengesDone={challengesDone}
        playedToday={played && (
          <div className="mx-auto flex max-w-xl flex-col gap-4">
            <p className="text-center text-sm text-muted-foreground">
              You scored <span className="font-semibold text-foreground tabular">{played.score}</span> of {BALLPARK_MAX} today. Your best is <span className="tabular">{best}</span>.
            </p>
            <ul className="divide-y rounded-lg border bg-card">
              {items.map((it) => (
                <li key={it.id} className="px-4 py-3">
                  <div className="flex items-baseline justify-between gap-4 text-sm"><span>{it.prompt}</span><span className="shrink-0 font-semibold tabular">{formatQuantity(it.answer)} {it.unit}</span></div>
                  <p className="mt-1 text-xs leading-relaxed text-muted-foreground">{withInlineCode(it.why)}</p>
                </li>
              ))}
            </ul>
            <NextChallenge done={challengesDone} />
            <Link href="/arcade" className={buttonVariants({ variant: "outline", className: "self-center" })}>Back to Arcade</Link>
          </div>
        )}
      />
    </div>
  );
}
