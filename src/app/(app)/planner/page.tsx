import { and, eq } from "drizzle-orm";
import { ChevronLeft, ChevronRight } from "lucide-react";
import Link from "next/link";
import { PageHeader, Panel } from "@/components/common/ui-bits";
import { PlanFields } from "@/components/planner/plan-fields";
import { PlannerBoard } from "@/components/planner/planner-board";
import { buttonVariants } from "@/components/ui/button";
import { db, schema as s } from "@/db";
import { addDays, isValidISODate, mondayOf, weekDates } from "@/lib/core/dates";
import { getCurriculum, getMinutesByDate, getPrefs, getRecentPace, getRevisionSkills, getRoadmap, getTasksForRange, getToday, weekLessons } from "@/lib/data";
import { requireUserId } from "@/lib/session";
import { rescheduleOverdueTasks } from "@/lib/today";
import { cn } from "@/lib/utils";

export const metadata = { title: "Weekly Planner" };

export default async function PlannerPage({ searchParams }: PageProps<"/planner">) {
  const userId = await requireUserId();
  const sp = await searchParams;
  await rescheduleOverdueTasks(userId);
  const today = await getToday(userId);
  const monday = typeof sp.week === "string" && isValidISODate(sp.week) ? mondayOf(sp.week) : mondayOf(today);
  const sunday = addDays(monday, 6);
  const [cur, prefs, rm, tasks, revision, pace, minutes, [plan]] = await Promise.all([
    getCurriculum(),
    getPrefs(userId),
    getRoadmap(userId),
    getTasksForRange(userId, monday, sunday),
    getRevisionSkills(userId),
    getRecentPace(userId),
    getMinutesByDate(userId, monday),
    db.select().from(s.weeklyPlans).where(and(eq(s.weeklyPlans.userId, userId), eq(s.weeklyPlans.weekStart, monday))),
  ]);
  const budget = plan?.budgetMinutes ?? prefs.weeklyBudgetMinutes;
  const planned = tasks.reduce((n, t) => n + t.minutes, 0);
  const studied = [...minutes.entries()].filter(([d]) => d <= sunday).reduce((n, [, m]) => n + m, 0);
  const week = rm.current;
  const lessons = weekLessons(week, cur);
  const idx = week ? rm.roadmap.indexOf(week) : -1;
  const nextWeek = idx >= 0 ? rm.roadmap.slice(idx + 1).find((w) => !w.milestone && w.skillIds.length) : undefined;
  const focus = week?.focusTracks.map((t) => cur.trackById.get(t)?.name).join(" + ");

  const recommendations: string[] = [];
  if (nextWeek) recommendations.push(`Next roadmap week (${nextWeek.week}): ${weekLessons(nextWeek, cur).map((l) => l.title).join(", ")}.`);
  if (revision[0]) recommendations.push(`Revisit ${revision.slice(0, 2).map((r) => r.name).join(" and ")} (${revision[0].reason.toLowerCase()})`);
  if (pace > 0 && pace < 2) recommendations.push(`Your recent pace is ${pace.toFixed(1)} lessons/week. Consider a 60-minute session on two weekdays, or lower the budget so the plan stays honest.`);
  if (planned > budget * 1.1) recommendations.push(`This week is planned at ${Math.round(planned / 60)}h, over the ${Math.round(budget / 60)}h budget. Move or skip lower-value tasks.`);
  if (week?.milestone || (nextWeek && nextWeek.week - (week?.week ?? 0) > 1)) recommendations.push("A milestone week is coming: block time for the quarterly assessment and your project.");
  if (recommendations.length === 0) recommendations.push("Stay the course: drill every morning, finish lessons before starting new ones.");

  const days = weekDates(monday).map((date) => ({ date, tasks: tasks.filter((t) => t.date === date).map((t) => ({ id: t.id, title: t.title, kind: t.kind, minutes: t.minutes, status: t.status, lessonId: t.lessonId, rescheduledFrom: t.rescheduledFrom })) }));
  const label = `${new Date(`${monday}T12:00:00Z`).toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "UTC" })} to ${new Date(`${sunday}T12:00:00Z`).toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "UTC" })}`;

  return (
    <div>
      <PageHeader
        title="Weekly Planner"
        description={<>{label}{week && <> · Roadmap week {week.week}{focus ? ` · ${focus}` : ""}</>}</>}
        actions={
          <div className="flex items-center gap-1">
            <Link href={`/planner?week=${addDays(monday, -7)}`} className={buttonVariants({ variant: "ghost", size: "icon-sm" })} aria-label="Previous week"><ChevronLeft /></Link>
            <Link href="/planner" className={cn(buttonVariants({ variant: "outline", size: "sm" }))}>This week</Link>
            <Link href={`/planner?week=${addDays(monday, 7)}`} className={buttonVariants({ variant: "ghost", size: "icon-sm" })} aria-label="Next week"><ChevronRight /></Link>
          </div>
        }
      />
      <div className="grid gap-4 xl:grid-cols-[1fr_300px]">
        <PlannerBoard
          weekStart={monday}
          today={today}
          days={days}
          studyDays={prefs.studyDays}
          perDay={Math.round(budget / Math.max(1, prefs.studyDays.length))}
          stats={{ planned, budget, studied, done: tasks.filter((t) => t.status === "done").length, total: tasks.length }}
        />
        <div className="flex flex-col gap-4">
          <PlanFields
            weekStart={monday}
            initial={{
              budgetMinutes: budget,
              objectives: plan?.objectives ?? lessons.map((l) => `- ${l.objective}`).join("\n"),
              workGoal: plan?.workGoal ?? "",
              challenge: plan?.challenge ?? "",
              reflection: plan?.reflection ?? "",
            }}
            assessmentHref={week ? `/planner/assessment?week=${week.week}` : null}
          />
          <Panel title="Next-week recommendations">
            <ul className="flex list-disc flex-col gap-1.5 pl-4 text-[13px]">
              {recommendations.map((r, i) => <li key={i}>{r}</li>)}
            </ul>
          </Panel>
        </div>
      </div>
    </div>
  );
}
