"use client";

import { CheckCircle2, Loader2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useTransition } from "react";
import { toast } from "sonner";
import { completeLesson, saveReflection, setLessonFlag, startLesson, submitLessonQuiz } from "@/app/actions/learning";
import { Panel } from "@/components/common/ui-bits";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Textarea } from "@/components/ui/textarea";
import { type ClientQuestion, type Feedback, QuestionView } from "./question";

interface Props {
  lessonId: string;
  title: string;
  estimatedMinutes: number;
  exercise: React.ReactNode;
  challenge: React.ReactNode;
  questions: ClientQuestion[];
  progress: { status: string; quizBest: number | null; exerciseDone: boolean; challengeDone: boolean; reflection: string };
}

export function LessonClient({ lessonId, estimatedMinutes, exercise, challenge, questions, progress }: Props) {
  const router = useRouter();
  const startedAt = useRef(0);
  useEffect(() => {
    startedAt.current = Date.now();
  }, []);
  const [answers, setAnswers] = useState<Record<number, string>>({});
  const [feedback, setFeedback] = useState<Record<number, Feedback> | null>(null);
  const [score, setScore] = useState<number | null>(progress.quizBest);
  const [exerciseDone, setExerciseDone] = useState(progress.exerciseDone);
  const [challengeDone, setChallengeDone] = useState(progress.challengeDone);
  const [reflection, setReflection] = useState(progress.reflection);
  const [savedReflection, setSavedReflection] = useState(progress.reflection);
  const [done, setDone] = useState(progress.status === "done");
  const [pending, startTransition] = useTransition();

  useEffect(() => {
    if (progress.status === "not_started") void startLesson(lessonId);
  }, [lessonId, progress.status]);

  // Autosave reflection after typing stops.
  useEffect(() => {
    if (reflection === savedReflection) return;
    const t = setTimeout(() => {
      void saveReflection(lessonId, reflection).then(() => setSavedReflection(reflection));
    }, 1200);
    return () => clearTimeout(t);
  }, [reflection, savedReflection, lessonId]);

  const allAnswered = questions.every((q) => (answers[q.id] ?? "").trim().length > 0);

  const submitQuiz = () =>
    startTransition(async () => {
      try {
        const r = await submitLessonQuiz(lessonId, questions.map((q) => ({ questionId: q.id, answer: answers[q.id] ?? "" })));
        setFeedback(Object.fromEntries(r.results.map((x) => [x.questionId, x])));
        setScore((s) => Math.max(s ?? 0, r.pct));
        toast(r.pct >= 75 ? `Passed: ${r.correct}/${r.total}` : `${r.correct}/${r.total}. 75% passes: review the explanation and retry.`);
      } catch {
        toast.error("Could not submit the quiz.");
      }
    });

  const toggle = (flag: "exerciseDone" | "challengeDone", value: boolean) => {
    (flag === "exerciseDone" ? setExerciseDone : setChallengeDone)(value);
    startTransition(async () => {
      try {
        await setLessonFlag(lessonId, flag, value);
      } catch {
        toast.error("Could not save.");
      }
    });
  };

  const complete = () =>
    startTransition(async () => {
      try {
        if (reflection !== savedReflection) await saveReflection(lessonId, reflection);
        const elapsed = Math.round((Date.now() - startedAt.current) / 60000);
        const minutes = Math.min(Math.max(elapsed, 5), estimatedMinutes * 3);
        const r = await completeLesson(lessonId, minutes);
        setDone(true);
        toast.success(r.firstTime ? "Lesson complete. Its flashcards are now in your review deck." : "Session logged.");
        router.refresh();
      } catch {
        toast.error("Could not complete the lesson.");
      }
    });

  return (
    <>
      <Panel title="Practical exercise" action={<Flag checked={exerciseDone} onChange={(v) => toggle("exerciseDone", v)} label="Done" />} className="scroll-mt-4" bodyClassName="p-3.5">
        <div id="exercise" className="scroll-mt-20">{exercise}</div>
        <p className="mt-3 text-xs text-muted-foreground">Marking the exercise done is what earns level 3 (Can implement independently). Be honest: the point is the skill.</p>
      </Panel>

      <div id="quiz" className="scroll-mt-4">
        <Panel title="Knowledge check" action={score !== null ? <span className="text-xs text-muted-foreground tabular">Best {score}%</span> : null}>
          <ol className="flex flex-col gap-6">
            {questions.map((q, i) => (
              <li key={q.id} className="flex gap-3">
                <span className="mt-0.5 font-mono text-xs text-muted-foreground">{i + 1}.</span>
                <div className="flex-1">
                  <QuestionView q={q} value={answers[q.id] ?? ""} onChange={(v) => setAnswers((a) => ({ ...a, [q.id]: v }))} feedback={feedback?.[q.id]} />
                </div>
              </li>
            ))}
          </ol>
          <div className="mt-5 flex gap-2">
            {feedback ? (
              <Button variant="outline" onClick={() => { setFeedback(null); setAnswers({}); }}>Retry quiz</Button>
            ) : (
              <Button onClick={submitQuiz} disabled={!allAnswered || pending}>
                {pending && <Loader2 className="animate-spin" />} Check answers
              </Button>
            )}
          </div>
        </Panel>
      </div>

      <Panel title="Advanced challenge (optional)" action={<Flag checked={challengeDone} onChange={(v) => toggle("challengeDone", v)} label="Done" />}>
        {challenge}
      </Panel>

      <Panel title="Reflection and notes" action={<span className="text-xs text-muted-foreground">{reflection === savedReflection ? "Saved" : "Saving..."}</span>}>
        <Textarea
          value={reflection}
          onChange={(e) => setReflection(e.target.value)}
          placeholder="What clicked? What is still fuzzy? Where would this show up at work (in sanitized terms)?"
          className="min-h-28 text-sm"
          maxLength={10000}
        />
      </Panel>

      <div className="flex flex-wrap items-center gap-3 rounded-lg border bg-card p-3.5">
        {done ? (
          <>
            <CheckCircle2 className="size-5 text-success" />
            <span className="text-sm">Completed.</span>
            <Button variant="outline" className="ml-auto" onClick={() => router.push("/today")}>Back to Today</Button>
            <Button variant="ghost" onClick={complete} disabled={pending}>Log another session</Button>
          </>
        ) : (
          <>
            <span className="text-sm text-muted-foreground">Finished reading and practicing?</span>
            <Button className="ml-auto" onClick={complete} disabled={pending}>
              {pending && <Loader2 className="animate-spin" />} Complete lesson
            </Button>
          </>
        )}
      </div>
    </>
  );
}

function Flag({ checked, onChange, label }: { checked: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <label className="flex cursor-pointer items-center gap-1.5 text-xs text-muted-foreground">
      <Checkbox checked={checked} onCheckedChange={(v) => onChange(Boolean(v))} />
      {label}
    </label>
  );
}
