import { and, eq, inArray } from "drizzle-orm";
import { PageHeader } from "@/components/common/ui-bits";
import { AssessmentClient } from "@/components/planner/assessment-client";
import { db, schema as s } from "@/db";
import { hashSeed, seededRandom, shuffle } from "@/lib/core/drill";
import { getRoadmap } from "@/lib/data";
import { requireUserId } from "@/lib/session";

export const metadata = { title: "Weekly assessment" };

export default async function AssessmentPage({ searchParams }: PageProps<"/planner/assessment">) {
  const userId = await requireUserId();
  const sp = await searchParams;
  const rm = await getRoadmap(userId);
  const n = Number(sp.week);
  const week = rm.roadmap.find((w) => w.week === n) ?? rm.current ?? rm.roadmap[0];
  // Milestone weeks test the whole quarter; normal weeks test that week's lessons.
  const skillIds = week.milestone ? rm.roadmap.filter((w) => w.quarter === week.quarter && !w.milestone).flatMap((w) => w.skillIds) : week.skillIds;
  const pool = skillIds.length
    ? await db.select({ id: s.questions.id, skillId: s.questions.skillId, type: s.questions.type, prompt: s.questions.prompt, code: s.questions.code, options: s.questions.options }).from(s.questions).where(and(inArray(s.questions.skillId, skillIds), eq(s.questions.source, "lesson")))
    : [];
  const rand = seededRandom(hashSeed(`${userId}:assessment:${week.week}`));
  const perSkill = week.milestone ? 1 : 4;
  const picked = skillIds.flatMap((id) => shuffle(pool.filter((q) => q.skillId === id), rand).slice(0, perSkill));
  const questions = shuffle(picked, rand).slice(0, week.milestone ? 25 : 12);

  return (
    <div className="mx-auto max-w-2xl">
      <PageHeader
        title={week.milestone ? `Quarter ${week.quarter} milestone assessment` : `Week ${week.week} assessment`}
        description={`${questions.length} questions from ${week.milestone ? "this quarter" : "this week's lessons"}. Results feed your revision list.`}
      />
      <AssessmentClient week={week.week} questions={questions.map(({ id, type, prompt, code, options }) => ({ id, type, prompt, code, options }))} />
    </div>
  );
}
