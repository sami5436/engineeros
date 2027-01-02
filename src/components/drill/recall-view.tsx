"use client";

import { withInlineCode } from "@/components/common/inline-code";
import { type ClientQuestion, type Feedback, QuestionPrompt } from "@/components/learn/question";
import { Textarea } from "@/components/ui/textarea";

/** Answer from memory with no options, then compare with the model answer. The runner asks for the self grade. */
export function RecallView({ q, value, onChange, feedback }: { q: ClientQuestion; value: string; onChange: (v: string) => void; feedback: Feedback | null }) {
  return (
    <div className="flex flex-col gap-3">
      <QuestionPrompt q={q} />
      <Textarea
        value={value}
        autoFocus
        readOnly={Boolean(feedback)}
        maxLength={500}
        rows={3}
        onChange={(e) => onChange(e.target.value)}
        placeholder="Answer from memory. A few words is enough."
        aria-label="Your answer"
      />
      {feedback && (
        <div className="animate-in fade-in rounded-md border bg-card px-3 py-2.5 text-sm duration-300" aria-live="polite">
          <div className="text-xs text-muted-foreground">Model answer</div>
          <p className="mt-0.5 whitespace-pre-wrap font-medium">{q.type === "output" ? <code className="font-mono">{feedback.answer}</code> : withInlineCode(feedback.answer)}</p>
          <p className="mt-2 text-muted-foreground">{withInlineCode(feedback.explanation)}</p>
        </div>
      )}
    </div>
  );
}
