import { eq } from "drizzle-orm";
import { auth } from "@/auth";
import { db, schema as s } from "@/db";

// Full export of the signed-in user's own data as JSON.
export async function GET() {
  const session = await auth();
  const userId = session?.user?.id;
  if (!userId) return new Response("Unauthorized", { status: 401 });

  const [
    user, preferences, trackWeights, lessonProgress, skillMastery, studySessions, assessmentAttempts,
    questionState, flashcards, ownFlashcards, flashcardReviews, weeklyPlans, dailyTasks, projects,
    notes, prompts, promptStats, experiments, achievements, resourceProgress, activity, gameResults,
  ] = await Promise.all([
    db.select({ id: s.users.id, name: s.users.name, email: s.users.email, createdAt: s.users.createdAt }).from(s.users).where(eq(s.users.id, userId)),
    db.select().from(s.userPreferences).where(eq(s.userPreferences.userId, userId)),
    db.select().from(s.userTrackWeights).where(eq(s.userTrackWeights.userId, userId)),
    db.select().from(s.lessonProgress).where(eq(s.lessonProgress.userId, userId)),
    db.select().from(s.userSkillMastery).where(eq(s.userSkillMastery.userId, userId)),
    db.select().from(s.studySessions).where(eq(s.studySessions.userId, userId)),
    db.select().from(s.assessmentAttempts).where(eq(s.assessmentAttempts.userId, userId)),
    db.select().from(s.userQuestionState).where(eq(s.userQuestionState.userId, userId)),
    db.select().from(s.userFlashcards).where(eq(s.userFlashcards.userId, userId)),
    db.select().from(s.flashcards).where(eq(s.flashcards.userId, userId)),
    db.select().from(s.flashcardReviews).where(eq(s.flashcardReviews.userId, userId)),
    db.select().from(s.weeklyPlans).where(eq(s.weeklyPlans.userId, userId)),
    db.select().from(s.dailyTasks).where(eq(s.dailyTasks.userId, userId)),
    db.select().from(s.projects).where(eq(s.projects.userId, userId)),
    db.select().from(s.engineeringNotes).where(eq(s.engineeringNotes.userId, userId)),
    db.select().from(s.promptTemplates).where(eq(s.promptTemplates.userId, userId)),
    db.select().from(s.userPromptStats).where(eq(s.userPromptStats.userId, userId)),
    db.select().from(s.productivityExperiments).where(eq(s.productivityExperiments.userId, userId)),
    db.select().from(s.workAchievements).where(eq(s.workAchievements.userId, userId)),
    db.select().from(s.resourceProgress).where(eq(s.resourceProgress.userId, userId)),
    db.select().from(s.activityLog).where(eq(s.activityLog.userId, userId)),
    db.select().from(s.gameResults).where(eq(s.gameResults.userId, userId)),
  ]);

  const projectIds = projects.map((p) => p.id);
  const milestones = projectIds.length ? (await db.select().from(s.projectMilestones)).filter((m) => projectIds.includes(m.projectId)) : [];
  const achievementIds = achievements.map((a) => a.id);
  const [achievementSkills, achievementCompetencies] = achievementIds.length
    ? await Promise.all([db.select().from(s.achievementSkills), db.select().from(s.achievementCompetencies)]).then(([a, b]) => [a.filter((x) => achievementIds.includes(x.achievementId)), b.filter((x) => achievementIds.includes(x.achievementId))])
    : [[], []];

  const body = JSON.stringify(
    {
      exportedAt: new Date().toISOString(),
      format: "engineeros-export-v1",
      user: user[0],
      preferences: preferences[0],
      trackWeights, lessonProgress, skillMastery, studySessions, assessmentAttempts, questionState,
      flashcards: { deck: flashcards, ownCards: ownFlashcards, reviews: flashcardReviews },
      weeklyPlans, dailyTasks,
      projects: { projects, milestones },
      notes,
      poolsideLab: { prompts, promptStats, experiments },
      workJournal: { achievements, achievementSkills, achievementCompetencies },
      resourceProgress, activity, gameResults,
    },
    null,
    2,
  );
  return new Response(body, {
    headers: {
      "Content-Type": "application/json",
      "Content-Disposition": `attachment; filename="engineeros-export-${new Date().toISOString().slice(0, 10)}.json"`,
      "Cache-Control": "no-store",
    },
  });
}
