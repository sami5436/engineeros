import { ArrowRight, BookOpen, CalendarClock, Coffee, FlaskConical, GraduationCap, Layers, RotateCcw, Zap } from "lucide-react";
import Link from "next/link";
import { Empty, PageHeader, Panel } from "@/components/common/ui-bits";
import { buttonVariants } from "@/components/ui/button";
import { SESSION_LENGTHS } from "@/lib/core/planner";
import { getCurriculum, getPrefs, getStreak, getXpForDate } from "@/lib/data";
import { requireUserId } from "@/lib/session";
import { getTodayPlan, parseSessionLength } from "@/lib/today";
import { cn } from "@/lib/utils";

export const metadata = { title: "Today" };

const ICONS = { drill: Zap, flashcards: Layers, lesson: BookOpen, exercise: FlaskConical, review: RotateCcw, assessment: GraduationCap, project: CalendarClock, custom: CalendarClock } as const;

export default async function TodayPage({ searchParams }: PageProps<"/today">) {
  const userId = await requireUserId();
  const sp = await searchParams;
  const prefs = await getPrefs(userId);
  const len = parseSessionLength(sp.len, prefs.defaultSessionMinutes);
  const busy = sp.busy === "1";
  const plan = await getTodayPlan(userId, { sessionMinutes: len, busy });
  const [cur, streak, xp] = await Promise.all([getCurriculum(), getStreak(userId), getXpForDate(userId, plan.today)]);
  const total = plan.agenda.reduce((n, a) => n + a.minutes, 0);
  const first = plan.agenda[0];
  const dateLabel = new Date(`${plan.today}T12:00:00Z`).toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric", timeZone: "UTC" });
  const focus = plan.currentWeek?.focusTracks.map((t) => cur.trackById.get(t)?.name).filter(Boolean).join(" + ");

  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader
        title="Today"
        description={
          <>
            {dateLabel}
            {plan.currentWeek && <> · Roadmap week {plan.currentWeek.week}{focus ? ` · ${focus}` : ""}</>}
          </>
        }
      />

      <div className="mb-4 flex flex-wrap items-center gap-2">
        <div className="flex rounded-md border p-0.5" role="group" aria-label="Session length">
          {SESSION_LENGTHS.map((m) => (
            <Link
              key={m}
              href={`/today?len=${m}`}
              className={cn("rounded px-2.5 py-1 text-xs tabular text-muted-foreground hover:text-foreground", !busy && m === len && "bg-muted font-medium text-foreground")}
            >
              {m} min
            </Link>
          ))}
        </div>
        <Link href={busy ? `/today?len=${len}` : `/today?len=${len}&busy=1`} className={cn(buttonVariants({ variant: busy ? "secondary" : "ghost", size: "sm" }))}>
          <Coffee /> Busy day
        </Link>
        <span className="ml-auto text-xs text-muted-foreground tabular">
          {xp}/{prefs.dailyXpGoal} XP · {streak.current}-day streak
        </span>
      </div>

      <Panel
        title={busy ? "Busy-day plan" : `Your ${len}-minute session`}
        action={<span className="text-xs text-muted-foreground tabular">{total} min planned</span>}
        bodyClassName="p-0"
      >
        {plan.agenda.length === 0 ? (
          <div className="p-4">
            <Empty icon={GraduationCap} title="Nothing left for today">
              You finished today&apos;s plan. Try a longer session, review flashcards, or work on a project.
            </Empty>
          </div>
        ) : (
          <ol className="divide-y">
            {plan.agenda.map((item, i) => {
              const Icon = ICONS[item.kind] ?? BookOpen;
              return (
                <li key={i}>
                  <Link href={item.href} className="group flex items-start gap-3 px-3.5 py-3 hover:bg-muted/40">
                    <span className="mt-0.5 grid size-7 shrink-0 place-items-center rounded-md border bg-background">
                      <Icon className="size-3.5 text-primary" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-baseline gap-2">
                        <span className="truncate text-sm font-medium">{item.title}</span>
                        <span className="shrink-0 text-xs text-muted-foreground tabular">{item.minutes} min</span>
                      </div>
                      <p className="mt-0.5 text-xs text-muted-foreground">{item.reason}</p>
                    </div>
                    <ArrowRight className="mt-1.5 size-4 shrink-0 text-muted-foreground opacity-0 transition-opacity group-hover:opacity-100" />
                  </Link>
                </li>
              );
            })}
          </ol>
        )}
      </Panel>

      {first && (
        <div className="mt-4 flex items-center gap-3">
          <Link href={first.href} className={cn(buttonVariants({ size: "lg" }), "px-4")}>
            Start session <ArrowRight />
          </Link>
          <span className="text-xs text-muted-foreground">Starts with: {first.title}</span>
        </div>
      )}

      {plan.revision.length > 0 && (
        <Panel title="Topics to revise" className="mt-6">
          <ul className="flex flex-col gap-1.5">
            {plan.revision.slice(0, 5).map((r) => (
              <li key={r.skillId} className="flex items-center justify-between gap-2 text-sm">
                <Link href={`/learn/${r.skillId}#quiz`} className="hover:underline">{r.name}</Link>
                <span className="text-xs text-muted-foreground">{r.reason}</span>
              </li>
            ))}
          </ul>
        </Panel>
      )}
      <p className="mt-6 text-xs text-muted-foreground">
        Plans come from your roadmap, weekly planner, due reviews and weak topics. No AI service involved. <Link href="/settings" className="underline underline-offset-2 hover:text-foreground">Adjust time and weights</Link>
      </p>
    </div>
  );
}
