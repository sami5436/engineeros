import { and, asc, eq } from "drizzle-orm";
import { ExternalLink } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Markdown } from "@/components/common/markdown";
import { Panel, TrackDot } from "@/components/common/ui-bits";
import { LessonClient } from "@/components/learn/lesson-client";
import { Badge } from "@/components/ui/badge";
import { db, schema as s } from "@/db";
import { MASTERY_LEVELS } from "@/lib/core/mastery";
import { getCurriculum, getRoadmap, getSkillLevels } from "@/lib/data";
import { requireUserId } from "@/lib/session";

export async function generateMetadata({ params }: PageProps<"/learn/[lessonId]">) {
  const { lessonId } = await params;
  const cur = await getCurriculum();
  return { title: cur.lessonById.get(lessonId)?.title ?? "Lesson" };
}

export default async function LessonPage({ params }: PageProps<"/learn/[lessonId]">) {
  const userId = await requireUserId();
  const { lessonId } = await params;
  const [lesson] = await db.select().from(s.lessons).where(eq(s.lessons.id, lessonId));
  if (!lesson) notFound();
  const [cur, questions, resources, [progress], levels, rm] = await Promise.all([
    getCurriculum(),
    db.select({ id: s.questions.id, type: s.questions.type, prompt: s.questions.prompt, code: s.questions.code, options: s.questions.options }).from(s.questions).where(and(eq(s.questions.lessonId, lessonId), eq(s.questions.source, "lesson"))).orderBy(asc(s.questions.sortOrder)),
    db.select({ r: s.resources }).from(s.lessonResources).innerJoin(s.resources, eq(s.resources.id, s.lessonResources.resourceId)).where(eq(s.lessonResources.lessonId, lessonId)),
    db.select().from(s.lessonProgress).where(and(eq(s.lessonProgress.userId, userId), eq(s.lessonProgress.lessonId, lessonId))),
    getSkillLevels(userId),
    getRoadmap(userId),
  ]);
  const skill = cur.skillById.get(lesson.skillId)!;
  const track = cur.trackById.get(skill.trackId)!;
  const level = levels.get(skill.id)?.level ?? 0;
  const prereqs = skill.prereqs.map((p) => cur.skillById.get(p)).filter(Boolean);
  const week = rm.weekOfSkill.get(skill.id);

  return (
    <div className="mx-auto max-w-3xl">
      <div className="mb-4 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
        <Link href="/roadmap" className="hover:text-foreground">Roadmap</Link>
        <span>/</span>
        <span className="flex items-center gap-1.5"><TrackDot color={track.color} />{track.name}</span>
        {week && <span>· Week {week}</span>}
      </div>
      <h1 className="text-xl font-semibold tracking-tight">{lesson.title}</h1>
      <p className="mt-1.5 text-sm text-muted-foreground">{lesson.objective}</p>
      <div className="mt-3 flex flex-wrap gap-1.5">
        <Badge variant="outline">{lesson.estimatedMinutes} min</Badge>
        <Badge variant="outline">Mastery: {MASTERY_LEVELS[level].name}</Badge>
        {progress?.status === "done" && <Badge>Completed</Badge>}
        {prereqs.map((p) => (
          <Link key={p!.id} href={`/learn/${p!.id}`}><Badge variant="secondary">Needs: {p!.name}</Badge></Link>
        ))}
      </div>

      <div className="mt-6 flex flex-col gap-4">
        <Panel title="Explanation">
          <Markdown>{lesson.explanation}</Markdown>
        </Panel>
        <Panel title="Why it matters">
          <p className="text-sm leading-relaxed">{lesson.whyItMatters}</p>
        </Panel>
        {resources.length > 0 && (
          <Panel title="Documentation and resources">
            <ul className="flex flex-col gap-2">
              {resources.map(({ r }) => (
                <li key={r.id}>
                  <a href={r.url} target="_blank" rel="noreferrer" className="group flex items-start gap-2 text-sm">
                    <ExternalLink className="mt-0.5 size-3.5 shrink-0 text-muted-foreground" />
                    <span>
                      <span className="font-medium group-hover:underline">{r.title}</span>
                      <span className="text-muted-foreground"> · {r.publisher}</span>
                      <span className="block text-xs text-muted-foreground">{r.description}</span>
                    </span>
                  </a>
                </li>
              ))}
            </ul>
          </Panel>
        )}
        <LessonClient
          lessonId={lesson.id}
          title={lesson.title}
          estimatedMinutes={lesson.estimatedMinutes}
          exercise={<Markdown>{lesson.exercise}</Markdown>}
          challenge={<Markdown>{lesson.advancedChallenge}</Markdown>}
          questions={questions}
          progress={{
            status: progress?.status ?? "not_started",
            quizBest: progress?.quizBest ?? null,
            exerciseDone: progress?.exerciseDone ?? false,
            challengeDone: progress?.challengeDone ?? false,
            reflection: progress?.reflection ?? "",
          }}
        />
      </div>
    </div>
  );
}
