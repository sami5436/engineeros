import { CheckCircle2, Circle, CircleDot, FlaskConical, GraduationCap, Settings2, Trophy } from "lucide-react";
import Link from "next/link";
import { Bar, PageHeader, TrackDot } from "@/components/common/ui-bits";
import { buttonVariants } from "@/components/ui/button";
import { addDays } from "@/lib/core/dates";
import { getCurriculum, getEffectiveWeights, getLessonProgress, getRoadmap, getToday } from "@/lib/data";
import { requireUserId } from "@/lib/session";
import { cn } from "@/lib/utils";

export const metadata = { title: "Roadmap" };

const QUARTERS = ["Foundations", "Core systems", "Specialization", "Integration"];

export default async function RoadmapPage() {
  const userId = await requireUserId();
  const [cur, rm, progress, weights, today] = await Promise.all([getCurriculum(), getRoadmap(userId), getLessonProgress(userId), getEffectiveWeights(userId), getToday(userId)]);
  const currentWeek = rm.current?.week ?? 53;
  const total = cur.lessons.length;
  const weekDate = (w: number) => (w >= currentWeek ? addDays(today, (w - currentWeek) * 7) : null);
  const fmt = (d: string) => new Date(`${d}T12:00:00Z`).toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "UTC" });

  return (
    <div>
      <PageHeader
        title="52-week roadmap"
        description={`${rm.done.size}/${total} lessons complete. Order adapts to your track weights and career target; finished lessons stay where you did them.`}
        actions={<Link href="/settings" className={buttonVariants({ variant: "outline", size: "sm" })}><Settings2 /> Track weights</Link>}
      />

      <div className="mb-6 grid grid-cols-2 gap-2 sm:grid-cols-4 lg:grid-cols-8">
        {cur.tracks.map((t) => {
          const lessons = cur.skills.filter((k) => k.trackId === t.id);
          const done = lessons.filter((k) => rm.done.has(k.id)).length;
          return (
            <div key={t.id} className="rounded-lg border bg-card p-2.5">
              <div className="flex items-center gap-1.5 text-[11px] text-muted-foreground"><TrackDot color={t.color} />{t.code}</div>
              <div className="mt-0.5 truncate text-xs font-medium" title={t.name}>{t.name}</div>
              <div className="mt-1 flex items-center justify-between text-[11px] text-muted-foreground tabular"><span>{done}/{lessons.length}</span><span>{weights[t.id] ?? 0}%</span></div>
              <Bar value={done} max={lessons.length} color={t.color} className="mt-1" />
            </div>
          );
        })}
      </div>

      <div className="flex flex-col gap-8">
        {[1, 2, 3, 4].map((q) => {
          const weeks = rm.roadmap.filter((w) => w.quarter === q);
          const ids = weeks.flatMap((w) => w.skillIds);
          const done = ids.filter((id) => rm.done.has(id)).length;
          return (
            <section key={q}>
              <div className="mb-2 flex items-baseline gap-3">
                <h2 className="text-sm font-semibold">Q{q} · {QUARTERS[q - 1]}</h2>
                <span className="text-xs text-muted-foreground tabular">{done}/{ids.length} lessons</span>
                <Bar value={done} max={Math.max(1, ids.length)} className="max-w-40" />
              </div>
              <div className="overflow-hidden rounded-lg border bg-card">
                {weeks.map((w) => {
                  const isCurrent = w.week === currentWeek;
                  const date = weekDate(w.week);
                  return (
                    <div key={w.week} id={`week-${w.week}`} className={cn("grid grid-cols-[64px_1fr] gap-3 border-b px-3 py-2.5 last:border-b-0 sm:grid-cols-[88px_1fr_auto]", isCurrent && "bg-primary/5", w.milestone && "bg-muted/40")}>
                      <div>
                        <div className={cn("text-xs font-medium tabular", isCurrent && "text-primary")}>Week {w.week}</div>
                        {date && <div className="text-[11px] text-muted-foreground">{isCurrent ? "Now" : `~${fmt(date)}`}</div>}
                      </div>
                      {w.milestone ? (
                        <div className="flex items-start gap-2 text-sm">
                          <Trophy className="mt-0.5 size-4 shrink-0 text-primary" />
                          <div>
                            <div className="font-medium">Quarter {w.quarter} milestone</div>
                            <div className="text-xs text-muted-foreground">Review weak topics, take the quarterly assessment, and push a project milestone.</div>
                          </div>
                        </div>
                      ) : w.skillIds.length === 0 ? (
                        <div className="text-xs text-muted-foreground">Buffer week: catch up, review, or build.</div>
                      ) : (
                        <ul className="flex flex-col gap-1">
                          {w.skillIds.map((id) => {
                            const k = cur.skillById.get(id)!;
                            const l = cur.lessonBySkill.get(id);
                            const p = progress.get(id);
                            const Icon = p?.status === "done" ? CheckCircle2 : p?.status === "in_progress" ? CircleDot : Circle;
                            return (
                              <li key={id} className="flex min-w-0 items-center gap-2 text-sm">
                                <Icon className={cn("size-3.5 shrink-0", p?.status === "done" ? "text-success" : p?.status === "in_progress" ? "text-primary" : "text-muted-foreground/50")} />
                                <TrackDot color={cur.trackById.get(k.trackId)!.color} />
                                <Link href={`/learn/${id}`} className="truncate hover:underline">{l?.title ?? k.name}</Link>
                                <span className="hidden shrink-0 text-[11px] text-muted-foreground sm:inline">{l?.estimatedMinutes}m</span>
                                {p?.exerciseDone && <FlaskConical className="size-3 shrink-0 text-muted-foreground" aria-label="Exercise done" />}
                                {p?.quizBest != null && <span className="shrink-0 text-[11px] text-muted-foreground tabular">{p.quizBest}%</span>}
                              </li>
                            );
                          })}
                        </ul>
                      )}
                      <div className="col-span-2 flex items-start gap-1 sm:col-span-1">
                        {(w.skillIds.length > 0 || w.milestone) && (
                          <Link href={`/planner/assessment?week=${w.week}`} className={buttonVariants({ variant: "ghost", size: "xs" })} title="Assessment">
                            <GraduationCap /> Assess
                          </Link>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          );
        })}
        {rm.roadmap.length > 52 && (
          <p className="text-xs text-muted-foreground">With these weights some lessons fall after week 52. Raise weights for those tracks or keep going past the year.</p>
        )}
      </div>
    </div>
  );
}
