import { and, desc, eq, inArray } from "drizzle-orm";
import { ArrowRight, CalendarCheck, Clock, Flag, Flame, GitBranch, Map as MapIcon, Target, Trophy, Zap } from "lucide-react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Heatmap } from "@/components/common/heatmap";
import { Markdown } from "@/components/common/markdown";
import { Bar, Empty, Panel, Stat, TrackDot } from "@/components/common/ui-bits";
import { NextChallenge } from "@/components/game/next-challenge";
import { QuestBoard } from "@/components/game/quest-board";
import { buttonVariants } from "@/components/ui/button";
import { db, schema as s } from "@/db";
import { nextChallenge } from "@/lib/core/daily-run";
import { addDays, mondayOf } from "@/lib/core/dates";
import { hashSeed } from "@/lib/core/drill";
import { DRILL_LEVEL_NAMES } from "@/content/types";
import { MASTERY_LEVELS } from "@/lib/core/mastery";
import { MILESTONE_WEEKS, projectedFinish } from "@/lib/core/roadmap";
import { getCareerMatrix, getPrimaryCareer } from "@/lib/career";
import {
  getCurriculum,
  getMinutesByDate,
  getPrefs,
  getRecentActivity,
  getRecentPace,
  getRoadmap,
  getSkillLevels,
  getStreak,
  getTasksForRange,
  getXpForDate,
  weekLessons,
} from "@/lib/data";
import { getDrillPath } from "@/lib/drill-path";
import { getChallengesDone, getQuestBoard } from "@/lib/game";
import { requireUserId } from "@/lib/session";
import { getTodayPlan } from "@/lib/today";
import { cn } from "@/lib/utils";

export const metadata = { title: "Dashboard" };

const fmtDate = (d: Date) => d.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });

export default async function Dashboard() {
  const userId = await requireUserId();
  // Opening the site starts the day's drill. The dashboard waits until it is done.
  const challengesDone = await getChallengesDone(userId);
  const next = nextChallenge(new Set(challengesDone));
  if (next?.id === "drill") redirect(next.href);

  const plan = await getTodayPlan(userId);
  const { today } = plan;
  const monday = mondayOf(today);
  const [cur, prefs, streak, rm, levels, pace, minutesByDate, xpToday, activity, weekTasks, career, weeklyPlan, projects, { current: drill }, board] = await Promise.all([
    getCurriculum(),
    getPrefs(userId),
    getStreak(userId),
    getRoadmap(userId),
    getSkillLevels(userId),
    getRecentPace(userId),
    getMinutesByDate(userId, addDays(today, -7 * 26)),
    getXpForDate(userId, today),
    getRecentActivity(userId, 6),
    getTasksForRange(userId, monday, addDays(monday, 6)),
    getPrefs(userId).then((p) => getPrimaryCareer(p.careerPathId)),
    db.select().from(s.weeklyPlans).where(and(eq(s.weeklyPlans.userId, userId), eq(s.weeklyPlans.weekStart, monday))).then((r) => r[0]),
    db.select().from(s.projects).where(and(eq(s.projects.userId, userId), eq(s.projects.status, "in_progress"))).orderBy(desc(s.projects.startedAt)).limit(3),
    getDrillPath(userId),
    getQuestBoard(userId),
  ]);

  const totalLessons = cur.lessons.length;
  const doneLessons = rm.done.size;
  const remaining = totalLessons - doneLessons;
  const weekMinutes = [...minutesByDate.entries()].filter(([d]) => d >= monday).reduce((n, [, m]) => n + m, 0);
  const finish = projectedFinish(remaining, pace, new Date());
  const planFinish = projectedFinish(remaining, 3, new Date());
  const started = [...levels.values()].filter((l) => l.level > 0);
  const avgMastery = started.length ? started.reduce((n, l) => n + l.level, 0) / started.length : 0;

  const currentSkills = (rm.current?.skillIds ?? []).map((id) => cur.skillById.get(id)!).filter(Boolean);
  const nextMilestone = [...MILESTONE_WEEKS].find((w) => w > (rm.current?.week ?? 0));
  const weeksToMilestone = nextMilestone && rm.current ? nextMilestone - rm.current.week : null;

  // Daily challenge: deterministic pick from finished lessons only, since these are advanced tasks.
  const challengePool = [...rm.done];
  const challengeSkill = challengePool.length ? challengePool[hashSeed(`${userId}:${today}`) % challengePool.length] : undefined;
  const [challenge] = challengeSkill
    ? await db.select({ id: s.lessons.id, title: s.lessons.title, advancedChallenge: s.lessons.advancedChallenge }).from(s.lessons).where(eq(s.lessons.id, challengeSkill))
    : [];

  const milestones = projects.length
    ? await db.select().from(s.projectMilestones).where(and(inArray(s.projectMilestones.projectId, projects.map((p) => p.id)), eq(s.projectMilestones.done, false))).orderBy(s.projectMilestones.sortOrder)
    : [];
  const readiness = career ? (await getCareerMatrix(userId, [career.id])).get(career.id) : null;
  const weekDone = weekTasks.filter((t) => t.status === "done").length;
  const goalPct = Math.min(100, Math.round((100 * xpToday) / prefs.dailyXpGoal));

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div>
          <h1 className="text-lg font-semibold tracking-tight">Good {greeting(prefs.timezone)}.</h1>
          <p className="text-sm text-muted-foreground">
            {rm.current ? (
              <>Week {rm.current.week} of 52 · Focus: {rm.current.focusTracks.map((t) => cur.trackById.get(t)?.name).join(" + ")}</>
            ) : (
              <>Roadmap complete. Keep reviewing and building.</>
            )}
          </p>
        </div>
        <Link href="/today" className={cn(buttonVariants({ size: "lg", variant: next ? "outline" : "default" }), "px-4")}>
          Start learning session <ArrowRight />
        </Link>
      </div>

      {next && <NextChallenge done={challengesDone} />}

      {/* Focus row */}
      <div className="grid gap-4 lg:grid-cols-3">
        <Panel title="Morning drill" className="lg:col-span-2" action={<Zap className="size-3.5 text-primary" />}>
          {drill?.level && (
            <div className="mb-4">
              <div className="text-xs text-muted-foreground">Level {drill.level} of 3: {DRILL_LEVEL_NAMES[drill.level - 1]}</div>
              <div className="mt-0.5 text-xl font-semibold tracking-tight">{drill.name}</div>
            </div>
          )}
          <div className="flex items-center gap-3">
            <div className="relative grid size-16 shrink-0 place-items-center">
              <svg viewBox="0 0 36 36" className="absolute inset-0 -rotate-90">
                <circle cx="18" cy="18" r="15.5" fill="none" className="stroke-muted" strokeWidth="3" />
                <circle cx="18" cy="18" r="15.5" fill="none" className="stroke-primary transition-all" strokeWidth="3" strokeLinecap="round" strokeDasharray={`${goalPct * 0.974} 100`} />
              </svg>
              <span className="text-sm font-semibold tabular">{goalPct}%</span>
            </div>
            <div className="text-sm">
              <div className="flex items-center gap-1.5"><Flame className="size-4 text-primary" /><span className="font-semibold tabular">{streak.current}</span> day streak</div>
              <div className="text-xs text-muted-foreground tabular">{xpToday}/{prefs.dailyXpGoal} XP today</div>
              {!streak.activeToday && streak.current > 0 && <div className="text-xs text-primary">Practice today to keep it.</div>}
            </div>
          </div>
          <Link href="/drill/session" className={cn(buttonVariants({ variant: plan.drillDone ? "outline" : "default" }), "mt-3 w-full")}>
            {plan.drillDone ? "Keep going" : "Start today's lesson"}
          </Link>
        </Panel>

        <Panel title="Today's focus" action={<Link href="/today" className="text-xs text-muted-foreground hover:text-foreground">{plan.sessionMinutes} min plan</Link>} bodyClassName="p-0">
          {plan.agenda.length === 0 ? (
            <div className="p-3.5 text-sm text-muted-foreground">Today&apos;s plan is done. Nice work.</div>
          ) : (
            <ol className="divide-y">
              {plan.agenda.map((a, i) => (
                <li key={i}>
                  <Link href={a.href} className="flex items-center gap-3 px-3.5 py-2.5 hover:bg-muted/40">
                    <span className="w-5 font-mono text-xs text-muted-foreground">{i + 1}</span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm">{a.title}</span>
                      <span className="block truncate text-xs text-muted-foreground">{a.reason}</span>
                    </span>
                    <span className="text-xs text-muted-foreground tabular">{a.minutes}m</span>
                  </Link>
                </li>
              ))}
            </ol>
          )}
        </Panel>
      </div>

      <QuestBoard quests={board.quests} chest={board.chest} />

      {/* Stats */}
      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
        <Stat label="Streak" icon={Flame} value={`${streak.current}d`} sub={`Best ${streak.longest}d`} href="/analytics" />
        <Stat label="This week" icon={Clock} value={`${(weekMinutes / 60).toFixed(1)}h`} sub={`of ${(prefs.weeklyBudgetMinutes / 60).toFixed(1)}h budget`} href="/planner" />
        <Stat label="Roadmap" icon={MapIcon} value={`${Math.round((100 * doneLessons) / Math.max(1, totalLessons))}%`} sub={`${doneLessons}/${totalLessons} lessons`} href="/roadmap" />
        <Stat label="Avg mastery" icon={GitBranch} value={avgMastery.toFixed(1)} sub={`${started.length} skills started`} href="/skills" />
        <Stat label="Due cards" icon={Target} value={plan.dueFlashcards} sub="flashcards today" href="/flashcards" />
        <Stat
          label="Est. finish"
          icon={Flag}
          value={finish ? finish.toLocaleDateString("en-US", { month: "short", year: "numeric" }) : planFinish ? planFinish.toLocaleDateString("en-US", { month: "short", year: "numeric" }) : "n/a"}
          sub={finish ? `at ${pace.toFixed(1)} lessons/wk` : "at plan pace (3/wk)"}
          href="/roadmap"
        />
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <Panel title="Skills in development" action={<Link href="/skills" className="text-xs text-muted-foreground hover:text-foreground">Skill tree</Link>}>
          {currentSkills.length === 0 ? (
            <p className="text-sm text-muted-foreground">No active skills.</p>
          ) : (
            <ul className="flex flex-col gap-3">
              {currentSkills.map((k) => {
                const lv = levels.get(k.id)?.level ?? 0;
                return (
                  <li key={k.id}>
                    <Link href={`/learn/${k.id}`} className="group block">
                      <div className="flex items-center justify-between gap-2 text-sm">
                        <span className="flex min-w-0 items-center gap-1.5"><TrackDot color={cur.trackById.get(k.trackId)!.color} /><span className="truncate group-hover:underline">{k.name}</span></span>
                        <span className="shrink-0 text-xs text-muted-foreground">{MASTERY_LEVELS[lv].name}</span>
                      </div>
                      <Bar value={lv} max={5} className="mt-1.5" />
                    </Link>
                  </li>
                );
              })}
            </ul>
          )}
        </Panel>

        <Panel title="Daily engineering challenge" action={challenge ? <Link href={`/learn/${challenge.id}`} className="text-xs text-muted-foreground hover:text-foreground">Lesson</Link> : null}>
          {challenge ? (
            <>
              <div className="mb-1.5 text-xs font-medium text-muted-foreground">{challenge.title}</div>
              <Markdown className="line-clamp-[10] text-[13px]">{challenge.advancedChallenge}</Markdown>
            </>
          ) : (
            <p className="text-sm text-muted-foreground">Finish a lesson and its challenge shows up here.</p>
          )}
        </Panel>

        <Panel title="Weekly goals" action={<Link href="/planner" className="text-xs text-muted-foreground hover:text-foreground">Planner</Link>}>
          {weekTasks.length === 0 ? (
            <Empty icon={CalendarCheck} title="No plan for this week" action={<Link href="/planner" className={buttonVariants({ size: "sm" })}>Plan my week</Link>} />
          ) : (
            <>
              <div className="mb-1.5 flex items-center justify-between text-xs text-muted-foreground"><span>{weekDone}/{weekTasks.length} tasks</span><span className="tabular">{Math.round((100 * weekDone) / weekTasks.length)}%</span></div>
              <Bar value={weekDone} max={weekTasks.length} />
              {weeklyPlan?.objectives && <p className="mt-3 whitespace-pre-line text-sm">{weeklyPlan.objectives}</p>}
              {weeklyPlan?.workGoal && <p className="mt-2 text-xs text-muted-foreground">Work goal: {weeklyPlan.workGoal}</p>}
            </>
          )}
        </Panel>
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <Panel title="Learning consistency" className="lg:col-span-2">
          <Heatmap today={today} values={minutesByDate} />
        </Panel>
        <Panel title="Upcoming milestones">
          <ul className="flex flex-col gap-2.5 text-sm">
            {nextMilestone && (
              <li className="flex items-start gap-2">
                <Trophy className="mt-0.5 size-3.5 shrink-0 text-primary" />
                <span>
                  Quarter {Math.ceil(nextMilestone / 13)} milestone review (week {nextMilestone})
                  {weeksToMilestone !== null && <span className="block text-xs text-muted-foreground">{weeksToMilestone} roadmap week{weeksToMilestone === 1 ? "" : "s"} away</span>}
                </span>
              </li>
            )}
            {milestones.slice(0, 3).map((m) => (
              <li key={m.id} className="flex items-start gap-2">
                <Flag className="mt-0.5 size-3.5 shrink-0 text-muted-foreground" />
                <span>{m.title}<span className="block text-xs text-muted-foreground">{projects.find((p) => p.id === m.projectId)?.title}</span></span>
              </li>
            ))}
            {remaining > 0 && planFinish && (
              <li className="flex items-start gap-2 text-muted-foreground">
                <MapIcon className="mt-0.5 size-3.5 shrink-0" />
                <span className="text-xs">Roadmap at plan pace: {fmtDate(planFinish)}{finish && <> · at your pace: {fmtDate(finish)}</>}</span>
              </li>
            )}
            {projects.length === 0 && <li className="text-xs text-muted-foreground">Start a project to track its milestones here.</li>}
          </ul>
        </Panel>
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <Panel title="Recent accomplishments">
          {activity.length === 0 ? (
            <p className="text-sm text-muted-foreground">Your completed lessons, drills and milestones will show up here.</p>
          ) : (
            <ul className="flex flex-col gap-2">
              {activity.map((a) => (
                <li key={a.id} className="flex items-center justify-between gap-2 text-sm">
                  <span className="truncate">{a.label ?? a.type}</span>
                  <span className="shrink-0 text-xs text-muted-foreground tabular">{a.xp > 0 ? `+${a.xp} XP` : ""}</span>
                </li>
              ))}
            </ul>
          )}
        </Panel>
        <Panel title="Topics requiring revision">
          {plan.revision.length === 0 ? (
            <p className="text-sm text-muted-foreground">Nothing flagged. Weak quiz scores, low drill accuracy and due reviews appear here.</p>
          ) : (
            <ul className="flex flex-col gap-2">
              {plan.revision.slice(0, 5).map((r) => (
                <li key={r.skillId} className="text-sm">
                  <Link href={`/learn/${r.skillId}#quiz`} className="hover:underline">{r.name}</Link>
                  <span className="block text-xs text-muted-foreground">{r.reason}</span>
                </li>
              ))}
            </ul>
          )}
        </Panel>
        <Panel title="Career readiness" action={<Link href="/career" className="text-xs text-muted-foreground hover:text-foreground">Matrices</Link>}>
          {career && readiness ? (
            <>
              <div className="flex items-baseline justify-between">
                <span className="text-sm">{career.name}</span>
                <span className="text-xl font-semibold tabular">{readiness.readiness}</span>
              </div>
              <Bar value={readiness.readiness} className="mt-2" />
              <p className="mt-2 text-xs text-muted-foreground">
                {readiness.competencies.filter((c) => c.met).length}/{readiness.competencies.length} competencies at the expected level. Self-assessment indicator from your mastery evidence, not a probability of being hired.
              </p>
            </>
          ) : (
            <Empty icon={Target} title="No career target set" action={<Link href="/career" className={buttonVariants({ size: "sm", variant: "outline" })}>Choose a target</Link>}>
              Pick a primary target to tune your curriculum and see your readiness indicator.
            </Empty>
          )}
        </Panel>
      </div>
      <p className="text-xs text-muted-foreground">
        Planned for {weekLessons(rm.current, cur).length} lessons this roadmap week. Est. dates assume your recent pace and are recalculated daily.
      </p>
    </div>
  );
}

function greeting(timeZone: string) {
  const h = Number(new Intl.DateTimeFormat("en-US", { timeZone, hour: "numeric", hourCycle: "h23" }).format(new Date()));
  return h < 12 ? "morning" : h < 18 ? "afternoon" : "evening";
}
