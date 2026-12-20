import { desc, eq, inArray } from "drizzle-orm";
import { ShieldAlert } from "lucide-react";
import { PageHeader } from "@/components/common/ui-bits";
import { JOURNAL_NOTICE } from "@/components/journal/constants";
import { JournalClient } from "@/components/journal/journal-client";
import type { EntryView } from "@/components/journal/review";
import { db, schema as s } from "@/db";
import { getCurriculum, getToday } from "@/lib/data";
import { requireUserId } from "@/lib/session";

export const metadata = { title: "Work journal" };

export default async function JournalPage({ searchParams }: PageProps<"/journal">) {
  const userId = await requireUserId();
  const sp = await searchParams;
  const [rows, cur, today] = await Promise.all([
    db.select().from(s.workAchievements).where(eq(s.workAchievements.userId, userId)).orderBy(desc(s.workAchievements.date), desc(s.workAchievements.id)),
    getCurriculum(),
    getToday(userId),
  ]);
  const ids = rows.map((r) => r.id);
  const [skillRows, compRows] = ids.length
    ? await Promise.all([
        db.select().from(s.achievementSkills).where(inArray(s.achievementSkills.achievementId, ids)),
        db.select().from(s.achievementCompetencies).where(inArray(s.achievementCompetencies.achievementId, ids)),
      ])
    : [[], []];

  const entries: EntryView[] = rows.map((r) => ({
    id: r.id,
    date: r.date,
    category: r.category,
    title: r.title,
    description: r.description,
    impact: r.impact,
    minutesSaved: r.minutesSaved,
    skillIds: skillRows.filter((x) => x.achievementId === r.id).map((x) => x.skillId),
    competencies: compRows.filter((x) => x.achievementId === r.id).map((x) => x.competency),
  }));

  return (
    <div className="mx-auto max-w-5xl">
      <PageHeader title="Work journal" description="A private log of sanitized wins, ready for reviews and promotion talks." />
      <div role="note" className="mb-4 flex items-start gap-2 rounded-lg border border-amber-500/30 bg-amber-500/5 px-3 py-2 text-xs">
        <ShieldAlert className="mt-0.5 size-3.5 shrink-0 text-amber-600" />
        <span>{JOURNAL_NOTICE}</span>
      </div>
      <JournalClient entries={entries} skills={cur.skills.map((k) => ({ id: k.id, name: k.name }))} today={today} startOpen={sp.new === "1"} />
    </div>
  );
}
