"use client";

import { BookOpen, Flame, Loader2, RotateCcw, Target, X, Zap } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState, useTransition } from "react";
import { toast } from "sonner";
import { checkAnswer, finishDrill } from "@/app/actions/learning";
import { Markdown } from "@/components/common/markdown";
import { type ClientQuestion, type Feedback, QuestionView } from "@/components/learn/question";
import { NextChallenge } from "@/components/game/next-challenge";
import { XpResult } from "@/components/game/xp-result";
import { RecallView } from "./recall-view";
import { Button, buttonVariants } from "@/components/ui/button";
import { DRILL_LEVEL_NAMES } from "@/content/types";
import type { ChallengeId } from "@/lib/core/daily-run";
import { cn } from "@/lib/utils";

export interface DrillItem {
  kind: "learn" | "review" | "retry"; // learn: teach card first. review: question first. retry: missed item, card again.
  recall: boolean; // options hidden: answer from memory, then grade yourself
  teach: string | null;
  q: ClientQuestion;
}

interface Props {
  items: DrillItem[];
  nodeSkillId: string | null;
  level: 1 | 2 | 3 | null;
  stepIds: number[];
  title: string;
  subtitle: string;
  xpToday: number;
  xpGoal: number;
  streak: number;
  streakActiveToday: boolean;
  challengesDone: ChallengeId[];
}

type Result = Awaited<ReturnType<typeof finishDrill>>;

export function DrillRunner({ items, nodeSkillId, level, stepIds, title, subtitle, xpToday, xpGoal, streak, streakActiveToday, challengesDone }: Props) {
  const router = useRouter();
  const startedAt = useRef(0);
  useEffect(() => {
    startedAt.current = Date.now();
  }, []);
  // Saving refreshes the props, which then describe the next level. The summary needs the values from this run.
  const [xpAtStart] = useState(xpToday);
  const [ran] = useState({ title, nodeSkillId });
  const [nextRun, setNextRun] = useState(0);
  const [streakAtStart] = useState({ streak, streakActiveToday });
  const [queue, setQueue] = useState<DrillItem[]>(items);
  const [pos, setPos] = useState(0);
  const [phase, setPhase] = useState<"teach" | "question">(() => (items[0] && items[0].kind !== "review" && items[0].teach ? "teach" : "question"));
  const [value, setValue] = useState("");
  const [feedback, setFeedback] = useState<Feedback | null>(null);
  const [graded, setGraded] = useState(false);
  const [showCard, setShowCard] = useState(() => needsCard(items[0]));
  const [firstTries, setFirstTries] = useState<{ questionId: number; answer: string }[]>([]);
  const [combo, setCombo] = useState(0);
  const [result, setResult] = useState<Result | null>(null);
  const [checking, startCheck] = useTransition();
  const [finishing, startFinish] = useTransition();

  const item = queue[pos];
  const needsGrade = Boolean(item?.recall && feedback && !graded);
  const progress = Math.min(1, (pos + (feedback ? 1 : phase === "question" ? 0.5 : 0)) / Math.max(1, queue.length));

  const finish = useCallback(
    (tries: typeof firstTries) =>
      startFinish(async () => {
        try {
          const seconds = Math.round((Date.now() - startedAt.current) / 1000);
          const r = await finishDrill(tries, nodeSkillId, level, stepIds, seconds);
          setNextRun(Date.now());
          setResult(r);
          router.refresh();
        } catch {
          toast.error("Could not save the drill. Your answers are still here. Press Finish to try again.");
        }
      }),
    [nodeSkillId, level, stepIds, router],
  );

  const advance = useCallback(
    (q: DrillItem[], tries: typeof firstTries) => {
      if (pos + 1 >= q.length) {
        // Keep the answered question on screen: if the save fails, Finish stays there to retry.
        finish(tries);
        return;
      }
      const n = q[pos + 1];
      setFeedback(null);
      setGraded(false);
      setValue("");
      setShowCard(needsCard(n));
      setPhase(n.kind !== "review" && n.teach ? "teach" : "question");
      setPos(pos + 1);
    },
    [pos, finish],
  );

  /** Counts a first try, and queues a missed question to come back once. */
  const record = useCallback(
    (correct: boolean, answer: string) => {
      if (item.kind === "retry") return { q: queue, tries: firstTries };
      const tries = [...firstTries, { questionId: item.q.id, answer }];
      const q = correct ? queue : [...queue, { ...item, kind: "retry" as const }];
      setFirstTries(tries);
      setQueue(q);
      setCombo((c) => (correct ? c + 1 : 0));
      return { q, tries };
    },
    [item, queue, firstTries],
  );

  const grade = useCallback(
    (knewIt: boolean) => {
      if (!needsGrade || !feedback) return;
      setGraded(true);
      setFeedback({ ...feedback, correct: knewIt });
      const { q, tries } = record(knewIt, knewIt ? feedback.answer : "");
      advance(q, tries);
    },
    [needsGrade, feedback, record, advance],
  );

  const inFlight = useRef(false);
  const check = useCallback(() => {
    if (!item || phase !== "question" || feedback || inFlight.current) return;
    if (!value.trim() && !item.recall) return;
    inFlight.current = true;
    startCheck(async () => {
      try {
        const fb = await checkAnswer(item.q.id, value);
        if (!item.recall) {
          setFeedback(fb);
          record(fb.correct, value);
        } else if (value.trim()) {
          setFeedback(fb);
        } else {
          // Left blank is a miss, so there is nothing to grade.
          setFeedback({ ...fb, correct: false });
          setGraded(true);
          record(false, "");
        }
      } catch {
        toast.error("Could not check that answer.");
      } finally {
        inFlight.current = false;
      }
    });
  }, [item, phase, feedback, value, record]);

  const next = useCallback(() => {
    if (phase === "teach") {
      setPhase("question");
      return;
    }
    if (!feedback || needsGrade) return;
    advance(queue, firstTries);
  }, [phase, feedback, needsGrade, advance, queue, firstTries]);

  // Keyboard: 1-4 pick an option, Enter continues or checks. After a recall, 1 is missed and 2 is got it.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (result || !item || finishing) return;
      if (needsGrade) {
        if (e.key === "1" || e.key === "2") grade(e.key === "2");
        return;
      }
      if (e.key === "Enter" && !e.shiftKey) {
        e.preventDefault();
        if (phase === "teach" || feedback) next();
        else check();
        return;
      }
      if ((e.target as HTMLElement).tagName === "INPUT" || item.recall || feedback || phase === "teach") return;
      const opts = item.q.type === "truefalse" ? ["true", "false"] : (item.q.options ?? []);
      const n = Number(e.key);
      if (n >= 1 && n <= opts.length) setValue(opts[n - 1]);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [item, phase, feedback, needsGrade, grade, next, check, result, finishing]);

  if (items.length === 0) {
    return (
      <div className="mx-auto max-w-md py-16 text-center">
        <p className="text-sm font-medium">{nodeSkillId ? "Nothing to practice here yet." : "Nothing is due for review."}</p>
        <p className="mt-1 text-sm text-muted-foreground">{nodeSkillId ? "This unit has no questions yet." : "Review fills up as you pass levels on the path."}</p>
        <Link href="/drill" className={cn(buttonVariants({ variant: "outline" }), "mt-4")}>Back to path</Link>
      </div>
    );
  }

  if (result) return <Summary result={result} title={ran.title} xpAtStart={xpAtStart} xpGoal={xpGoal} streakAtStart={streakAtStart} nodeSkillId={ran.nodeSkillId} nextRun={nextRun} challengesDone={challengesDone} />;

  const isTeach = phase === "teach";
  return (
    <div className="mx-auto flex min-h-[calc(100dvh-8rem)] max-w-xl flex-col">
      <div className="flex items-center gap-3">
        <Link href="/drill" aria-label="Quit drill" className={buttonVariants({ variant: "ghost", size: "icon-sm" })}>
          <X />
        </Link>
        <div className="h-2.5 flex-1 overflow-hidden rounded-full bg-muted" role="progressbar" aria-valuenow={Math.round(progress * 100)} aria-valuemin={0} aria-valuemax={100}>
          <div className="h-full rounded-full bg-primary transition-[width] duration-500" style={{ width: `${progress * 100}%` }} />
        </div>
        <span className={cn("flex w-10 items-center justify-end gap-1 text-xs tabular", combo >= 3 ? "text-primary" : "text-muted-foreground")}>
          {combo >= 2 && <><Flame className="size-3.5" />{combo}</>}
        </span>
      </div>
      <div className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted-foreground">
        <span className="font-medium text-foreground">{title}</span>
        <span>{subtitle}</span>
        {item.kind === "review" && nodeSkillId && <span className="rounded bg-muted px-1.5 py-0.5">From earlier</span>}
        {item.kind === "retry" && <span className="rounded bg-muted px-1.5 py-0.5">One more try</span>}
      </div>

      <div className="flex-1 py-6 sm:py-8" key={`${pos}-${phase}`}>
        <div className="animate-in fade-in slide-in-from-right-2 duration-200">
          {isTeach ? (
            <div className="rounded-xl border bg-card p-4 sm:p-5">
              <div className="mb-3 flex items-center gap-1.5 text-xs font-medium text-primary"><BookOpen className="size-3.5" /> {item.kind === "retry" ? "Read it once more" : "New idea"}</div>
              <Markdown className="text-[15px] leading-relaxed">{item.teach!}</Markdown>
            </div>
          ) : (
            <>
              {item.recall ? (
                <RecallView q={item.q} value={value} onChange={setValue} feedback={feedback} />
              ) : (
                <QuestionView q={item.q} value={value} onChange={setValue} feedback={feedback} autoFocus />
              )}
              {item.teach && (
                <div className="mt-3">
                  <button type="button" aria-expanded={showCard} onClick={() => setShowCard((v) => !v)} className="flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground">
                    <BookOpen className="size-3.5" /> {showCard ? "Hide the card" : "Reread the card"}
                  </button>
                  {showCard && <Markdown className="mt-2 rounded-lg border bg-card p-3 text-sm">{item.teach}</Markdown>}
                </div>
              )}
            </>
          )}
        </div>
      </div>

      <div className={cn("sticky bottom-0 -mx-4 border-t px-4 py-3 md:mx-0 md:rounded-lg md:border", feedback && !needsGrade ? (feedback.correct ? "bg-success/10" : "bg-destructive/10") : "bg-background")}>
        <div className="flex items-center gap-3">
          <span className="text-sm font-medium">
            {isTeach ? <span className="text-xs font-normal text-muted-foreground">Read it, then continue</span> : needsGrade ? "Did you have the key idea?" : feedback ? (feedback.correct ? "Nice." : "Not quite. It comes back once at the end.") : <span className="hidden text-xs font-normal text-muted-foreground sm:inline">{item.recall ? "Enter to compare" : "Enter to check · 1-4 to pick"}</span>}
          </span>
          {needsGrade ? (
            <div className="ml-auto flex gap-2">
              <Button variant="outline" onClick={() => grade(false)}>Missed it</Button>
              <Button onClick={() => grade(true)}>Got it</Button>
            </div>
          ) : isTeach || feedback ? (
            <Button className="ml-auto min-w-28" onClick={next} disabled={finishing}>
              {finishing && <Loader2 className="animate-spin" />} {!isTeach && pos + 1 >= queue.length ? "Finish" : "Continue"}
            </Button>
          ) : (
            <Button className="ml-auto min-w-28" onClick={check} disabled={(!value.trim() && !item.recall) || checking}>
              {checking && <Loader2 className="animate-spin" />} {!item.recall ? "Check" : value.trim() ? "Compare" : "I don't know"}
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}

/** Some questions point back at their card ("the loop above"), so those open with it showing. */
function needsCard(item: DrillItem | undefined) {
  return Boolean(item?.teach && /\babove\b/i.test(item.q.prompt));
}

function Summary({ result, title, xpAtStart, xpGoal, streakAtStart, nodeSkillId, nextRun, challengesDone }: { result: Result; title: string; xpAtStart: number; xpGoal: number; streakAtStart: { streak: number; streakActiveToday: boolean }; nodeSkillId: string | null; nextRun: number; challengesDone: ChallengeId[] }) {
  const pct = Math.round((100 * result.correct) / result.total);
  const xpNow = xpAtStart + result.xp;
  const lr = result.levelResult;
  const heading = !lr ? "Drill complete" : lr.passed ? (lr.level === 3 ? "Unit complete" : `Level ${lr.level} passed`) : "Not passed yet";
  const detail = !lr
    ? title
    : lr.passed
      ? lr.level === 3
        ? `${title} is done. The next unit on your path is open.`
        : `${title}: ${DRILL_LEVEL_NAMES[lr.level - 1]} done. Next up: Level ${lr.level + 1}, ${DRILL_LEVEL_NAMES[lr.level]}.`
      : `${lr.correct} of ${lr.total} new steps right on the first try. You need ${Math.ceil(lr.total * 0.75)} to move on. Your place is saved.`;
  return (
    <div className="mx-auto flex max-w-md flex-col items-center py-10 text-center">
      <div className={cn("grid size-16 place-items-center rounded-full", lr && !lr.passed ? "bg-muted" : "bg-primary/15")}>
        {lr && !lr.passed ? <RotateCcw className="size-7 text-muted-foreground" /> : <Zap className="size-7 text-primary" />}
      </div>
      <h1 className="mt-4 text-xl font-semibold">{heading}</h1>
      <p className="mt-1 text-sm text-muted-foreground">{detail}</p>
      <div className="mt-6 grid w-full grid-cols-3 gap-2">
        <Tile label="XP earned" value={`+${result.xp}`} />
        <Tile label="Accuracy" value={`${pct}%`} />
        <Tile label="Streak" value={`${streakAtStart.streakActiveToday ? streakAtStart.streak : streakAtStart.streak + 1}d`} icon={<Flame className="size-3.5 text-primary" />} />
      </div>
      <div className="mt-4 w-full"><XpResult before={result.totalXpBefore} gained={result.xp} /></div>
      <div className="mt-2 w-full rounded-lg border bg-card p-3 text-left">
        <div className="mb-1.5 flex items-center justify-between text-xs">
          <span className="flex items-center gap-1.5 text-muted-foreground"><Target className="size-3.5" /> Daily goal</span>
          <span className="tabular">{Math.min(xpNow, xpGoal)}/{xpGoal} XP</span>
        </div>
        <div className="h-2 overflow-hidden rounded-full bg-muted">
          <div className="h-full rounded-full bg-primary transition-[width] duration-700" style={{ width: `${Math.min(100, (100 * xpNow) / xpGoal)}%` }} />
        </div>
        {xpNow >= xpGoal && <p className="mt-2 text-xs text-success">Daily goal reached.</p>}
      </div>
      <NextChallenge done={challengesDone} finished="drill" moreHref={`/drill/session?run=${nextRun}`} autoFocus className="mt-6" />
      <div className="mt-2 flex w-full gap-2">
        <Link href="/drill" className={cn(buttonVariants({ variant: "outline" }), "flex-1")}>Path</Link>
        {lr ? (
          <Link href={`/drill/session?run=${nextRun}`} className={cn(buttonVariants({ variant: "outline" }), "flex-1")}>{lr.passed ? "Next level" : "Try again"}</Link>
        ) : (
          <Link href="/today" className={cn(buttonVariants({ variant: "outline" }), "flex-1")}>Plan for today</Link>
        )}
      </div>
      {nodeSkillId && <Link href={`/learn/${nodeSkillId}`} className="mt-3 text-xs text-muted-foreground hover:text-foreground">Open the full lesson</Link>}
    </div>
  );
}

function Tile({ label, value, icon }: { label: string; value: string; icon?: React.ReactNode }) {
  return (
    <div className="rounded-lg border bg-card px-2 py-3">
      <div className="flex items-center justify-center gap-1 text-lg font-semibold tabular">{icon}{value}</div>
      <div className="text-[11px] text-muted-foreground">{label}</div>
    </div>
  );
}
