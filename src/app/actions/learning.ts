"use server";

import { and, eq, inArray, isNull, or, sql } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db, schema as s } from "@/db";
import { XP, drillXp, levelPassed } from "@/lib/core/drill";
import { isCorrect } from "@/lib/core/grading";
import { dueAtFor, nextBox } from "@/lib/core/leitner";
import { nextSkillReviewDays } from "@/lib/core/mastery";
import { schedule, type Rating } from "@/lib/core/srs";
import { getCurriculum, getSkillLevels, getToday, logActivity, logStudy } from "@/lib/data";
import { getRank } from "@/lib/game";
import { requireUserId } from "@/lib/session";

const lessonId = z.string().min(1).max(100);
const answers = z.array(z.object({ questionId: z.number().int().positive(), answer: z.string().max(500) })).max(50);

async function lessonOrThrow(id: string) {
  const cur = await getCurriculum();
  const l = cur.lessonById.get(id);
  if (!l) throw new Error("Unknown lesson");
  return { lesson: l, trackId: cur.skillById.get(l.skillId)?.trackId ?? null };
}

async function upsertProgress(userId: string, id: string, set: Partial<typeof s.lessonProgress.$inferInsert>) {
  await db
    .insert(s.lessonProgress)
    .values({ userId, lessonId: id, status: "in_progress", startedAt: new Date(), ...set })
    .onConflictDoUpdate({ target: [s.lessonProgress.userId, s.lessonProgress.lessonId], set });
}

/** Updates Leitner memory for graded answers. */
async function recordAnswers(userId: string, graded: { questionId: number; correct: boolean }[]) {
  if (graded.length === 0) return;
  const now = new Date();
  const existing = await db
    .select()
    .from(s.userQuestionState)
    .where(and(eq(s.userQuestionState.userId, userId), inArray(s.userQuestionState.questionId, graded.map((g) => g.questionId))));
  const byId = new Map(existing.map((e) => [e.questionId, e]));
  await db.batch(
    graded.map((g) => {
      const prev = byId.get(g.questionId);
      const box = nextBox(prev?.box ?? 0, g.correct);
      const values = {
        userId,
        questionId: g.questionId,
        box,
        correctCount: (prev?.correctCount ?? 0) + (g.correct ? 1 : 0),
        wrongCount: (prev?.wrongCount ?? 0) + (g.correct ? 0 : 1),
        lastSeenAt: now,
        dueAt: dueAtFor(box, now),
      };
      return db.insert(s.userQuestionState).values(values).onConflictDoUpdate({ target: [s.userQuestionState.userId, s.userQuestionState.questionId], set: values });
    }) as [never, ...never[]],
  );
}

async function gradeAll(input: z.infer<typeof answers>) {
  if (input.length === 0) return [];
  const qs = await db.select().from(s.questions).where(inArray(s.questions.id, input.map((a) => a.questionId)));
  const byId = new Map(qs.map((q) => [q.id, q]));
  return input
    .filter((a) => byId.has(a.questionId))
    .map((a) => {
      const q = byId.get(a.questionId)!;
      return { questionId: q.id, skillId: q.skillId, correct: isCorrect(q.type, q.answer, a.answer), answer: q.answer, explanation: q.explanation };
    });
}

// ---------- lessons ----------

export async function startLesson(id: string) {
  const userId = await requireUserId();
  await lessonOrThrow(lessonId.parse(id));
  await db
    .insert(s.lessonProgress)
    .values({ userId, lessonId: id, status: "in_progress", startedAt: new Date() })
    .onConflictDoNothing();
}

/** Check one answer without changing memory (used for instant feedback). */
export async function checkAnswer(questionId: number, answer: string) {
  await requireUserId();
  const [r] = await gradeAll(answers.parse([{ questionId, answer }]));
  if (!r) throw new Error("Unknown question");
  return { correct: r.correct, answer: r.answer, explanation: r.explanation };
}

export async function submitLessonQuiz(id: string, input: z.infer<typeof answers>) {
  const userId = await requireUserId();
  const { lesson } = await lessonOrThrow(lessonId.parse(id));
  const graded = (await gradeAll(answers.parse(input))).filter((g) => g.skillId === lesson.skillId);
  if (graded.length === 0) throw new Error("No answers");
  const correct = graded.filter((g) => g.correct).length;
  const pct = Math.round((100 * correct) / graded.length);
  const xp = correct * XP.perCorrect;
  await recordAnswers(userId, graded);
  await db.insert(s.assessmentAttempts).values({ userId, kind: "lesson", lessonId: id, correct, total: graded.length, xp });
  const [prev] = await db.select({ quizBest: s.lessonProgress.quizBest }).from(s.lessonProgress).where(and(eq(s.lessonProgress.userId, userId), eq(s.lessonProgress.lessonId, id)));
  await upsertProgress(userId, id, { quizBest: Math.max(prev?.quizBest ?? 0, pct) });
  await logActivity(userId, { type: "quiz", xp, refId: id, label: `Quiz: ${lesson.title} (${pct}%)` });
  revalidatePath(`/learn/${id}`);
  return { correct, total: graded.length, pct, results: graded.map(({ questionId, correct, answer, explanation }) => ({ questionId, correct, answer, explanation })) };
}

export async function setLessonFlag(id: string, flag: "exerciseDone" | "challengeDone", value: boolean) {
  const userId = await requireUserId();
  const { lesson, trackId } = await lessonOrThrow(lessonId.parse(id));
  z.enum(["exerciseDone", "challengeDone"]).parse(flag);
  await upsertProgress(userId, id, { [flag]: z.boolean().parse(value) });
  if (value) {
    const xp = flag === "exerciseDone" ? XP.exercise : XP.challenge;
    await logActivity(userId, { type: flag === "exerciseDone" ? "exercise" : "challenge", xp, refId: id, label: `${flag === "exerciseDone" ? "Exercise" : "Challenge"}: ${lesson.title}` });
    await logStudy(userId, { minutes: lesson.estimatedMinutes, kind: "exercise", lessonId: id, trackId });
  }
  revalidatePath(`/learn/${id}`);
}

export async function saveReflection(id: string, text: string) {
  const userId = await requireUserId();
  await lessonOrThrow(lessonId.parse(id));
  await upsertProgress(userId, id, { reflection: z.string().max(10000).parse(text) });
}

export async function completeLesson(id: string, minutesSpent: number) {
  const userId = await requireUserId();
  const { lesson, trackId } = await lessonOrThrow(lessonId.parse(id));
  const minutes = z.number().int().min(1).max(600).parse(Math.round(minutesSpent));
  const [prev] = await db.select().from(s.lessonProgress).where(and(eq(s.lessonProgress.userId, userId), eq(s.lessonProgress.lessonId, id)));
  const firstTime = prev?.status !== "done";
  await upsertProgress(userId, id, { status: "done", completedAt: prev?.completedAt ?? new Date() });
  await logStudy(userId, { minutes, kind: "lesson", lessonId: id, trackId });

  if (firstTime) {
    await logActivity(userId, { type: "lesson_complete", xp: XP.lessonComplete, minutes, refId: id, label: lesson.title });
    // Unlock this skill's flashcards into the review deck.
    const cards = await db.select({ id: s.flashcards.id }).from(s.flashcards).where(and(eq(s.flashcards.skillId, lesson.skillId), isNull(s.flashcards.userId)));
    if (cards.length) await db.insert(s.userFlashcards).values(cards.map((c) => ({ userId, flashcardId: c.id }))).onConflictDoNothing();
  }
  // Schedule the next skill review based on current mastery.
  const levels = await getSkillLevels(userId);
  const level = levels.get(lesson.skillId)?.level ?? 1;
  const next = new Date(Date.now() + nextSkillReviewDays(level) * 86_400_000);
  await db
    .insert(s.userSkillMastery)
    .values({ userId, skillId: lesson.skillId, level: 0, lastReviewedAt: new Date(), nextReviewAt: next })
    .onConflictDoUpdate({ target: [s.userSkillMastery.userId, s.userSkillMastery.skillId], set: { lastReviewedAt: new Date(), nextReviewAt: next, updatedAt: new Date() } });

  // Close today's matching planner task, if any.
  const today = await getToday(userId);
  await db
    .update(s.dailyTasks)
    .set({ status: "done" })
    .where(and(eq(s.dailyTasks.userId, userId), eq(s.dailyTasks.lessonId, id), eq(s.dailyTasks.kind, "lesson"), eq(s.dailyTasks.status, "pending"), sql`${s.dailyTasks.date} <= ${today}`));
  revalidatePath("/", "layout");
  return { firstTime };
}

// ---------- drill ----------

export async function finishDrill(
  input: z.infer<typeof answers>,
  nodeSkillId: string | null,
  level: number | null,
  stepIdsRaw: number[],
  seconds: number,
) {
  const userId = await requireUserId();
  const graded = await gradeAll(answers.parse(input));
  if (graded.length === 0) throw new Error("No answers");
  const correct = graded.filter((g) => g.correct).length;
  const xp = drillXp(correct, graded.length);
  const { totalXp: totalXpBefore } = await getRank(userId);
  await recordAnswers(userId, graded);

  // A level attempt counts only if it is this unit's next level and the steps really are that level's questions.
  let levelResult: { level: number; correct: number; total: number; passed: boolean } | null = null;
  const skill = nodeSkillId ? z.string().max(100).parse(nodeSkillId) : null;
  const stepIds = z.array(z.number().int().positive()).max(20).parse(stepIdsRaw);
  if (skill && level !== null && stepIds.length) {
    const lvl = z.number().int().min(1).max(3).parse(level);
    const prior = await db
      .select({ correct: s.assessmentAttempts.correct, total: s.assessmentAttempts.total })
      .from(s.assessmentAttempts)
      .where(and(eq(s.assessmentAttempts.userId, userId), eq(s.assessmentAttempts.kind, "drill"), eq(s.assessmentAttempts.lessonId, skill)));
    const passes = prior.filter((a) => levelPassed(a.correct, a.total)).length;
    const steps = await db.select({ id: s.questions.id, skillId: s.questions.skillId, source: s.questions.source, level: s.questions.level }).from(s.questions).where(inArray(s.questions.id, stepIds));
    const valid = steps.length === stepIds.length && steps.every((q) => q.skillId === skill && (q.source === "lesson" || q.level === lvl));
    if (valid && passes + 1 === lvl) {
      const stepCorrect = graded.filter((g) => stepIds.includes(g.questionId) && g.correct).length;
      levelResult = { level: lvl, correct: stepCorrect, total: stepIds.length, passed: levelPassed(stepCorrect, stepIds.length) };
    }
  }
  await db.insert(s.assessmentAttempts).values({
    userId,
    kind: "drill",
    lessonId: levelResult ? skill : null,
    correct: levelResult?.correct ?? correct,
    total: levelResult?.total ?? graded.length,
    xp,
  });
  const minutes = Math.max(1, Math.round(z.number().min(0).max(7200).parse(seconds) / 60));
  await logActivity(userId, { type: "drill", xp, minutes, refId: skill ?? undefined, label: `Drill ${correct}/${graded.length}` });
  await logStudy(userId, { minutes, kind: "drill" });
  revalidatePath("/", "layout");
  return { correct, total: graded.length, xp, levelResult, totalXpBefore };
}

// ---------- flashcards ----------

export async function reviewFlashcard(flashcardId: number, rating: Rating) {
  const userId = await requireUserId();
  z.number().int().positive().parse(flashcardId);
  z.union([z.literal(1), z.literal(2), z.literal(3), z.literal(4)]).parse(rating);
  const [card] = await db.select().from(s.userFlashcards).where(and(eq(s.userFlashcards.userId, userId), eq(s.userFlashcards.flashcardId, flashcardId)));
  if (!card) throw new Error("Card not in your deck");
  const next = schedule(card, rating, new Date());
  await db.batch([
    db
      .update(s.userFlashcards)
      .set({ ease: next.ease, intervalDays: next.intervalDays, reps: next.reps, lapses: next.lapses, dueAt: next.dueAt })
      .where(and(eq(s.userFlashcards.userId, userId), eq(s.userFlashcards.flashcardId, flashcardId))),
    db.insert(s.flashcardReviews).values({ userId, flashcardId, rating, intervalBefore: card.intervalDays, intervalAfter: next.intervalDays }),
  ]);
  return { intervalDays: next.intervalDays, dueAt: next.dueAt.toISOString() };
}

export async function finishFlashcardSession(reviewed: number, seconds: number) {
  const userId = await requireUserId();
  const n = z.number().int().min(0).max(1000).parse(reviewed);
  if (n === 0) return;
  const minutes = Math.max(1, Math.round(z.number().min(0).max(14400).parse(seconds) / 60));
  await logActivity(userId, { type: "flashcards", xp: n * XP.flashcard, minutes, label: `Reviewed ${n} flashcards` });
  await logStudy(userId, { minutes, kind: "flashcards" });
  revalidatePath("/", "layout");
}

export async function addSkillCards(skillId: string) {
  const userId = await requireUserId();
  z.string().max(100).parse(skillId);
  const cards = await db.select({ id: s.flashcards.id }).from(s.flashcards).where(and(eq(s.flashcards.skillId, skillId), or(isNull(s.flashcards.userId), eq(s.flashcards.userId, userId))));
  if (cards.length) await db.insert(s.userFlashcards).values(cards.map((c) => ({ userId, flashcardId: c.id }))).onConflictDoNothing();
  revalidatePath("/flashcards");
  return cards.length;
}

const cardInput = z.object({ front: z.string().trim().min(3).max(1000), back: z.string().trim().min(1).max(3000), skillId: z.string().max(100).nullable() });

export async function createFlashcard(input: z.infer<typeof cardInput>) {
  const userId = await requireUserId();
  const v = cardInput.parse(input);
  const [card] = await db.insert(s.flashcards).values({ userId, ...v }).returning({ id: s.flashcards.id });
  await db.insert(s.userFlashcards).values({ userId, flashcardId: card.id });
  revalidatePath("/flashcards");
}

export async function deleteFlashcard(flashcardId: number) {
  const userId = await requireUserId();
  // Own cards are deleted; seeded cards are only removed from this user's deck.
  await db.delete(s.flashcards).where(and(eq(s.flashcards.id, flashcardId), eq(s.flashcards.userId, userId)));
  await db.delete(s.userFlashcards).where(and(eq(s.userFlashcards.userId, userId), eq(s.userFlashcards.flashcardId, flashcardId)));
  revalidatePath("/flashcards");
}

// ---------- weekly assessment ----------

export async function submitWeeklyAssessment(weekNumber: number, input: z.infer<typeof answers>) {
  const userId = await requireUserId();
  const week = z.number().int().min(1).max(80).parse(weekNumber);
  const graded = await gradeAll(answers.parse(input));
  if (graded.length === 0) throw new Error("No answers");
  const correct = graded.filter((g) => g.correct).length;
  const xp = correct * XP.weeklyPerCorrect;
  await recordAnswers(userId, graded);
  await db.insert(s.assessmentAttempts).values({ userId, kind: "weekly", weekNumber: week, correct, total: graded.length, xp });
  await logActivity(userId, { type: "assessment", xp, refId: String(week), label: `Week ${week} assessment ${correct}/${graded.length}` });
  const today = await getToday(userId);
  await db
    .update(s.dailyTasks)
    .set({ status: "done" })
    .where(and(eq(s.dailyTasks.userId, userId), eq(s.dailyTasks.kind, "assessment"), eq(s.dailyTasks.status, "pending"), sql`${s.dailyTasks.date} <= ${today}`));
  revalidatePath("/", "layout");
  return { correct, total: graded.length, results: graded.map(({ questionId, correct, answer, explanation }) => ({ questionId, correct, answer, explanation })) };
}
