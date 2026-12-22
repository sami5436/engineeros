// Shapes for seeded curriculum content. The seed script turns these into rows.

export type TrackId =
  | "cpp"
  | "rtos"
  | "linux"
  | "aiprod"
  | "gpu"
  | "robotics"
  | "fde"
  | "pro";

export interface TrackSeed {
  id: TrackId;
  code: string; // A..H
  name: string;
  description: string;
  defaultWeight: number; // percent, all tracks sum to 100
  color: string; // css color token used in charts
}

export interface SkillSeed {
  id: string; // kebab-case, globally unique
  trackId: TrackId;
  name: string;
  summary: string;
  tier: number; // depth in the skill tree, 0 = foundation
  prereqs: string[]; // skill ids
}

export type QuestionType = "mcq" | "truefalse" | "fill" | "output";

export interface QuestionSeed {
  type: QuestionType;
  prompt: string;
  // Optional code shown under the prompt (for "output" and some mcq).
  code?: string;
  // mcq/output: 3-4 options. truefalse: omit (UI shows True/False).
  options?: string[];
  // mcq/output: exact option text. truefalse: "true" | "false".
  // fill: the expected answer; alternates separated by "|" (case-insensitive match).
  answer: string;
  explanation: string;
}

export interface FlashcardSeed {
  front: string;
  back: string;
}

export interface LessonSeed {
  skillId: string; // must exist in skills.ts
  title: string;
  objective: string; // one sentence, starts with a verb
  explanation: string; // markdown, 150-300 words, accurate
  whyItMatters: string; // 1-3 sentences tied to real engineering work
  estimatedMinutes: 15 | 30 | 45 | 60;
  exercise: string; // markdown, concrete coding or hands-on task with a clear done condition
  advancedChallenge: string; // markdown, optional stretch goal
  resourceIds: string[]; // ids from resources.ts ONLY
  questions: QuestionSeed[]; // exactly 4
  flashcards: FlashcardSeed[]; // exactly 3
}

export interface ResourceSeed {
  id: string;
  title: string;
  url: string;
  publisher: string;
  description: string;
  kind: "docs" | "book" | "course" | "tool" | "reference" | "guide";
  trackIds: TrackId[];
}

export interface ProjectSeed {
  slug: string;
  title: string;
  description: string;
  difficulty: "beginner" | "intermediate" | "advanced";
  skillIds: string[]; // ids from skills.ts
  learningObjectives: string[];
  milestones: string[]; // 4-6, ordered
  acceptanceCriteria: string[];
  testingRequirements: string[];
  estimatedHours: number;
}

export interface PromptTemplateSeed {
  slug: string;
  category:
    | "investigation"
    | "architecture"
    | "planning"
    | "debugging"
    | "review"
    | "testing"
    | "refactoring"
    | "documentation"
    | "automation"
    | "learning"
    | "pr";
  title: string;
  // Uses {{placeholder}} tokens. Must never ask to paste secrets or credentials.
  template: string;
  instructions: string;
  expectedOutput: string;
  pitfalls: string[];
}

export interface CareerCompetencySeed {
  name: string;
  description: string;
  skillIds: string[]; // skills that count as evidence for this competency
  requiredLevel: 1 | 2 | 3 | 4 | 5; // mastery level expected for this role
}

export interface CareerPathSeed {
  slug: string;
  name: string;
  description: string;
  // Track weight overrides (percent, sum 100) applied when this path is the primary target.
  trackWeights: Record<TrackId, number>;
  competencies: CareerCompetencySeed[]; // 8-12
}

// ---------- Morning Drill: teach-first units ----------
// One unit per skill, 3 levels, 4 steps per level. Each step teaches one idea from zero, then checks it.
export interface DrillStepSeed {
  // 40 to 110 words of markdown. Teaches exactly one idea. May include one fenced code block (max 12 lines).
  teach: string;
  // Answerable from this card plus earlier cards in the unit. `explanation` says why, and why the tempting wrong answer is wrong.
  question: QuestionSeed;
}

export interface DrillUnitSeed {
  skillId: string;
  // [Basics: assumes zero knowledge, Using it: real APIs, syntax and commands, Deeper: pitfalls, trade-offs, debugging]
  levels: [DrillStepSeed[], DrillStepSeed[], DrillStepSeed[]];
}

export const DRILL_LEVEL_NAMES = ["Basics", "Using it", "Deeper"] as const;
export const DRILL_STEPS_PER_LEVEL = 4;
