import { BarChart3 } from "lucide-react";
import Link from "next/link";
import { BarsChart, CategoryBars, Legend, LinesChart, type Series } from "@/components/analytics/charts";
import { getAnalytics, parseRange, RANGES } from "@/components/analytics/queries";
import { Heatmap } from "@/components/common/heatmap";
import { Bar, Empty, PageHeader, Panel, Stat, TrackDot } from "@/components/common/ui-bits";
import { requireUserId } from "@/lib/session";
import { cn } from "@/lib/utils";

export const metadata = { title: "Analytics" };

const RANGE_LABEL = { week: "Week", month: "Month", quarter: "Quarter", year: "Year" } as const;
const NO_DATA = "No data in this range yet.";

const MINUTES: Series[] = [{ key: "minutes", label: "Minutes", color: "var(--chart-1)" }];
const ACCURACY: Series[] = [
  { key: "lesson", label: "Lesson quizzes", color: "var(--chart-1)" },
  { key: "drill", label: "Drills", color: "var(--chart-2)" },
  { key: "weekly", label: "Weekly assessments", color: "var(--chart-3)" },
];
const SAVED: Series[] = [
  { key: "measured", label: "Measured (min)", color: "var(--chart-1)" },
  { key: "estimated", label: "Estimated (min)", color: "var(--chart-2)" },
];

export default async function AnalyticsPage({ searchParams }: PageProps<"/analytics">) {
  const userId = await requireUserId();
  const sp = await searchParams;
  const range = parseRange(sp.range);
  const a = await getAnalytics(userId, range);
  const hasMinutes = a.totalMinutes > 0;

  return (
    <>
      <PageHeader
        title="Analytics"
        description="Progress across study time, mastery, assessments, projects and work."
        actions={
          <nav aria-label="Date range" className="flex gap-1">
            {RANGES.map((r) => (
              <Link
                key={r}
                href={`/analytics?range=${r}`}
                aria-current={r === range ? "page" : undefined}
                className={cn("inline-flex h-7 items-center rounded-md border px-2.5 text-xs font-medium transition-colors", r === range ? "border-foreground/30 bg-muted" : "text-muted-foreground hover:bg-muted/60")}
              >
                {RANGE_LABEL[r]}
              </Link>
            ))}
          </nav>
        }
      />

      <div className="mb-4 grid grid-cols-2 gap-2 md:grid-cols-4">
        <Stat label={`Study time, ${RANGE_LABEL[range].toLowerCase()}`} value={`${a.totalMinutes} min`} />
        <Stat label="Current streak" value={`${a.streak.current} d`} />
        <Stat label="Longest streak" value={`${a.streak.longest} d`} />
        <Stat label="Flashcard reviews" value={a.totalReviews} sub="in range" />
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Panel title="Study minutes per day" className="lg:col-span-2">
          {hasMinutes ? (
            <>
              <BarsChart data={a.dailyMinutes} xKey="date" series={MINUTES} label="Study minutes per day" />
              {a.longRange && (
                <div className="mt-4 border-t pt-3">
                  <div className="mb-1 text-xs font-medium text-muted-foreground">Weekly totals</div>
                  <BarsChart data={a.weeklyMinutes} xKey="week" series={MINUTES} height={140} label="Study minutes per week" />
                </div>
              )}
            </>
          ) : (
            <Empty icon={BarChart3} title="No study time logged">{NO_DATA}</Empty>
          )}
        </Panel>

        <Panel title="Learning consistency" className="lg:col-span-2">
          <Heatmap today={a.today} values={new Map(a.heatValues)} weeks={52} />
          <p className="mt-2 text-xs text-muted-foreground tabular-nums">Current streak {a.streak.current} days. Longest streak {a.streak.longest} days.</p>
        </Panel>

        <Panel title="Time by learning track">
          {a.trackTime.length ? (
            <CategoryBars data={a.trackTime} valueLabel="Minutes" label="Study minutes by track" />
          ) : (
            <Empty title="No track time">{NO_DATA}</Empty>
          )}
        </Panel>

        <Panel title="Skill mastery distribution">
          {a.anyMastery ? (
            <>
              <CategoryBars data={a.dist} valueLabel="Skills" label="Skills at each mastery level" height={150} />
              <div className="mt-3 border-t pt-3">
                <div className="mb-1 text-xs font-medium text-muted-foreground">Average mastery per track (0-5)</div>
                <CategoryBars data={a.avgByTrack} valueLabel="Average level" label="Average mastery per track" height={130} max={5} />
              </div>
            </>
          ) : (
            <Empty title="No mastery yet">Complete a lesson to start earning mastery levels.</Empty>
          )}
        </Panel>

        <Panel title="Curriculum completion">
          {a.hasCompletion ? (
            <LinesChart data={a.completion} xKey="date" series={[{ key: "lessons", label: "Lessons completed", color: "var(--chart-1)" }]} height={150} label="Cumulative lessons completed" />
          ) : (
            <Empty title="No lessons completed">Complete a lesson to see progress over time.</Empty>
          )}
          <ul className="mt-3 space-y-2 border-t pt-3">
            {a.perTrack.map((t) => (
              <li key={t.id}>
                <div className="mb-1 flex items-center justify-between gap-2 text-xs">
                  <span className="inline-flex min-w-0 items-center gap-1.5"><TrackDot color={t.color} /><span className="truncate">{t.name}</span></span>
                  <span className="tabular-nums text-muted-foreground">{t.done}/{t.total}</span>
                </div>
                <Bar value={t.done} max={t.total} color={t.color} />
              </li>
            ))}
          </ul>
        </Panel>

        <Panel title="Assessment accuracy">
          {a.hasAccuracy ? (
            <>
              <LinesChart data={a.accuracy} xKey="date" series={ACCURACY} percent label="Assessment accuracy over time by kind" />
              <Legend series={ACCURACY} />
            </>
          ) : (
            <Empty title="No assessments">{NO_DATA}</Empty>
          )}
        </Panel>

        <Panel title="Knowledge retention">
          {a.totalReviews > 0 ? (
            <>
              <LinesChart data={a.retention} xKey="week" series={[{ key: "retention", label: "Retention (%)", color: "var(--chart-1)" }]} percent label="Weekly flashcard retention" />
              <p className="mt-2 text-xs text-muted-foreground">Share of reviews rated Hard, Good or Easy, by week. {a.totalReviews} reviews in range.</p>
            </>
          ) : (
            <Empty title="No flashcard reviews">{NO_DATA}</Empty>
          )}
        </Panel>

        <Panel title="Projects">
          {a.projectCount > 0 ? (
            <>
              <CategoryBars data={a.statusCounts} valueLabel="Projects" label="Projects by status" height={140} />
              <div className="mt-3 border-t pt-3">
                <div className="mb-1 text-xs font-medium text-muted-foreground">Completed per month ({a.monthsLabel})</div>
                <BarsChart data={a.projectsOverTime} xKey="month" series={[{ key: "completed", label: "Completed", color: "var(--chart-1)" }]} height={120} label="Projects completed per month" />
              </div>
            </>
          ) : (
            <Empty title="No projects yet">Start a project to track it here.</Empty>
          )}
        </Panel>

        <Panel title={`AI time saved per month (${a.monthsLabel})`}>
          {a.hasProd ? (
            <>
              <BarsChart data={a.prod} xKey="month" series={SAVED} label="AI time saved per month, measured and estimated" />
              <Legend series={SAVED} />
            </>
          ) : (
            <Empty title="No experiments logged">Log a productivity experiment to see time saved.</Empty>
          )}
        </Panel>

        <Panel title={`Monthly accomplishments (${a.monthsLabel})`}>
          {a.hasAccomplishments ? (
            <BarsChart data={a.accomplishments} xKey="month" series={[{ key: "count", label: "Accomplishments", color: "var(--chart-1)" }]} label="Work accomplishments per month" />
          ) : (
            <Empty title="No accomplishments logged">Log work achievements to see them here.</Empty>
          )}
        </Panel>
      </div>
    </>
  );
}
