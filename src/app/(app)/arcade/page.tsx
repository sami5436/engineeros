import { Award, Flame, Gauge, Shield, Siren } from "lucide-react";
import Link from "next/link";
import { Bar, PageHeader, Panel } from "@/components/common/ui-bits";
import { BossCard } from "@/components/game/boss-card";
import { ClosedCases } from "@/components/game/closed-cases";
import { QuestBoard } from "@/components/game/quest-board";
import { Stars } from "@/components/game/stars";
import { buttonVariants } from "@/components/ui/button";
import { BADGES, BALLPARK_MAX } from "@/lib/core/game";
import { MAX_SHIELDS, SHIELD_EVERY } from "@/lib/core/streak";
import { getStreak } from "@/lib/data";
import { getDailyBallpark, getDailyIncident, getGameStats, getQuestBoard, getRank, getWeeklyBoss } from "@/lib/game";
import { requireUserId } from "@/lib/session";
import { cn } from "@/lib/utils";

export const metadata = { title: "Arcade" };

export default async function ArcadePage() {
  const userId = await requireUserId();
  const [rank, streak, board, boss, daily, ballpark, stats] = await Promise.all([
    getRank(userId), getStreak(userId), getQuestBoard(userId), getWeeklyBoss(userId), getDailyIncident(userId), getDailyBallpark(userId), getGameStats(userId),
  ]);
  const earned = BADGES.filter((b) => stats[b.stat] >= b.target).length;

  return (
    <div className="flex flex-col gap-4">
      <PageHeader title="Arcade" description="Everything you do in EngineerOS earns XP. XP raises your level, finishes quests and wears down the weekly boss." />

      <section className="grid gap-5 rounded-lg border bg-card p-4 sm:grid-cols-[1fr_auto] sm:items-center sm:p-5">
        <div className="flex items-center gap-4">
          <span className="grid size-16 shrink-0 place-items-center rounded-lg bg-primary text-2xl font-bold text-primary-foreground tabular" aria-label={`Level ${rank.level}`}>{rank.level}</span>
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-baseline justify-between gap-x-3">
              <span className="text-xl font-semibold tracking-tight">{rank.title}</span>
              <span className="text-xs text-muted-foreground tabular">{rank.totalXp.toLocaleString("en-US")} XP in total</span>
            </div>
            <Bar value={rank.into} max={rank.span} className="mt-2 h-2.5" />
            <p className="mt-1.5 text-xs text-muted-foreground tabular">
              {rank.span - rank.into} XP to level {rank.level + 1}{rank.nextTitle && `. ${rank.nextTitle.title} at level ${rank.nextTitle.level}`}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-6 border-t pt-4 sm:border-l sm:border-t-0 sm:pl-6 sm:pt-0">
          <div>
            <div className="flex items-center gap-1.5 text-xl font-semibold tabular"><Flame className="size-5 text-primary" />{streak.current}</div>
            <div className="text-xs text-muted-foreground">day streak</div>
          </div>
          <div title={`${SHIELD_EVERY} active days in a row earn a shield`}>
            <div className="flex h-7 items-center gap-1" role="img" aria-label={`${streak.shields} of ${MAX_SHIELDS} shields`}>
              {Array.from({ length: MAX_SHIELDS }, (_, i) => <Shield key={i} className={cn("size-5", i < streak.shields ? "fill-chart-1/30 text-chart-1" : "text-muted-foreground/40")} />)}
            </div>
            <div className="max-w-36 text-xs text-muted-foreground">{streak.shields > 0 ? "Each covers one missed day" : `Earn one every ${SHIELD_EVERY} days`}</div>
          </div>
        </div>
      </section>

      <QuestBoard quests={board.quests} chest={board.chest} />

      <div className="grid gap-4 lg:grid-cols-[1fr_24rem]">
        <div className="grid gap-4 sm:grid-cols-2">
          <GameCard
            href="/incidents"
            icon={<Siren className="size-5 text-destructive" />}
            name="Incident Room"
            line={daily.played ? "Case closed. Read the full story again." : `Case ${daily.number}: ${daily.incident.codename}`}
            result={daily.played && <Stars n={daily.played.score} />}
            cta={daily.played ? "Reread the case" : "Take the page"}
          />
          <GameCard
            href="/ballpark"
            icon={<Gauge className="size-5 text-chart-6" />}
            name="Ballpark"
            line={ballpark.played ? "Five numbers down. See the answers." : "Estimate five numbers engineers should know."}
            result={ballpark.played && <span className="text-sm font-semibold tabular">{ballpark.played.score}/{BALLPARK_MAX}</span>}
            cta={ballpark.played ? "See the answers" : "Make your guesses"}
          />
        </div>
        <BossCard boss={boss.boss} hp={boss.hp} left={boss.left} state={boss.state} />
      </div>

      <Panel title="Badges" action={<span className="text-xs text-muted-foreground tabular">{earned} of {BADGES.length}</span>}>
        <ul className="grid gap-x-6 gap-y-4 sm:grid-cols-2 lg:grid-cols-3">
          {BADGES.map((b) => {
            const value = Math.min(b.target, stats[b.stat]);
            const has = value >= b.target;
            return (
              <li key={b.id} className="flex items-center gap-3">
                <span className={cn("grid size-10 shrink-0 place-items-center rounded-lg border", has ? "border-primary bg-primary/15 text-primary" : "text-muted-foreground/50")}><Award className="size-5" /></span>
                <div className="min-w-0 flex-1">
                  <div className={cn("text-sm font-medium", !has && "text-muted-foreground")}>{b.name}</div>
                  <div className="text-xs text-muted-foreground">{b.how}</div>
                  {!has && b.target > 1 && <div className="mt-1 flex items-center gap-2"><Bar value={value} max={b.target} className="h-1" /><span className="text-[11px] text-muted-foreground tabular">{value}/{b.target}</span></div>}
                </div>
              </li>
            );
          })}
        </ul>
      </Panel>

      <ClosedCases plays={daily.closed} />
    </div>
  );
}

function GameCard({ href, icon, name, line, result, cta }: { href: string; icon: React.ReactNode; name: string; line: string; result: React.ReactNode; cta: string }) {
  return (
    <section className="flex flex-col rounded-lg border bg-card p-4">
      <div className="flex items-center justify-between">{icon}{result}</div>
      <h2 className="mt-3 font-semibold">{name}</h2>
      <p className="mt-1 mb-4 text-sm text-muted-foreground">{line}</p>
      <Link href={href} className={cn(buttonVariants({ variant: result ? "outline" : "default" }), "mt-auto w-full")}>{cta}</Link>
    </section>
  );
}
