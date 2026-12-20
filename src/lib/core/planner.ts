// Deterministic daily and weekly planning. No LLM involved.
import { addDays, type ISODate, weekDates, weekday } from "./dates";

export type SessionLength = 15 | 30 | 60 | 120;
export const SESSION_LENGTHS: SessionLength[] = [15, 30, 60, 120];

export type AgendaKind = "drill" | "flashcards" | "lesson" | "exercise" | "review" | "assessment" | "project" | "custom";

export interface AgendaItem {
  kind: AgendaKind;
  title: string;
  minutes: number;
  reason: string;
  lessonId?: string;
  skillId?: string;
  taskId?: number;
}

export interface LessonCandidate {
  lessonId: string;
  skillId: string;
  title: string;
  trackName: string;
  estimatedMinutes: number;
  inProgress: boolean;
  quizPassed: boolean;
  exerciseDone: boolean;
}

export interface ScheduledTask {
  id: number;
  title: string;
  kind: AgendaKind;
  minutes: number;
  lessonId: string | null;
}

export interface DayPlanInput {
  sessionMinutes: SessionLength;
  busy: boolean;
  drillDoneToday: boolean;
  dueFlashcards: number;
  /** Pending tasks the weekly planner put on today, in order. */
  scheduledTasks: ScheduledTask[];
  /** Next unfinished lessons from the current roadmap week (prereqs satisfied), in order. */
  nextLessons: LessonCandidate[];
  /** Skills that need revision, weakest first. */
  revisionSkills: { skillId: string; name: string; reason: string }[];
}

export const DRILL_MINUTES = 5;
const flashcardMinutes = (due: number) => Math.min(10, Math.max(3, Math.ceil(due * 0.4)));

export function planDay(input: DayPlanInput): AgendaItem[] {
  const budget = input.busy ? 15 : input.sessionMinutes;
  const items: AgendaItem[] = [];
  let left = budget;
  const add = (item: AgendaItem) => {
    items.push(item);
    left -= item.minutes;
  };

  if (!input.drillDoneToday) {
    add({ kind: "drill", title: "Morning drill", minutes: DRILL_MINUTES, reason: "Daily warm-up: new questions plus spaced review." });
  }

  if (input.dueFlashcards > 0 && left > 0) {
    const m = Math.min(left, input.busy ? 5 : budget <= 15 ? 3 : flashcardMinutes(input.dueFlashcards));
    add({ kind: "flashcards", title: `Review ${input.dueFlashcards} due flashcard${input.dueFlashcards === 1 ? "" : "s"}`, minutes: m, reason: "Reviews are due today; skipping them costs more later." });
  }

  if (input.busy) {
    // One short but meaningful item: weakest revision topic, else the next lesson's quiz.
    if (left >= 5) {
      const rev = input.revisionSkills[0];
      if (rev) add({ kind: "review", title: `Quick check: ${rev.name}`, minutes: Math.min(left, 5), reason: rev.reason, skillId: rev.skillId });
      else if (input.nextLessons[0]) {
        const l = input.nextLessons[0];
        add({ kind: "lesson", title: `Read: ${l.title}`, minutes: Math.min(left, 10), reason: "Busy day: read the explanation now, do the exercise later.", lessonId: l.lessonId, skillId: l.skillId });
      }
    }
    return items;
  }

  // Planner-scheduled work wins, then roadmap order.
  const usedLessons = new Set<string>();
  for (const t of input.scheduledTasks) {
    if (left <= 0) break;
    if (t.kind === "drill" || t.kind === "flashcards") continue;
    if (t.minutes > left && items.some((i) => i.kind !== "drill" && i.kind !== "flashcards")) continue;
    add({ kind: t.kind, title: t.title, minutes: Math.min(t.minutes, Math.max(left, 10)), reason: "Scheduled in your weekly plan.", lessonId: t.lessonId ?? undefined, taskId: t.id });
    if (t.lessonId) usedLessons.add(t.lessonId);
  }

  for (const l of input.nextLessons) {
    if (left < 5) break;
    if (usedLessons.has(l.lessonId)) continue;
    const firstMain = !items.some((i) => i.kind === "lesson" || i.kind === "exercise");
    if (l.quizPassed && !l.exerciseDone) {
      const m = Math.min(left, l.estimatedMinutes);
      add({ kind: "exercise", title: `Exercise: ${l.title}`, minutes: m, reason: "You passed the quiz; the exercise is what earns 'can implement'.", lessonId: l.lessonId, skillId: l.skillId });
      continue;
    }
    if (l.estimatedMinutes <= left || firstMain) {
      const m = Math.min(left, l.estimatedMinutes);
      add({
        kind: "lesson",
        title: l.title,
        minutes: m,
        reason: l.inProgress ? "You started this; finish it first." : `Next in your roadmap (${l.trackName}).`,
        lessonId: l.lessonId,
        skillId: l.skillId,
      });
    }
  }

  const rev = input.revisionSkills.find((r) => !items.some((i) => i.skillId === r.skillId));
  if (rev && left >= 10) {
    add({ kind: "review", title: `Revise: ${rev.name}`, minutes: Math.min(15, left), reason: rev.reason, skillId: rev.skillId });
  }
  return items;
}

// ---------- weekly planning ----------

export interface WeekLesson {
  lessonId: string;
  title: string;
  estimatedMinutes: number;
  done: boolean;
}

export interface PlannedTask {
  date: ISODate;
  title: string;
  kind: AgendaKind;
  minutes: number;
  lessonId: string | null;
  sortOrder: number;
}

export interface WeekPlanInput {
  monday: ISODate;
  budgetMinutes: number;
  studyDays: number[]; // 0=Sun..6=Sat
  lessons: WeekLesson[];
  revisitSkills: { name: string; lessonId: string }[]; // from earlier weeks
  project: { title: string } | null;
  milestone: boolean;
  /** Days before this date are skipped (already over). */
  fromDate?: ISODate;
}

/**
 * Spreads a week's work over the chosen study days. Daily drill time is reserved
 * from the budget first, then lessons and their exercises in roadmap order,
 * a mid-week revisit, a project block, and the weekly assessment on the last day.
 */
export function planWeek(input: WeekPlanInput): PlannedTask[] {
  const from = input.fromDate ?? input.monday;
  const remaining = weekDates(input.monday).filter((d) => d >= from);
  let days = remaining.filter((d) => input.studyDays.includes(weekday(d)));
  // No study days left this week but days remain: use what is left rather than plan into the past.
  if (days.length === 0 && input.studyDays.length > 0) days = remaining;
  if (days.length === 0) return [];
  const drillReserve = days.length * DRILL_MINUTES;
  const workBudget = Math.max(30, input.budgetMinutes - drillReserve);
  const perDay = workBudget / days.length;

  const queue: Omit<PlannedTask, "date" | "sortOrder">[] = [];
  for (const l of input.lessons.filter((l) => !l.done)) {
    queue.push({ title: l.title, kind: "lesson", minutes: l.estimatedMinutes, lessonId: l.lessonId });
    queue.push({ title: `Exercise: ${l.title}`, kind: "exercise", minutes: Math.max(15, Math.round(l.estimatedMinutes * 0.75)), lessonId: l.lessonId });
  }
  const revisits = input.revisitSkills.slice(0, input.milestone ? 4 : 1);
  const mid = Math.ceil(queue.length / 2);
  queue.splice(mid, 0, ...revisits.map((r) => ({ title: `Revisit: ${r.name}`, kind: "review" as const, minutes: 15, lessonId: r.lessonId })));
  if (input.project) {
    queue.push({ title: `Project: ${input.project.title}`, kind: "project", minutes: input.milestone ? 90 : 45, lessonId: null });
  }
  const assessment = { title: input.milestone ? "Quarterly milestone assessment" : "Weekly assessment", kind: "assessment" as const, minutes: 20, lessonId: null };

  const tasks: PlannedTask[] = [];
  const load = new Map<ISODate, number>(days.map((d) => [d, 0]));
  let di = 0;
  for (const item of queue) {
    // advance to a day with room; the last day absorbs overflow
    while (di < days.length - 1 && load.get(days[di])! + item.minutes > perDay * 1.15 && load.get(days[di])! > 0) di++;
    const date = days[di];
    tasks.push({ ...item, date, sortOrder: tasks.filter((t) => t.date === date).length });
    load.set(date, load.get(date)! + item.minutes);
  }
  const last = days[days.length - 1];
  tasks.push({ ...assessment, date: last, sortOrder: tasks.filter((t) => t.date === last).length });

  // Trim to budget: drop trailing project/revisit time before lessons if overbooked.
  return tasks;
}

export interface RescheduleTask {
  id: number;
  date: ISODate;
  status: "pending" | "done" | "skipped";
}

/** Pending tasks from past days move to today (or the next study day). Returns id -> new date. */
export function rescheduleOverdue(tasks: RescheduleTask[], today: ISODate, studyDays: number[]): Map<number, ISODate> {
  const moves = new Map<number, ISODate>();
  let target = today;
  if (studyDays.length > 0) {
    for (let i = 0; i < 7 && !studyDays.includes(weekday(target)); i++) target = addDays(target, 1);
  }
  for (const t of tasks) {
    if (t.status === "pending" && t.date < today) moves.set(t.id, target);
  }
  return moves;
}
