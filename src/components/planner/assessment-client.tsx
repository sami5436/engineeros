"use client";

import { Loader2 } from "lucide-react";
import Link from "next/link";
import { useState, useTransition } from "react";
import { toast } from "sonner";
import { submitWeeklyAssessment } from "@/app/actions/learning";
import { Empty } from "@/components/common/ui-bits";
import { type ClientQuestion, type Feedback, QuestionView } from "@/components/learn/question";
import { Button, buttonVariants } from "@/components/ui/button";

export function AssessmentClient({ week, questions }: { week: number; questions: ClientQuestion[] }) {
  const [answers, setAnswers] = useState<Record<number, string>>({});
  const [feedback, setFeedback] = useState<Record<number, Feedback> | null>(null);
  const [score, setScore] = useState<{ correct: number; total: number } | null>(null);
  const [pending, start] = useTransition();

  if (questions.length === 0) return <Empty title="No questions for this week">Milestone and empty weeks have nothing to assess yet.</Empty>;

  const submit = () =>
    start(async () => {
      try {
        const r = await submitWeeklyAssessment(week, questions.map((q) => ({ questionId: q.id, answer: answers[q.id] ?? "" })));
        setFeedback(Object.fromEntries(r.results.map((x) => [x.questionId, x])));
        setScore({ correct: r.correct, total: r.total });
        window.scrollTo({ top: 0, behavior: "smooth" });
      } catch {
        toast.error("Could not submit the assessment.");
      }
    });

  return (
    <div className="flex flex-col gap-6">
      {score && (
        <div className="rounded-lg border bg-card p-4">
          <div className="text-2xl font-semibold tabular">{Math.round((100 * score.correct) / score.total)}%</div>
          <div className="text-sm text-muted-foreground">{score.correct} of {score.total} correct. Missed questions come back in your drills sooner.</div>
          <Link href="/planner" className={buttonVariants({ variant: "outline", size: "sm", className: "mt-3" })}>Back to planner</Link>
        </div>
      )}
      <ol className="flex flex-col gap-8">
        {questions.map((q, i) => (
          <li key={q.id} className="flex gap-3">
            <span className="mt-0.5 font-mono text-xs text-muted-foreground">{i + 1}.</span>
            <div className="flex-1">
              <QuestionView q={q} value={answers[q.id] ?? ""} onChange={(v) => setAnswers((a) => ({ ...a, [q.id]: v }))} feedback={feedback?.[q.id]} />
            </div>
          </li>
        ))}
      </ol>
      {!feedback && (
        <Button onClick={submit} disabled={pending || questions.some((q) => !(answers[q.id] ?? "").trim())} className="self-start">
          {pending && <Loader2 className="animate-spin" />} Submit assessment
        </Button>
      )}
    </div>
  );
}
