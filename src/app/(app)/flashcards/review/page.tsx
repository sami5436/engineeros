import { and, asc, eq, lte } from "drizzle-orm";
import { ReviewSession } from "@/components/flashcards/review-session";
import { db, schema as s } from "@/db";
import { getCurriculum } from "@/lib/data";
import { requireUserId } from "@/lib/session";

export const metadata = { title: "Review flashcards" };

export default async function ReviewPage() {
  const userId = await requireUserId();
  const cur = await getCurriculum();
  const due = await db
    .select({ id: s.flashcards.id, front: s.flashcards.front, back: s.flashcards.back, skillId: s.flashcards.skillId, ease: s.userFlashcards.ease, intervalDays: s.userFlashcards.intervalDays, reps: s.userFlashcards.reps, lapses: s.userFlashcards.lapses })
    .from(s.userFlashcards)
    .innerJoin(s.flashcards, eq(s.flashcards.id, s.userFlashcards.flashcardId))
    .where(and(eq(s.userFlashcards.userId, userId), eq(s.userFlashcards.suspended, false), lte(s.userFlashcards.dueAt, new Date())))
    .orderBy(asc(s.userFlashcards.dueAt))
    .limit(100);
  return (
    <ReviewSession
      cards={due.map((c) => ({ ...c, skillName: c.skillId ? (cur.skillById.get(c.skillId)?.name ?? null) : null }))}
    />
  );
}
