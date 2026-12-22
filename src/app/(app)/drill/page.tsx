import { Check, Flame, Lock, RotateCcw, Star, Target, Zap } from "lucide-react";
import Link from "next/link";
import { Bar, PageHeader } from "@/components/common/ui-bits";
import { buttonVariants } from "@/components/ui/button";
import { DRILL_LEVEL_NAMES } from "@/content/types";
import { getCurriculum, getDrillDoneToday, getPrefs, getStreak, getToday, getXpForDate } from "@/lib/data";
import { getDrillPath } from "@/lib/drill-path";
import { requireUserId } from "@/lib/session";
import { cn } from "@/lib/utils";

export const metadata = { title: "Morning Drill" };

export default async function DrillPage() {
  const userId = await requireUserId();
  const [{ nodes, current, crowns }, cur, prefs, streak, today, drillDone] = await Promise.all([
    getDrillPath(userId),
    getCurriculum(),
    getPrefs(userId),
    getStreak(userId),
    getToday(userId),
    getDrillDoneToday(userId),
  ]);
  const xp = await getXpForDate(userId, today);
  const currentWeek = current?.week ?? 1;
  const byWeek = new Map<number, typeof nodes>();
  for (const n of nodes) byWeek.set(n.week, [...(byWeek.get(n.week) ?? []), n]);
  const weeks = [...byWeek.entries()].sort((a, b) => a[0] - b[0]);
  const visible = weeks.filter(([w]) => w <= currentWeek + 2);
  const later = weeks.filter(([w]) => w > currentWeek + 2);
  const doneUnits = nodes.filter((n) => n.passes >= crowns).length;

  return (
    <div className="mx-auto max-w-2xl">
      <PageHeader title="Morning Drill" description="One path, in order. Each morning: a short warm-up of things you have seen, then one level of the next unit, taught from zero one idea at a time. Get 3 of 4 right to move on." />

      <div className="mb-6 grid grid-cols-3 gap-2">
        <div className="rounded-lg border bg-card p-3">
          <div className="flex items-center gap-1.5 text-xs text-muted-foreground"><Flame className="size-3.5 text-primary" /> Streak</div>
          <div className="mt-1 text-xl font-semibold tabular">{streak.current}<span className="text-sm font-normal text-muted-foreground"> days</span></div>
          <div className="text-[11px] text-muted-foreground">Best {streak.longest}</div>
        </div>
        <div className="rounded-lg border bg-card p-3">
          <div className="flex items-center gap-1.5 text-xs text-muted-foreground"><Target className="size-3.5" /> Today</div>
          <div className="mt-1 text-xl font-semibold tabular">{xp}<span className="text-sm font-normal text-muted-foreground">/{prefs.dailyXpGoal} XP</span></div>
          <Bar value={xp} max={prefs.dailyXpGoal} className="mt-1.5" />
        </div>
        <div className="rounded-lg border bg-card p-3">
          <div className="flex items-center gap-1.5 text-xs text-muted-foreground"><Star className="size-3.5" /> Units done</div>
          <div className="mt-1 text-xl font-semibold tabular">{doneUnits}<span className="text-sm font-normal text-muted-foreground">/{nodes.length}</span></div>
        </div>
      </div>

      <div className="mb-8 flex flex-wrap gap-2">
        {current?.level ? (
          <Link href="/drill/session" className={cn(buttonVariants({ size: "lg" }), "h-auto min-h-10 px-4 py-2 text-left")}>
            <Zap />
            <span className="flex flex-col">
              <span>{drillDone ? "Keep going" : "Start today's drill"}</span>
              <span className="text-[11px] font-normal opacity-80">{current.name} · Level {current.level}: {DRILL_LEVEL_NAMES[current.level - 1]}</span>
            </span>
          </Link>
        ) : (
          <p className="text-sm text-muted-foreground">You have finished the whole path. Review keeps it fresh.</p>
        )}
        <Link href="/drill/session?mode=review" className={buttonVariants({ variant: "outline", size: "lg" })}>
          <RotateCcw /> Review only
        </Link>
      </div>

      <div className="flex flex-col gap-8">
        {visible.map(([week, list]) => {
          const tracksInWeek = [...new Set(list.map((n) => n.trackId))].map((t) => cur.trackById.get(t)?.name).join(" + ");
          return (
            <section key={week}>
              <div className="mb-3 flex items-baseline gap-2">
                <h2 className="text-sm font-semibold">Unit {week}</h2>
                <span className="text-xs text-muted-foreground">{tracksInWeek}</span>
              </div>
              <ol className="relative flex flex-col gap-3 pl-1">
                {list.map((n, i) => {
                  const isCurrent = current?.skillId === n.skillId;
                  const complete = n.passes >= crowns;
                  const offset = [0, 28, 48, 28][i % 4];
                  const color = cur.trackById.get(n.trackId)?.color;
                  const inner = (
                    <div className="flex items-center gap-3" style={{ marginLeft: offset }}>
                      <span
                        className={cn(
                          "relative grid size-12 shrink-0 place-items-center rounded-full border-2 transition-transform",
                          n.unlocked ? "bg-card hover:scale-105" : "bg-muted opacity-60",
                          isCurrent && "ring-4 ring-primary/25",
                        )}
                        style={{ borderColor: n.unlocked ? color : undefined }}
                      >
                        {!n.unlocked ? <Lock className="size-4 text-muted-foreground" /> : complete ? <Check className="size-5" style={{ color }} /> : <Zap className="size-5" style={{ color }} />}
                      </span>
                      <div className="min-w-0">
                        <div className={cn("truncate text-sm", isCurrent && "font-medium")}>{n.name}</div>
                        <div className="flex items-center gap-0.5" aria-label={`${Math.min(n.passes, crowns)} of ${crowns} levels passed`}>
                          {Array.from({ length: crowns }, (_, k) => (
                            <Star key={k} className={cn("size-3", k < n.passes ? "fill-primary text-primary" : "text-muted-foreground/40")} />
                          ))}
                          {isCurrent && n.level && <span className="ml-2 text-[11px] text-primary">Up next: {DRILL_LEVEL_NAMES[n.level - 1]}</span>}
                        </div>
                      </div>
                    </div>
                  );
                  return (
                    <li key={n.skillId}>
                      {n.unlocked ? <Link href={`/drill/session?skill=${n.skillId}`} className="block w-fit">{inner}</Link> : <div className="w-fit cursor-not-allowed">{inner}</div>}
                    </li>
                  );
                })}
              </ol>
            </section>
          );
        })}
        {later.length > 0 && (
          <section className="rounded-lg border border-dashed p-4 text-sm text-muted-foreground">
            {later.length} more units ahead, through week {later.at(-1)![0]}. They open one at a time as you finish each unit.
          </section>
        )}
      </div>
    </div>
  );
}
