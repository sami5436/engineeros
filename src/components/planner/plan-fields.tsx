"use client";

import { GraduationCap } from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { savePlanFields } from "@/app/actions/planner";
import { Panel } from "@/components/common/ui-bits";
import { buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

interface Fields {
  budgetMinutes: number;
  objectives: string;
  workGoal: string;
  challenge: string;
  reflection: string;
}

/** Weekly plan fields with debounced autosave. */
export function PlanFields({ weekStart, initial, assessmentHref }: { weekStart: string; initial: Fields; assessmentHref: string | null }) {
  const [f, setF] = useState(initial);
  const [status, setStatus] = useState<"saved" | "saving" | "dirty">("saved");
  const first = useRef(true);

  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    setStatus("dirty");
    const t = setTimeout(async () => {
      setStatus("saving");
      try {
        await savePlanFields(weekStart, { ...f, budgetMinutes: Math.min(3000, Math.max(30, Math.round(f.budgetMinutes))) });
        setStatus("saved");
      } catch {
        toast.error("Could not save the weekly plan.");
        setStatus("dirty");
      }
    }, 900);
    return () => clearTimeout(t);
  }, [f, weekStart]);

  const set = (k: keyof Fields) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
    setF((x) => ({ ...x, [k]: k === "budgetMinutes" ? Number(e.target.value) * 60 : e.target.value }));

  return (
    <Panel title="This week" action={<span className="text-[11px] text-muted-foreground">{status === "saved" ? "Saved" : "Saving..."}</span>}>
      <div className="flex flex-col gap-3">
        <div className="flex items-center gap-2">
          <Label htmlFor="budget" className="text-xs">Time budget</Label>
          <Input id="budget" type="number" min={1} max={50} step={0.5} value={f.budgetMinutes / 60} onChange={set("budgetMinutes")} className="h-7 w-20 text-xs" />
          <span className="text-xs text-muted-foreground">hours</span>
        </div>
        <Field id="objectives" label="Learning objectives" value={f.objectives} onChange={set("objectives")} rows={4} />
        <Field id="workGoal" label="Work-related skill goal" value={f.workGoal} onChange={set("workGoal")} rows={2} placeholder="e.g. Review one concurrency-heavy PR with the RTOS checklist" />
        <Field id="challenge" label="Practical engineering challenge" value={f.challenge} onChange={set("challenge")} rows={2} placeholder="One hands-on thing to build or debug this week" />
        {assessmentHref && (
          <Link href={assessmentHref} className={buttonVariants({ variant: "outline", size: "sm" })}>
            <GraduationCap /> Take weekly assessment
          </Link>
        )}
        <Field id="reflection" label="Weekly reflection" value={f.reflection} onChange={set("reflection")} rows={3} placeholder="What worked, what slipped, what to change" />
      </div>
    </Panel>
  );
}

function Field({ id, label, ...props }: { id: string; label: string } & React.ComponentProps<typeof Textarea>) {
  return (
    <div className="flex flex-col gap-1">
      <Label htmlFor={id} className="text-xs">{label}</Label>
      <Textarea id={id} className="min-h-0 text-xs" {...props} />
    </div>
  );
}
