import { desc, eq } from "drizzle-orm";
import { ShieldAlert } from "lucide-react";
import Link from "next/link";
import { PageHeader, Stat } from "@/components/common/ui-bits";
import { PRIVACY_NOTICE } from "@/components/lab/constants";
import { ExperimentsPanel, type ExperimentView } from "@/components/lab/experiments";
import { PromptLibrary, type PromptView } from "@/components/lab/prompt-library";
import { db, schema as s } from "@/db";
import { summarizeExperiments } from "@/lib/core/metrics";
import { getToday, getVisiblePrompts } from "@/lib/data";
import { requireUserId } from "@/lib/session";
import { cn } from "@/lib/utils";

export const metadata = { title: "Poolside Lab" };

const pct = (n: number) => `${Math.round(n * 100)}%`;
const signed = (n: number) => `${n > 0 ? "+" : ""}${n}m`;

export default async function LabPage({ searchParams }: PageProps<"/lab">) {
  const userId = await requireUserId();
  const sp = await searchParams;
  const tab = sp.tab === "experiments" ? "experiments" : "prompts";
  const startOpen = sp.new === "1";

  const rows = await getVisiblePrompts(userId);
  const prompts: PromptView[] = rows.map(({ p, stats }) => ({
    id: p.id,
    own: p.userId === userId,
    category: p.category,
    title: p.title,
    template: p.template,
    instructions: p.instructions,
    expectedOutput: p.expectedOutput,
    pitfalls: p.pitfalls,
    favorite: stats?.favorite ?? false,
    useCount: stats?.useCount ?? 0,
  }));

  const tabs = [
    { id: "prompts", label: "Prompt library" },
    { id: "experiments", label: "Experiments" },
  ];

  return (
    <div className="mx-auto max-w-4xl">
      <PageHeader title="Poolside Lab" description="Reusable prompts and honest measurements of what AI actually saves you." />
      <div role="note" className="mb-4 flex items-start gap-2 rounded-lg border border-amber-500/30 bg-amber-500/5 px-3 py-2 text-xs">
        <ShieldAlert className="mt-0.5 size-3.5 shrink-0 text-amber-600" />
        <span>{PRIVACY_NOTICE}</span>
      </div>
      <nav aria-label="Lab sections" className="mb-4 flex gap-1 border-b">
        {tabs.map((t) => (
          <Link
            key={t.id}
            href={`/lab?tab=${t.id}`}
            aria-current={tab === t.id ? "page" : undefined}
            className={cn("-mb-px border-b-2 px-3 py-1.5 text-sm", tab === t.id ? "border-primary font-medium" : "border-transparent text-muted-foreground hover:text-foreground")}
          >
            {t.label}
          </Link>
        ))}
      </nav>
      {tab === "prompts" ? <PromptLibrary prompts={prompts} /> : <Experiments userId={userId} startOpen={startOpen} prompts={prompts} />}
    </div>
  );
}

async function Experiments({ userId, startOpen, prompts }: { userId: string; startOpen: boolean; prompts: PromptView[] }) {
  const [rows, today] = await Promise.all([
    db
      .select({ e: s.productivityExperiments, promptTitle: s.promptTemplates.title })
      .from(s.productivityExperiments)
      .leftJoin(s.promptTemplates, eq(s.promptTemplates.id, s.productivityExperiments.promptId))
      .where(eq(s.productivityExperiments.userId, userId))
      .orderBy(desc(s.productivityExperiments.date), desc(s.productivityExperiments.id)),
    getToday(userId),
  ]);
  const list: ExperimentView[] = rows.map(({ e, promptTitle }) => ({
    id: e.id,
    date: e.date,
    category: e.category,
    description: e.description,
    baselineMinutes: e.baselineMinutes,
    baselineKind: e.baselineKind,
    aiMinutes: e.aiMinutes,
    verificationMinutes: e.verificationMinutes,
    accuracy: e.accuracy,
    wouldReuse: e.wouldReuse,
    promptTitle,
  }));
  const sum = summarizeExperiments(list);
  const reuse = list.length ? list.filter((e) => e.wouldReuse).length / list.length : 0;
  const acc = list.length ? list.reduce((n, e) => n + e.accuracy, 0) / list.length : 0;

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-2 lg:grid-cols-4">
        <Stat label="Measured savings" value={sum.measured.count ? signed(sum.measured.saved) : "n/a"} sub={sum.measured.count ? `${pct(sum.measured.pct)} across ${sum.measured.count} timed` : "No timed baselines yet"} />
        <Stat label="Estimated savings" value={sum.estimated.count ? signed(sum.estimated.saved) : "n/a"} sub={sum.estimated.count ? `${pct(sum.estimated.pct)} across ${sum.estimated.count} guessed, less reliable` : "No estimates yet"} />
        <Stat label="Experiments" value={list.length} sub={list.length ? `${pct(reuse)} would reuse` : undefined} />
        <Stat label="Avg accuracy" value={list.length ? `${acc.toFixed(1)}/5` : "n/a"} />
      </div>
      <ExperimentsPanel experiments={list} today={today} startOpen={startOpen} prompts={prompts.map((p) => ({ id: p.id, title: p.title }))} />
    </div>
  );
}
