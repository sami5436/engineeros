"use client";

import { Flame, Loader2, Target, X, Zap } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState, useTransition } from "react";
import { toast } from "sonner";
import { checkAnswer, finishDrill } from "@/app/actions/learning";
import { type ClientQuestion, type Feedback, QuestionView } from "@/components/learn/question";
import { Button, buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

interface Props {
  questions: ClientQuestion[];
  nodeSkillId: string | null;
  title: string;
  xpToday: number;
  xpGoal: number;
  streak: number;
  streakActiveToday: boolean;
}

interface QueueItem {
  q: ClientQuestion;
  retry: boolean; // missed questions come back once at the end; only first tries are scored
}

export function DrillRunner({ questions, nodeSkillId, title, xpToday, xpGoal, streak, streakActiveToday }: Props) {
  const router = useRouter();
  const startedAt = useRef(0);
  useEffect(() => {
    startedAt.current = Date.now();
  }, []);
  const [xpAtStart] = useState(xpToday); // props refresh after saving; keep the pre-drill value
  const [streakAtStart] = useState({ streak, streakActiveToday });
  const [queue, setQueue] = useState<QueueItem[]>(() => questions.map((q) => ({ q, retry: false })));
  const [pos, setPos] = useState(0);
  const [value, setValue] = useState("");
  const [feedback, setFeedback] = useState<Feedback | null>(null);
  const [firstTries, setFirstTries] = useState<{ questionId: number; answer: string; correct: boolean }[]>([]);
  const [combo, setCombo] = useState(0);
  const [result, setResult] = useState<{ correct: number; total: number; xp: number } | null>(null);
  const [checking, startCheck] = useTransition();
  const [finishing, startFinish] = useTransition();

  const item = queue[pos];
  const progress = Math.min(1, firstTries.length / Math.max(1, questions.length));

  const finish = useCallback(
    (tries: typeof firstTries) =>
      startFinish(async () => {
        try {
          const seconds = Math.round((Date.now() - startedAt.current) / 1000);
          const r = await finishDrill(tries.map(({ questionId, answer }) => ({ questionId, answer })), nodeSkillId, seconds);
          setResult(r);
          router.refresh();
        } catch {
          toast.error("Could not save the drill. Check your connection and try again.");
        }
      }),
    [nodeSkillId, router],
  );

  const inFlight = useRef(false);
  const check = useCallback(() => {
    if (!item || feedback || !value.trim() || inFlight.current) return;
    inFlight.current = true;
    startCheck(async () => {
      try {
        const fb = await checkAnswer(item.q.id, value);
        setFeedback(fb);
        if (!item.retry) {
          setFirstTries((t) => [...t, { questionId: item.q.id, answer: value, correct: fb.correct }]);
          setCombo((c) => (fb.correct ? c + 1 : 0));
          if (!fb.correct) setQueue((qq) => [...qq, { q: item.q, retry: true }]);
        }
      } catch {
        toast.error("Could not check that answer.");
      } finally {
        inFlight.current = false;
      }
    });
  }, [item, feedback, value]);

  const next = useCallback(() => {
    if (!feedback) return;
    setFeedback(null);
    setValue("");
    if (pos + 1 >= queue.length) {
      finish(firstTries);
    } else {
      setPos((p) => p + 1);
    }
  }, [feedback, pos, queue.length, finish, firstTries]);

  // Keyboard: 1-4 pick an option, Enter checks or continues.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (result || !item) return;
      const target = e.target as HTMLElement;
      if (e.key === "Enter") {
        e.preventDefault();
        if (feedback) next();
        else check();
        return;
      }
      if (target.tagName === "INPUT" || feedback) return;
      const opts = item.q.type === "truefalse" ? ["true", "false"] : (item.q.options ?? []);
      const n = Number(e.key);
      if (n >= 1 && n <= opts.length) setValue(opts[n - 1]);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [item, feedback, next, check, result]);

  if (questions.length === 0) {
    return (
      <div className="mx-auto max-w-xl py-16 text-center">
        <p className="text-sm text-muted-foreground">No questions available yet for this drill.</p>
        <Link href="/drill" className={cn(buttonVariants({ variant: "outline" }), "mt-4")}>Back to path</Link>
      </div>
    );
  }

  if (result) {
    const pct = Math.round((100 * result.correct) / result.total);
    const xpNow = xpAtStart + result.xp;
    const goalHit = xpNow >= xpGoal;
    return (
      <div className="mx-auto flex max-w-md flex-col items-center py-10 text-center">
        <div className="grid size-16 place-items-center rounded-full bg-primary/15">
          <Zap className="size-7 text-primary" />
        </div>
        <h1 className="mt-4 text-xl font-semibold">{pct === 100 ? "Perfect drill" : pct >= 80 ? "Node passed" : "Drill complete"}</h1>
        <p className="mt-1 text-sm text-muted-foreground">{title}</p>
        <div className="mt-6 grid w-full grid-cols-3 gap-2">
          <Tile label="XP earned" value={`+${result.xp}`} />
          <Tile label="Accuracy" value={`${pct}%`} />
          <Tile label="Streak" value={`${streakAtStart.streakActiveToday ? streakAtStart.streak : streakAtStart.streak + 1}d`} icon={<Flame className="size-3.5 text-primary" />} />
        </div>
        <div className="mt-4 w-full rounded-lg border bg-card p-3 text-left">
          <div className="mb-1.5 flex items-center justify-between text-xs">
            <span className="flex items-center gap-1.5 text-muted-foreground"><Target className="size-3.5" /> Daily goal</span>
            <span className="tabular">{Math.min(xpNow, xpGoal)}/{xpGoal} XP</span>
          </div>
          <div className="h-2 overflow-hidden rounded-full bg-muted">
            <div className="h-full rounded-full bg-primary transition-[width] duration-700" style={{ width: `${Math.min(100, (100 * xpNow) / xpGoal)}%` }} />
          </div>
          {goalHit && <p className="mt-2 text-xs text-success">Daily goal reached.</p>}
        </div>
        {pct < 80 && nodeSkillId && <p className="mt-4 text-xs text-muted-foreground">80% passes a node. Read the lesson, then try again.</p>}
        <div className="mt-6 flex w-full gap-2">
          <Link href="/drill" className={cn(buttonVariants({ variant: "outline" }), "flex-1")}>Path</Link>
          <Link href="/today" className={cn(buttonVariants(), "flex-1")}>Continue to Today</Link>
        </div>
        {nodeSkillId && (
          <Link href={`/learn/${nodeSkillId}`} className="mt-3 text-xs text-muted-foreground hover:text-foreground">Open the full lesson</Link>
        )}
      </div>
    );
  }

  return (
    <div className="mx-auto flex min-h-[calc(100vh-8rem)] max-w-xl flex-col">
      <div className="flex items-center gap-3">
        <Link href="/drill" aria-label="Quit drill" className={buttonVariants({ variant: "ghost", size: "icon-sm" })}>
          <X />
        </Link>
        <div className="h-2.5 flex-1 overflow-hidden rounded-full bg-muted" role="progressbar" aria-valuenow={Math.round(progress * 100)} aria-valuemin={0} aria-valuemax={100}>
          <div className="h-full rounded-full bg-primary transition-[width] duration-500" style={{ width: `${progress * 100}%` }} />
        </div>
        <span className={cn("flex w-12 items-center justify-end gap-1 text-xs tabular", combo >= 3 ? "text-primary" : "text-muted-foreground")}>
          {combo >= 2 && <><Flame className="size-3.5" />{combo}</>}
        </span>
      </div>
      <div className="mt-2 text-xs text-muted-foreground">
        {title}
        {item?.retry && <span className="ml-2 rounded bg-muted px-1.5 py-0.5">Second try</span>}
      </div>

      <div className="flex-1 py-8" key={`${pos}-${item?.q.id}`}>
        {item && (
          <div className="animate-in fade-in slide-in-from-right-2 duration-200">
            <QuestionView q={item.q} value={value} onChange={setValue} feedback={feedback} autoFocus />
          </div>
        )}
      </div>

      <div className={cn("sticky bottom-0 -mx-4 border-t px-4 py-3 md:mx-0 md:rounded-lg md:border", feedback ? (feedback.correct ? "bg-success/10" : "bg-destructive/10") : "bg-background")}>
        <div className="flex items-center gap-3">
          <span className="text-sm font-medium">{feedback ? (feedback.correct ? "Nice." : "Not quite.") : <span className="text-xs font-normal text-muted-foreground">Enter to check · 1-4 to pick</span>}</span>
          {feedback ? (
            <Button className="ml-auto min-w-28" onClick={next} disabled={finishing}>
              {finishing && <Loader2 className="animate-spin" />} {pos + 1 >= queue.length ? "Finish" : "Continue"}
            </Button>
          ) : (
            <Button className="ml-auto min-w-28" onClick={check} disabled={!value.trim() || checking}>
              {checking && <Loader2 className="animate-spin" />} Check
            </Button>
          )}
        </div>
      </div>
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
