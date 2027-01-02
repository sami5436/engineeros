import { sql } from "drizzle-orm";
import {
  boolean,
  check,
  date,
  index,
  integer,
  pgEnum,
  pgTable,
  primaryKey,
  real,
  serial,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";

// ---------- enums ----------
export const questionSourceEnum = pgEnum("question_source", ["lesson", "drill"]);
export const questionTypeEnum = pgEnum("question_type", ["mcq", "truefalse", "fill", "output"]);
export const lessonStatusEnum = pgEnum("lesson_status", ["not_started", "in_progress", "done"]);
export const taskKindEnum = pgEnum("task_kind", [
  "lesson",
  "drill",
  "flashcards",
  "exercise",
  "assessment",
  "project",
  "review",
  "custom",
]);
export const taskStatusEnum = pgEnum("task_status", ["pending", "done", "skipped"]);
export const projectStatusEnum = pgEnum("project_status", ["not_started", "in_progress", "done"]);
export const difficultyEnum = pgEnum("difficulty", ["beginner", "intermediate", "advanced"]);
export const resourceStatusEnum = pgEnum("resource_status", ["none", "in_progress", "done"]);
export const attemptKindEnum = pgEnum("attempt_kind", ["lesson", "drill", "weekly", "review"]);
export const baselineKindEnum = pgEnum("baseline_kind", ["estimated", "measured"]);

const createdAt = () => timestamp("created_at", { withTimezone: true }).notNull().defaultNow();

// ---------- users ----------
export const users = pgTable("users", {
  id: uuid("id").primaryKey().defaultRandom(),
  provider: text("provider").notNull(),
  providerAccountId: text("provider_account_id").notNull(),
  name: text("name"),
  email: text("email"),
  image: text("image"),
  createdAt: createdAt(),
}, (t) => [uniqueIndex("users_provider_account_idx").on(t.provider, t.providerAccountId)]);

export const userPreferences = pgTable("user_preferences", {
  userId: uuid("user_id").primaryKey().references(() => users.id, { onDelete: "cascade" }),
  timezone: text("timezone").notNull().default("America/Chicago"),
  weeklyBudgetMinutes: integer("weekly_budget_minutes").notNull().default(450),
  defaultSessionMinutes: integer("default_session_minutes").notNull().default(30),
  dailyXpGoal: integer("daily_xp_goal").notNull().default(30),
  studyDays: integer("study_days").array().notNull().default(sql`'{1,2,3,4,5,6}'::integer[]`), // 0=Sun
  careerPathId: integer("career_path_id").references(() => careerPaths.id, { onDelete: "set null" }),
  startDate: date("start_date").notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
}, (t) => [
  check("budget_range", sql`${t.weeklyBudgetMinutes} between 30 and 3000`),
  check("session_range", sql`${t.defaultSessionMinutes} in (15, 30, 60, 120)`),
  check("xp_goal_range", sql`${t.dailyXpGoal} between 5 and 500`),
]);

export const userTrackWeights = pgTable("user_track_weights", {
  userId: uuid("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  trackId: text("track_id").notNull().references(() => tracks.id, { onDelete: "cascade" }),
  weight: integer("weight").notNull(),
}, (t) => [
  primaryKey({ columns: [t.userId, t.trackId] }),
  check("weight_range", sql`${t.weight} between 0 and 100`),
]);

// ---------- curriculum (global, seeded) ----------
export const tracks = pgTable("tracks", {
  id: text("id").primaryKey(),
  code: text("code").notNull(),
  name: text("name").notNull(),
  description: text("description").notNull(),
  defaultWeight: integer("default_weight").notNull(),
  color: text("color").notNull(),
  sortOrder: integer("sort_order").notNull(),
});

export const skills = pgTable("skills", {
  id: text("id").primaryKey(),
  trackId: text("track_id").notNull().references(() => tracks.id, { onDelete: "cascade" }),
  name: text("name").notNull(),
  summary: text("summary").notNull(),
  tier: integer("tier").notNull(),
  sortOrder: integer("sort_order").notNull(),
}, (t) => [index("skills_track_idx").on(t.trackId)]);

export const skillPrerequisites = pgTable("skill_prerequisites", {
  skillId: text("skill_id").notNull().references(() => skills.id, { onDelete: "cascade" }),
  prereqId: text("prereq_id").notNull().references(() => skills.id, { onDelete: "cascade" }),
}, (t) => [
  primaryKey({ columns: [t.skillId, t.prereqId] }),
  check("no_self_prereq", sql`${t.skillId} <> ${t.prereqId}`),
]);

export const lessons = pgTable("lessons", {
  id: text("id").primaryKey(), // same as skill id: one core lesson per skill
  skillId: text("skill_id").notNull().references(() => skills.id, { onDelete: "cascade" }),
  title: text("title").notNull(),
  objective: text("objective").notNull(),
  explanation: text("explanation").notNull(),
  whyItMatters: text("why_it_matters").notNull(),
  estimatedMinutes: integer("estimated_minutes").notNull(),
  exercise: text("exercise").notNull(),
  advancedChallenge: text("advanced_challenge").notNull(),
  defaultWeek: integer("default_week").notNull(),
}, (t) => [index("lessons_skill_idx").on(t.skillId), index("lessons_week_idx").on(t.defaultWeek)]);

export const resources = pgTable("resources", {
  id: text("id").primaryKey(),
  title: text("title").notNull(),
  url: text("url").notNull(),
  publisher: text("publisher").notNull(),
  description: text("description").notNull(),
  kind: text("kind").notNull(),
  trackIds: text("track_ids").array().notNull(),
});

export const lessonResources = pgTable("lesson_resources", {
  lessonId: text("lesson_id").notNull().references(() => lessons.id, { onDelete: "cascade" }),
  resourceId: text("resource_id").notNull().references(() => resources.id, { onDelete: "cascade" }),
}, (t) => [primaryKey({ columns: [t.lessonId, t.resourceId] })]);

export const questions = pgTable("questions", {
  id: serial("id").primaryKey(),
  lessonId: text("lesson_id").notNull().references(() => lessons.id, { onDelete: "cascade" }),
  skillId: text("skill_id").notNull().references(() => skills.id, { onDelete: "cascade" }),
  type: questionTypeEnum("type").notNull(),
  prompt: text("prompt").notNull(),
  code: text("code"),
  options: text("options").array(),
  answer: text("answer").notNull(),
  explanation: text("explanation").notNull(),
  sortOrder: integer("sort_order").notNull(),
  // "lesson" = end-of-lesson quiz. "drill" = Morning Drill step: a teach card plus this question, at a level 1 to 3.
  source: questionSourceEnum("source").notNull().default("lesson"),
  level: integer("level"),
  teach: text("teach"),
}, (t) => [
  index("questions_lesson_idx").on(t.lessonId),
  index("questions_skill_idx").on(t.skillId, t.source),
  check("questions_drill_level", sql`${t.source} = 'lesson' OR (${t.level} BETWEEN 1 AND 3 AND ${t.teach} IS NOT NULL)`),
]);

export const flashcards = pgTable("flashcards", {
  id: serial("id").primaryKey(),
  userId: uuid("user_id").references(() => users.id, { onDelete: "cascade" }), // null = seeded deck
  skillId: text("skill_id").references(() => skills.id, { onDelete: "set null" }),
  front: text("front").notNull(),
  back: text("back").notNull(),
  createdAt: createdAt(),
}, (t) => [index("flashcards_skill_idx").on(t.skillId), index("flashcards_user_idx").on(t.userId)]);

// ---------- career ----------
export const careerPaths = pgTable("career_paths", {
  id: serial("id").primaryKey(),
  slug: text("slug").notNull().unique(),
  name: text("name").notNull(),
  description: text("description").notNull(),
  sortOrder: integer("sort_order").notNull(),
});

export const careerPathTrackWeights = pgTable("career_path_track_weights", {
  careerPathId: integer("career_path_id").notNull().references(() => careerPaths.id, { onDelete: "cascade" }),
  trackId: text("track_id").notNull().references(() => tracks.id, { onDelete: "cascade" }),
  weight: integer("weight").notNull(),
}, (t) => [primaryKey({ columns: [t.careerPathId, t.trackId] })]);

export const careerCompetencies = pgTable("career_competencies", {
  id: serial("id").primaryKey(),
  careerPathId: integer("career_path_id").notNull().references(() => careerPaths.id, { onDelete: "cascade" }),
  name: text("name").notNull(),
  description: text("description").notNull(),
  requiredLevel: integer("required_level").notNull(),
  sortOrder: integer("sort_order").notNull(),
}, (t) => [
  index("competencies_path_idx").on(t.careerPathId),
  check("required_level_range", sql`${t.requiredLevel} between 1 and 5`),
]);

export const competencySkills = pgTable("competency_skills", {
  competencyId: integer("competency_id").notNull().references(() => careerCompetencies.id, { onDelete: "cascade" }),
  skillId: text("skill_id").notNull().references(() => skills.id, { onDelete: "cascade" }),
}, (t) => [primaryKey({ columns: [t.competencyId, t.skillId] })]);

// ---------- per-user progress ----------
export const userSkillMastery = pgTable("user_skill_mastery", {
  userId: uuid("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  skillId: text("skill_id").notNull().references(() => skills.id, { onDelete: "cascade" }),
  level: integer("level").notNull().default(0),
  evidence: text("evidence"),
  notes: text("notes"),
  lastReviewedAt: timestamp("last_reviewed_at", { withTimezone: true }),
  nextReviewAt: timestamp("next_review_at", { withTimezone: true }),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
}, (t) => [
  primaryKey({ columns: [t.userId, t.skillId] }),
  check("mastery_range", sql`${t.level} between 0 and 5`),
]);

export const lessonProgress = pgTable("lesson_progress", {
  userId: uuid("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  lessonId: text("lesson_id").notNull().references(() => lessons.id, { onDelete: "cascade" }),
  status: lessonStatusEnum("status").notNull().default("not_started"),
  quizBest: integer("quiz_best"), // percent
  exerciseDone: boolean("exercise_done").notNull().default(false),
  challengeDone: boolean("challenge_done").notNull().default(false),
  reflection: text("reflection"),
  startedAt: timestamp("started_at", { withTimezone: true }),
  completedAt: timestamp("completed_at", { withTimezone: true }),
}, (t) => [primaryKey({ columns: [t.userId, t.lessonId] }), index("lesson_progress_user_status_idx").on(t.userId, t.status)]);

export const studySessions = pgTable("study_sessions", {
  id: serial("id").primaryKey(),
  userId: uuid("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  date: date("date").notNull(),
  minutes: integer("minutes").notNull(),
  kind: taskKindEnum("kind").notNull(),
  lessonId: text("lesson_id").references(() => lessons.id, { onDelete: "set null" }),
  trackId: text("track_id").references(() => tracks.id, { onDelete: "set null" }),
  note: text("note"),
  createdAt: createdAt(),
}, (t) => [
  index("study_sessions_user_date_idx").on(t.userId, t.date),
  check("minutes_range", sql`${t.minutes} between 1 and 720`),
]);

export const assessmentAttempts = pgTable("assessment_attempts", {
  id: serial("id").primaryKey(),
  userId: uuid("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  kind: attemptKindEnum("kind").notNull(),
  lessonId: text("lesson_id").references(() => lessons.id, { onDelete: "set null" }),
  weekNumber: integer("week_number"),
  correct: integer("correct").notNull(),
  total: integer("total").notNull(),
  xp: integer("xp").notNull().default(0),
  createdAt: createdAt(),
}, (t) => [
  index("attempts_user_created_idx").on(t.userId, t.createdAt),
  check("attempt_counts", sql`${t.correct} >= 0 and ${t.total} > 0 and ${t.correct} <= ${t.total}`),
]);

// Per-question memory for the drill: Leitner-style boxes.
export const userQuestionState = pgTable("user_question_state", {
  userId: uuid("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  questionId: integer("question_id").notNull().references(() => questions.id, { onDelete: "cascade" }),
  box: integer("box").notNull().default(0),
  correctCount: integer("correct_count").notNull().default(0),
  wrongCount: integer("wrong_count").notNull().default(0),
  lastSeenAt: timestamp("last_seen_at", { withTimezone: true }).notNull().defaultNow(),
  dueAt: timestamp("due_at", { withTimezone: true }).notNull().defaultNow(),
}, (t) => [primaryKey({ columns: [t.userId, t.questionId] }), index("uqs_user_due_idx").on(t.userId, t.dueAt)]);

export const userFlashcards = pgTable("user_flashcards", {
  userId: uuid("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  flashcardId: integer("flashcard_id").notNull().references(() => flashcards.id, { onDelete: "cascade" }),
  ease: real("ease").notNull().default(2.5),
  intervalDays: integer("interval_days").notNull().default(0),
  reps: integer("reps").notNull().default(0),
  lapses: integer("lapses").notNull().default(0),
  dueAt: timestamp("due_at", { withTimezone: true }).notNull().defaultNow(),
  suspended: boolean("suspended").notNull().default(false),
  createdAt: createdAt(),
}, (t) => [primaryKey({ columns: [t.userId, t.flashcardId] }), index("user_flashcards_due_idx").on(t.userId, t.dueAt)]);

export const flashcardReviews = pgTable("flashcard_reviews", {
  id: serial("id").primaryKey(),
  userId: uuid("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  flashcardId: integer("flashcard_id").notNull().references(() => flashcards.id, { onDelete: "cascade" }),
  rating: integer("rating").notNull(), // 1 again, 2 hard, 3 good, 4 easy
  intervalBefore: integer("interval_before").notNull(),
  intervalAfter: integer("interval_after").notNull(),
  reviewedAt: createdAt(),
}, (t) => [
  index("flashcard_reviews_user_idx").on(t.userId, t.reviewedAt),
  check("rating_range", sql`${t.rating} between 1 and 4`),
]);

// ---------- planning ----------
export const weeklyPlans = pgTable("weekly_plans", {
  id: serial("id").primaryKey(),
  userId: uuid("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  weekStart: date("week_start").notNull(), // Monday
  roadmapWeek: integer("roadmap_week").notNull(),
  budgetMinutes: integer("budget_minutes").notNull(),
  objectives: text("objectives").notNull().default(""),
  workGoal: text("work_goal").notNull().default(""),
  challenge: text("challenge").notNull().default(""),
  reflection: text("reflection").notNull().default(""),
  createdAt: createdAt(),
}, (t) => [uniqueIndex("weekly_plans_user_week_idx").on(t.userId, t.weekStart)]);

export const dailyTasks = pgTable("daily_tasks", {
  id: serial("id").primaryKey(),
  userId: uuid("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  weeklyPlanId: integer("weekly_plan_id").references(() => weeklyPlans.id, { onDelete: "set null" }),
  date: date("date").notNull(),
  title: text("title").notNull(),
  kind: taskKindEnum("kind").notNull(),
  lessonId: text("lesson_id").references(() => lessons.id, { onDelete: "set null" }),
  minutes: integer("minutes").notNull(),
  status: taskStatusEnum("status").notNull().default("pending"),
  sortOrder: integer("sort_order").notNull().default(0),
  rescheduledFrom: date("rescheduled_from"),
  createdAt: createdAt(),
}, (t) => [
  index("daily_tasks_user_date_idx").on(t.userId, t.date),
  check("task_minutes_range", sql`${t.minutes} between 1 and 480`),
]);

// ---------- projects ----------
export const projects = pgTable("projects", {
  id: serial("id").primaryKey(),
  userId: uuid("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  slug: text("slug"),
  title: text("title").notNull(),
  description: text("description").notNull(),
  difficulty: difficultyEnum("difficulty").notNull(),
  learningObjectives: text("learning_objectives").array().notNull().default(sql`'{}'::text[]`),
  acceptanceCriteria: text("acceptance_criteria").array().notNull().default(sql`'{}'::text[]`),
  testingRequirements: text("testing_requirements").array().notNull().default(sql`'{}'::text[]`),
  estimatedHours: integer("estimated_hours").notNull(),
  repoUrl: text("repo_url"),
  notes: text("notes").notNull().default(""),
  status: projectStatusEnum("status").notNull().default("not_started"),
  isCustom: boolean("is_custom").notNull().default(false),
  startedAt: timestamp("started_at", { withTimezone: true }),
  completedAt: timestamp("completed_at", { withTimezone: true }),
  createdAt: createdAt(),
}, (t) => [index("projects_user_idx").on(t.userId), uniqueIndex("projects_user_slug_idx").on(t.userId, t.slug)]);

export const projectSkills = pgTable("project_skills", {
  projectId: integer("project_id").notNull().references(() => projects.id, { onDelete: "cascade" }),
  skillId: text("skill_id").notNull().references(() => skills.id, { onDelete: "cascade" }),
}, (t) => [primaryKey({ columns: [t.projectId, t.skillId] })]);

export const projectMilestones = pgTable("project_milestones", {
  id: serial("id").primaryKey(),
  projectId: integer("project_id").notNull().references(() => projects.id, { onDelete: "cascade" }),
  title: text("title").notNull(),
  done: boolean("done").notNull().default(false),
  sortOrder: integer("sort_order").notNull(),
  completedAt: timestamp("completed_at", { withTimezone: true }),
}, (t) => [index("milestones_project_idx").on(t.projectId)]);

// ---------- notes ----------
export const engineeringNotes = pgTable("engineering_notes", {
  id: serial("id").primaryKey(),
  userId: uuid("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  skillId: text("skill_id").references(() => skills.id, { onDelete: "set null" }),
  lessonId: text("lesson_id").references(() => lessons.id, { onDelete: "set null" }),
  title: text("title").notNull(),
  body: text("body").notNull(),
  createdAt: createdAt(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
}, (t) => [index("notes_user_idx").on(t.userId)]);

// ---------- Poolside lab ----------
export const promptTemplates = pgTable("prompt_templates", {
  id: serial("id").primaryKey(),
  userId: uuid("user_id").references(() => users.id, { onDelete: "cascade" }), // null = seeded
  slug: text("slug"),
  category: text("category").notNull(),
  title: text("title").notNull(),
  template: text("template").notNull(),
  instructions: text("instructions").notNull(),
  expectedOutput: text("expected_output").notNull(),
  pitfalls: text("pitfalls").array().notNull().default(sql`'{}'::text[]`),
  createdAt: createdAt(),
}, (t) => [index("prompt_templates_user_idx").on(t.userId)]);

export const userPromptStats = pgTable("user_prompt_stats", {
  userId: uuid("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  promptId: integer("prompt_id").notNull().references(() => promptTemplates.id, { onDelete: "cascade" }),
  favorite: boolean("favorite").notNull().default(false),
  useCount: integer("use_count").notNull().default(0),
  lastUsedAt: timestamp("last_used_at", { withTimezone: true }),
}, (t) => [primaryKey({ columns: [t.userId, t.promptId] })]);

export const productivityExperiments = pgTable("productivity_experiments", {
  id: serial("id").primaryKey(),
  userId: uuid("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  date: date("date").notNull(),
  category: text("category").notNull(),
  description: text("description").notNull(),
  baselineMinutes: integer("baseline_minutes").notNull(),
  baselineKind: baselineKindEnum("baseline_kind").notNull().default("estimated"),
  aiMinutes: integer("ai_minutes").notNull(),
  verificationMinutes: integer("verification_minutes").notNull().default(0),
  accuracy: integer("accuracy").notNull(), // 1-5
  lessons: text("lessons").notNull().default(""),
  wouldReuse: boolean("would_reuse").notNull().default(true),
  promptId: integer("prompt_id").references(() => promptTemplates.id, { onDelete: "set null" }),
  createdAt: createdAt(),
}, (t) => [
  index("experiments_user_idx").on(t.userId, t.date),
  check("accuracy_range", sql`${t.accuracy} between 1 and 5`),
  check("minutes_nonneg", sql`${t.baselineMinutes} >= 0 and ${t.aiMinutes} >= 0 and ${t.verificationMinutes} >= 0`),
]);

// ---------- work journal ----------
export const workAchievements = pgTable("work_achievements", {
  id: serial("id").primaryKey(),
  userId: uuid("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  date: date("date").notNull(),
  category: text("category").notNull(),
  title: text("title").notNull(),
  description: text("description").notNull().default(""),
  impact: text("impact").notNull().default(""),
  minutesSaved: integer("minutes_saved"),
  createdAt: createdAt(),
}, (t) => [index("achievements_user_date_idx").on(t.userId, t.date)]);

export const achievementSkills = pgTable("achievement_skills", {
  achievementId: integer("achievement_id").notNull().references(() => workAchievements.id, { onDelete: "cascade" }),
  skillId: text("skill_id").notNull().references(() => skills.id, { onDelete: "cascade" }),
}, (t) => [primaryKey({ columns: [t.achievementId, t.skillId] })]);

export const achievementCompetencies = pgTable("achievement_competencies", {
  achievementId: integer("achievement_id").notNull().references(() => workAchievements.id, { onDelete: "cascade" }),
  competency: text("competency").notNull(), // engineering competency tag, e.g. "ownership"
}, (t) => [primaryKey({ columns: [t.achievementId, t.competency] })]);

// ---------- resources ----------
export const resourceProgress = pgTable("resource_progress", {
  userId: uuid("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  resourceId: text("resource_id").notNull().references(() => resources.id, { onDelete: "cascade" }),
  bookmarked: boolean("bookmarked").notNull().default(false),
  status: resourceStatusEnum("status").notNull().default("none"),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
}, (t) => [primaryKey({ columns: [t.userId, t.resourceId] })]);

// ---------- activity ----------
export const activityLog = pgTable("activity_log", {
  id: serial("id").primaryKey(),
  userId: uuid("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  date: date("date").notNull(),
  type: text("type").notNull(), // lesson_complete, drill, flashcards, task, project_milestone, ...
  xp: integer("xp").notNull().default(0),
  minutes: integer("minutes").notNull().default(0),
  refId: text("ref_id"),
  label: text("label"),
  createdAt: createdAt(),
}, (t) => [index("activity_user_date_idx").on(t.userId, t.date)]);

// ---------- arcade ----------
// One row per thing that can be won once. The key makes every reward idempotent: a date for daily games and
// chests, a Monday for bosses, a brief id for industry briefs.
export const gameResults = pgTable("game_results", {
  userId: uuid("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  game: text("game").$type<"incident" | "ballpark" | "brief" | "chest" | "boss">().notNull(),
  key: text("key").notNull(),
  date: date("date").notNull(),
  refId: text("ref_id"), // incident case id, boss id
  score: integer("score").notNull().default(0), // incident: stars, ballpark: points
  xp: integer("xp").notNull().default(0),
  createdAt: createdAt(),
}, (t) => [primaryKey({ columns: [t.userId, t.game, t.key] })]);
