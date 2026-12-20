import { eq, inArray } from "drizzle-orm";
import { Briefcase, Check, Target } from "lucide-react";
import Link from "next/link";
import { Bar, Empty, PageHeader, Panel, TrackDot } from "@/components/common/ui-bits";
import { PrimaryTargetButton } from "@/components/career/primary-target-button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { db, schema as s } from "@/db";
import { getCareerMatrix, getCareerPaths } from "@/lib/career";
import { MASTERY_LEVELS } from "@/lib/core/mastery";
import { getCurriculum, getLessonProgress, getPrefs, getSkillLevels } from "@/lib/data";
import { requireUserId } from "@/lib/session";
import { cn } from "@/lib/utils";

export const metadata = { title: "Career" };

const levelName = (n: number) => MASTERY_LEVELS[Math.max(0, Math.min(5, Math.round(n)))].name;
const STATUS_LABEL = { not_started: "Not started", in_progress: "In progress", done: "Done" } as const;

export default async function CareerPage({ searchParams }: PageProps<"/career">) {
  const userId = await requireUserId();
  const sp = await searchParams;
  const [paths, prefs, cur, levels, progress] = await Promise.all([
    getCareerPaths(),
    getPrefs(userId),
    getCurriculum(),
    getSkillLevels(userId),
    getLessonProgress(userId),
  ]);
  if (paths.length === 0) {
    return (
      <>
        <PageHeader title="Career" />
        <Empty icon={Briefcase} title="No career paths yet">Career paths appear here once the curriculum is seeded.</Empty>
      </>
    );
  }
  const slugParam = typeof sp.path === "string" ? sp.path : undefined;
  const selected = paths.find((p) => p.slug === slugParam) ?? paths.find((p) => p.id === prefs.careerPathId) ?? paths[0];
  const isPrimary = prefs.careerPathId === selected.id;

  const matrix = await getCareerMatrix(userId, paths.map((p) => p.id));
  const current = matrix.get(selected.id)!;

  // User's projects and the skills each one exercises.
  const projects = await db.select().from(s.projects).where(eq(s.projects.userId, userId));
  const links = projects.length ? await db.select().from(s.projectSkills).where(inArray(s.projectSkills.projectId, projects.map((p) => p.id))) : [];
  const skillsByProject = new Map<number, Set<string>>();
  for (const l of links) skillsByProject.set(l.projectId, (skillsByProject.get(l.projectId) ?? new Set()).add(l.skillId));

  const met = current.competencies.filter((c) => c.met).length;

  return (
    <>
      <PageHeader
        title="Career"
        description="Compare career paths against your mastery evidence."
        actions={<PrimaryTargetButton careerPathId={selected.id} pathName={selected.name} isPrimary={isPrimary} hasPrimary={prefs.careerPathId !== null} />}
      />

      <nav aria-label="Career paths" className="mb-4 flex flex-wrap gap-1.5">
        {paths.map((p) => {
          const active = p.id === selected.id;
          return (
            <Link
              key={p.id}
              href={`/career?path=${p.slug}`}
              aria-current={active ? "page" : undefined}
              className={cn("inline-flex h-7 items-center gap-1.5 rounded-md border px-2.5 text-xs font-medium transition-colors", active ? "border-foreground/30 bg-muted" : "text-muted-foreground hover:bg-muted/60")}
            >
              {p.name}
              {prefs.careerPathId === p.id && <Target className="size-3" aria-label="Primary target" />}
            </Link>
          );
        })}
      </nav>

      <div className="grid gap-4 lg:grid-cols-[1fr_280px]">
        <div className="min-w-0 space-y-4">
          <Panel title={selected.name}>
            <p className="text-sm text-muted-foreground">{selected.description}</p>
            <div className="mt-3 rounded-md border bg-muted/40 px-3 py-2.5">
              <div className="flex items-baseline gap-2">
                <span className="text-2xl font-semibold tabular-nums tracking-tight">{current.readiness}%</span>
                <span className="text-xs text-muted-foreground">{met} of {current.competencies.length} competencies met</span>
              </div>
              <Bar value={current.readiness} className="mt-2" />
              <p className="mt-2 text-xs font-medium">Self-assessment indicator based on your mastery evidence. Not a probability of getting hired.</p>
            </div>
          </Panel>

          <Panel title="Competency matrix" bodyClassName="p-0">
            {current.competencies.length === 0 ? (
              <div className="p-3.5"><Empty title="No competencies defined">This path has no competencies yet.</Empty></div>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Competency</TableHead>
                    <TableHead>Required</TableHead>
                    <TableHead>Current</TableHead>
                    <TableHead>Status</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {current.competencies.map((c) => {
                    const skillSet = new Set(c.skillIds);
                    const lessons = c.skillIds.map((id) => cur.lessonBySkill.get(id)).filter((l): l is NonNullable<typeof l> => Boolean(l));
                    const lessonsDone = lessons.filter((l) => progress.get(l.id)?.status === "done").length;
                    const exercisesDone = lessons.filter((l) => progress.get(l.id)?.exerciseDone).length;
                    const relevant = projects.filter((p) => [...(skillsByProject.get(p.id) ?? [])].some((id) => skillSet.has(id)));
                    const projectsDone = relevant.filter((p) => p.status === "done").length;
                    const weakest = c.skillIds
                      .map((id) => ({ id, level: levels.get(id)?.level ?? 0 }))
                      .sort((a, b) => a.level - b.level)[0];
                    const weakestName = weakest ? cur.skillById.get(weakest.id)?.name ?? weakest.id : null;
                    return (
                      <TableRow key={c.id} className="align-top">
                        <TableCell className="max-w-[420px] whitespace-normal">
                          <div className="text-[13px] font-medium">{c.name}</div>
                          <div className="mt-0.5 text-xs text-muted-foreground">{c.description}</div>
                          <ul className="mt-2 flex flex-wrap gap-1" aria-label={`Skills for ${c.name}`}>
                            {c.skillIds.map((id) => {
                              const sk = cur.skillById.get(id);
                              if (!sk) return null;
                              const track = cur.trackById.get(sk.trackId);
                              return (
                                <li key={id}>
                                  <Link href={`/learn/${id}`} className="inline-flex items-center gap-1 rounded border px-1.5 py-0.5 text-[11px] hover:bg-muted">
                                    {track && <TrackDot color={track.color} />}
                                    {sk.name}
                                    <span className="tabular-nums text-muted-foreground">L{levels.get(id)?.level ?? 0}</span>
                                  </Link>
                                </li>
                              );
                            })}
                          </ul>
                          <dl className="mt-2 space-y-0.5 text-[11px] text-muted-foreground">
                            <div>
                              <dt className="inline font-medium text-foreground">Evidence: </dt>
                              <dd className="inline tabular-nums">{lessonsDone}/{lessons.length} lessons, {exercisesDone} exercises, {projectsDone} projects done</dd>
                            </div>
                            <div>
                              <dt className="inline font-medium text-foreground">Projects: </dt>
                              <dd className="inline">
                                {relevant.length === 0 ? (
                                  <>none linked yet. <Link href="/projects" className="underline">Browse projects</Link></>
                                ) : (
                                  relevant.map((p, i) => (
                                    <span key={p.id}>
                                      {i > 0 && ", "}
                                      <Link href="/projects" className="underline">{p.title}</Link> ({STATUS_LABEL[p.status]})
                                    </span>
                                  ))
                                )}
                              </dd>
                            </div>
                            {!c.met && weakest && weakestName && (
                              <div>
                                <dt className="inline font-medium text-foreground">Next step: </dt>
                                <dd className="inline">
                                  <Link href={`/learn/${weakest.id}`} className="underline">
                                    Do the {weakest.level <= 1 ? "lesson" : "exercise"} for {weakestName}
                                  </Link>
                                </dd>
                              </div>
                            )}
                          </dl>
                        </TableCell>
                        <TableCell className="whitespace-normal text-xs">
                          <span className="tabular-nums">L{c.requiredLevel}</span>
                          <div className="text-muted-foreground">{levelName(c.requiredLevel)}</div>
                        </TableCell>
                        <TableCell className="whitespace-normal text-xs">
                          <span className="tabular-nums">{c.current.toFixed(1)}</span>
                          <div className="text-muted-foreground">{levelName(c.current)}</div>
                        </TableCell>
                        <TableCell>
                          {c.met ? (
                            <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-600 dark:text-emerald-400"><Check className="size-3.5" />Met</span>
                          ) : (
                            <span className="text-xs font-medium text-amber-600 dark:text-amber-400">Gap</span>
                          )}
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            )}
          </Panel>
        </div>

        <aside className="space-y-4">
          <Panel title="All paths">
            <ul className="space-y-2.5">
              {paths.map((p) => {
                const r = matrix.get(p.id)?.readiness ?? 0;
                return (
                  <li key={p.id}>
                    <Link href={`/career?path=${p.slug}`} className="block">
                      <div className="mb-1 flex items-center justify-between gap-2 text-xs">
                        <span className={cn("truncate", p.id === selected.id && "font-medium")}>{p.name}</span>
                        <span className="tabular-nums text-muted-foreground">{r}%</span>
                      </div>
                      <Bar value={r} />
                    </Link>
                  </li>
                );
              })}
            </ul>
          </Panel>
          <Panel title="Primary target">
            <p className="text-xs text-muted-foreground">
              {prefs.careerPathId ? (
                <>Current target: <span className="font-medium text-foreground">{paths.find((p) => p.id === prefs.careerPathId)?.name}</span>. </>
              ) : (
                "No primary target set. "
              )}
              A primary target blends its track weights 50/50 with your own weights to re-prioritize the roadmap.
            </p>
          </Panel>
        </aside>
      </div>
    </>
  );
}
