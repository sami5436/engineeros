"use client";

import { Check, X } from "lucide-react";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

export interface ClientQuestion {
  id: number;
  type: "mcq" | "truefalse" | "fill" | "output";
  prompt: string;
  code: string | null;
  options: string[] | null;
}

export interface Feedback {
  correct: boolean;
  answer: string;
  explanation: string;
}

export function QuestionView({
  q,
  value,
  onChange,
  feedback,
  onSubmit,
  autoFocus,
}: {
  q: ClientQuestion;
  value: string;
  onChange: (v: string) => void;
  feedback?: Feedback | null;
  onSubmit?: () => void;
  autoFocus?: boolean;
}) {
  const locked = Boolean(feedback);
  const options = q.type === "truefalse" ? ["true", "false"] : (q.options ?? []);

  return (
    <div className="flex flex-col gap-3">
      <p className="text-[15px] font-medium leading-snug">{withInlineCode(q.prompt)}</p>
      {q.code && (
        <pre className="overflow-x-auto rounded-md border bg-muted px-3 py-2.5 font-mono text-[12.5px] leading-relaxed">
          <code>{q.code}</code>
        </pre>
      )}
      {q.type === "fill" ? (
        <Input
          value={value}
          autoFocus={autoFocus}
          disabled={locked}
          onChange={(e) => onChange(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && value.trim()) onSubmit?.();
          }}
          placeholder="Type your answer"
          aria-label="Your answer"
          className={cn("font-mono", feedback && (feedback.correct ? "border-success" : "border-destructive"))}
        />
      ) : (
        <div className="grid gap-2" role="radiogroup" aria-label="Answer options">
          {options.map((opt, i) => {
            const selected = value === opt;
            const isAnswer = feedback && feedback.answer === opt;
            const wrongPick = feedback && selected && !feedback.correct;
            return (
              <button
                key={opt}
                type="button"
                role="radio"
                aria-checked={selected}
                disabled={locked}
                onClick={() => onChange(opt)}
                className={cn(
                  "flex items-start gap-2.5 rounded-md border px-3 py-2.5 text-left text-sm transition-colors",
                  !locked && "hover:border-foreground/25 hover:bg-muted/40",
                  selected && !feedback && "border-primary bg-primary/5",
                  isAnswer && "border-success bg-success/10",
                  wrongPick && "border-destructive bg-destructive/10",
                )}
              >
                <span className="mt-px grid size-5 shrink-0 place-items-center rounded border font-mono text-[10px] text-muted-foreground">
                  {isAnswer ? <Check className="size-3 text-success" /> : wrongPick ? <X className="size-3 text-destructive" /> : i + 1}
                </span>
                <span className={cn(q.type === "output" && "font-mono text-[13px]", "whitespace-pre-wrap")}>
                  {q.type === "truefalse" ? (opt === "true" ? "True" : "False") : opt}
                </span>
              </button>
            );
          })}
        </div>
      )}
      {feedback && (
        <div className={cn("rounded-md border px-3 py-2.5 text-sm", feedback.correct ? "border-success/40 bg-success/5" : "border-destructive/40 bg-destructive/5")}>
          <div className="mb-1 font-medium">
            {feedback.correct ? "Correct" : (
              <>
                Answer: <span className="font-mono">{feedback.answer.split("|")[0] === "true" ? "True" : feedback.answer.split("|")[0] === "false" ? "False" : feedback.answer.split("|")[0]}</span>
              </>
            )}
          </div>
          <p className="text-muted-foreground">{withInlineCode(feedback.explanation)}</p>
        </div>
      )}
    </div>
  );
}

/** Renders `code` spans in plain prompt text. */
export function withInlineCode(text: string) {
  return text.split(/(`[^`]+`)/g).map((part, i) =>
    part.startsWith("`") && part.endsWith("`") && part.length > 2 ? (
      <code key={i} className="rounded bg-muted px-1 py-0.5 font-mono text-[0.9em]">{part.slice(1, -1)}</code>
    ) : (
      part
    ),
  );
}
