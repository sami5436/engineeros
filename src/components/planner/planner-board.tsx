"use client";

import { DndContext, type DragEndEvent, KeyboardSensor, PointerSensor, useDraggable, useDroppable, useSensor, useSensors } from "@dnd-kit/core";
import { CSS } from "@dnd-kit/utilities";
import { Check, GripVertical, Loader2, Plus, RotateCcw, Sparkles, Trash2 } from "lucide-react";
import Link from "next/link";
import { useOptimistic, useState, useTransition } from "react";
import { toast } from "sonner";
import { addTask, deleteTask, generateWeek, moveTask, setTaskStatus } from "@/app/actions/planner";
import { Bar } from "@/components/common/ui-bits";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { DAY_NAMES, weekday } from "@/lib/core/dates";
import { cn } from "@/lib/utils";

interface Task {
  id: number;
  title: string;
  kind: string;
  minutes: number;
  status: "pending" | "done" | "skipped";
  lessonId: string | null;
  rescheduledFrom: string | null;
}
interface Day {
  date: string;
  tasks: Task[];
}

const KIND_STYLE: Record<string, string> = {
  lesson: "border-l-chart-1",
  exercise: "border-l-chart-3",
  review: "border-l-chart-6",
  assessment: "border-l-chart-4",
  project: "border-l-chart-2",
  custom: "border-l-chart-8",
};

export function PlannerBoard({ weekStart, today, days, studyDays, perDay, stats }: { weekStart: string; today: string; days: Day[]; studyDays: number[]; perDay: number; stats: { planned: number; budget: number; studied: number; done: number; total: number } }) {
  const [pending, start] = useTransition();
  const [optimistic, applyMove] = useOptimistic(days, (state: Day[], m: { id: number; to: string }) => {
    const task = state.flatMap((d) => d.tasks).find((t) => t.id === m.id);
    if (!task) return state;
    return state.map((d) => ({ ...d, tasks: d.date === m.to ? [...d.tasks.filter((t) => t.id !== m.id), task] : d.tasks.filter((t) => t.id !== m.id) }));
  });
  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 5 } }), useSensor(KeyboardSensor));

  const onDragEnd = (e: DragEndEvent) => {
    const id = Number(e.active.id);
    const to = e.over?.id ? String(e.over.id) : null;
    if (!to) return;
    const from = days.find((d) => d.tasks.some((t) => t.id === id))?.date;
    if (from === to) return;
    const index = days.find((d) => d.date === to)?.tasks.length ?? 0;
    start(async () => {
      applyMove({ id, to });
      try {
        await moveTask(id, to, index);
      } catch {
        toast.error("Could not move the task.");
      }
    });
  };

  const regenerate = () =>
    start(async () => {
      try {
        const n = await generateWeek(weekStart);
        toast.success(n ? `Planned ${n} tasks from your roadmap.` : "Nothing new to plan: this week's lessons are done.");
      } catch {
        toast.error("Could not generate the plan.");
      }
    });

  return (
    <div className="flex min-w-0 flex-col gap-3">
      <div className="flex flex-wrap items-center gap-x-5 gap-y-2 rounded-lg border bg-card px-3.5 py-2.5 text-xs">
        <span className="text-muted-foreground">Planned <span className="font-medium text-foreground tabular">{(stats.planned / 60).toFixed(1)}h</span> / {(stats.budget / 60).toFixed(1)}h budget</span>
        <span className="text-muted-foreground">Studied <span className="font-medium text-foreground tabular">{(stats.studied / 60).toFixed(1)}h</span></span>
        <span className="flex items-center gap-2 text-muted-foreground">
          {stats.done}/{stats.total} done <Bar value={stats.done} max={Math.max(1, stats.total)} className="w-20" />
        </span>
        <Button size="sm" variant={stats.total ? "outline" : "default"} className="ml-auto" onClick={regenerate} disabled={pending}>
          {pending ? <Loader2 className="animate-spin" /> : stats.total ? <RotateCcw /> : <Sparkles />}
          {stats.total ? "Re-plan week" : "Plan my week"}
        </Button>
      </div>
      {stats.total === 0 && (
        <p className="text-xs text-muted-foreground">
          The planner spreads this roadmap week&apos;s lessons, exercises, one revisit, your project and the weekly assessment across your study days. Unfinished tasks roll forward automatically. Drag tasks between days.
        </p>
      )}
      <DndContext sensors={sensors} onDragEnd={onDragEnd}>
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-4 2xl:grid-cols-7">
          {optimistic.map((d) => (
            <DayColumn key={d.date} day={d} today={today} isStudyDay={studyDays.includes(weekday(d.date))} perDay={perDay} />
          ))}
        </div>
      </DndContext>
    </div>
  );
}

function DayColumn({ day, today, isStudyDay, perDay }: { day: Day; today: string; isStudyDay: boolean; perDay: number }) {
  const { setNodeRef, isOver } = useDroppable({ id: day.date });
  const [adding, setAdding] = useState(false);
  const [title, setTitle] = useState("");
  const [, start] = useTransition();
  const minutes = day.tasks.filter((t) => t.status !== "skipped").reduce((n, t) => n + t.minutes, 0);
  const isToday = day.date === today;
  const wd = weekday(day.date);

  const submit = () => {
    if (!title.trim()) return;
    start(async () => {
      try {
        await addTask({ date: day.date, title, minutes: 30 });
        setTitle("");
        setAdding(false);
      } catch {
        toast.error("Could not add the task.");
      }
    });
  };

  return (
    <div
      ref={setNodeRef}
      className={cn("flex min-h-40 flex-col rounded-lg border bg-card transition-colors", isOver && "border-primary bg-primary/5", !isStudyDay && "bg-muted/30")}
      aria-label={`${DAY_NAMES[wd]} ${day.date}`}
    >
      <div className="flex items-center justify-between border-b px-2.5 py-1.5">
        <span className={cn("text-xs font-medium", isToday && "text-primary")}>
          {DAY_NAMES[wd]} <span className="font-normal text-muted-foreground">{Number(day.date.slice(8))}</span>
        </span>
        <span className={cn("text-[11px] tabular", minutes > perDay * 1.25 ? "text-destructive" : "text-muted-foreground")}>{minutes}m</span>
      </div>
      <div className="flex flex-1 flex-col gap-1.5 p-1.5">
        {day.tasks.map((t) => <TaskCard key={t.id} task={t} />)}
        {adding ? (
          <Input
            autoFocus
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") submit();
              if (e.key === "Escape") setAdding(false);
            }}
            onBlur={() => !title && setAdding(false)}
            placeholder="Task, Enter to add"
            className="h-7 text-xs"
            aria-label="New task title"
          />
        ) : (
          <button onClick={() => setAdding(true)} className="mt-auto flex items-center gap-1 rounded px-1 py-0.5 text-[11px] text-muted-foreground opacity-60 hover:bg-muted hover:opacity-100">
            <Plus className="size-3" /> Add
          </button>
        )}
      </div>
    </div>
  );
}

function TaskCard({ task }: { task: Task }) {
  const { attributes, listeners, setNodeRef, transform, isDragging } = useDraggable({ id: task.id });
  const [, start] = useTransition();
  const done = task.status === "done";
  const href = task.lessonId ? `/learn/${task.lessonId}${task.kind === "exercise" ? "#exercise" : task.kind === "review" ? "#quiz" : ""}` : task.kind === "assessment" ? "/planner/assessment" : task.kind === "project" ? "/projects" : null;

  const setStatus = (status: Task["status"]) =>
    start(async () => {
      try {
        await setTaskStatus(task.id, status);
      } catch {
        toast.error("Could not update the task.");
      }
    });

  return (
    <div
      ref={setNodeRef}
      style={{ transform: CSS.Translate.toString(transform) }}
      className={cn(
        "group relative rounded-md border border-l-2 bg-background px-2 py-1.5 text-xs shadow-xs",
        KIND_STYLE[task.kind] ?? "border-l-border",
        isDragging && "z-10 shadow-lg",
        done && "opacity-55",
        task.status === "skipped" && "line-through opacity-40",
      )}
    >
      <div className="flex items-start gap-1">
        <button {...listeners} {...attributes} className="mt-px cursor-grab text-muted-foreground/50 hover:text-muted-foreground" aria-label={`Drag ${task.title}`}>
          <GripVertical className="size-3" />
        </button>
        <div className="min-w-0 flex-1">
          {href ? <Link href={href} className={cn("line-clamp-2 hover:underline", done && "line-through")}>{task.title}</Link> : <span className={cn("line-clamp-2", done && "line-through")}>{task.title}</span>}
          <div className="mt-0.5 flex items-center gap-1.5 text-[10px] text-muted-foreground">
            <span className="capitalize">{task.kind}</span>·<span className="tabular">{task.minutes}m</span>
            {task.rescheduledFrom && <span title={`Moved from ${task.rescheduledFrom}`}>· moved</span>}
          </div>
        </div>
        <div className="flex flex-col gap-0.5 opacity-0 transition-opacity group-hover:opacity-100 focus-within:opacity-100">
          <button onClick={() => setStatus(done ? "pending" : "done")} aria-label={done ? "Mark not done" : "Mark done"} className="rounded p-0.5 hover:bg-muted">
            <Check className={cn("size-3", done && "text-success")} />
          </button>
          {task.kind === "custom" ? (
            <button onClick={() => start(async () => { await deleteTask(task.id); })} aria-label="Delete task" className="rounded p-0.5 hover:bg-muted">
              <Trash2 className="size-3" />
            </button>
          ) : (
            <button onClick={() => setStatus(task.status === "skipped" ? "pending" : "skipped")} aria-label="Skip task" className="rounded p-0.5 text-[9px] hover:bg-muted">
              ⤼
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
