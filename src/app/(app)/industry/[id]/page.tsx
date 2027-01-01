import { ArrowLeft, ExternalLink, Lock } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Markdown } from "@/components/common/markdown";
import { Panel } from "@/components/common/ui-bits";
import { BriefCheck } from "@/components/industry/brief-check";
import { withInlineCode } from "@/components/common/inline-code";
import { incidentById } from "@/content/incidents";
import { industryById } from "@/content/industry";
import { hashSeed, seededRandom, shuffle } from "@/lib/core/drill";
import { getCurriculum } from "@/lib/data";
import { getGameResults } from "@/lib/game";
import { requireUserId } from "@/lib/session";

export async function generateMetadata({ params }: PageProps<"/industry/[id]">) {
  return { title: industryById.get((await params).id)?.name ?? "Industry" };
}

export default async function BriefPage({ params }: PageProps<"/industry/[id]">) {
  const userId = await requireUserId();
  const b = industryById.get((await params).id);
  if (!b) notFound();
  const [cur, results] = await Promise.all([getCurriculum(), getGameResults(userId)]);
  const closed = new Set(results.filter((r) => r.game === "incident").map((r) => r.refId));
  const check = b.check.map((q, i) => ({ ...q, options: shuffle(q.options, seededRandom(hashSeed(`${b.id}:${i}`))) }));

  return (
    <div className="flex flex-col gap-4">
      <div>
        <Link href="/industry" className="flex w-fit items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground"><ArrowLeft className="size-3.5" /> Industry</Link>
        <h1 className="mt-3 text-2xl font-semibold tracking-tight">{b.name}</h1>
        <p className="mt-1 text-muted-foreground">{b.tagline}</p>
      </div>

      <div className="grid items-start gap-4 lg:grid-cols-[1fr_22rem]">
        <div className="flex min-w-0 flex-col gap-4">
          <Panel><Markdown className="text-[15px]">{b.overview}</Markdown></Panel>
          <Panel title="What the work is like">
            <ul className="flex flex-col gap-3 text-sm leading-relaxed">
              {b.reality.map((r) => <li key={r} className="border-l-2 border-primary/50 pl-3">{r}</li>)}
            </ul>
          </Panel>
          <Panel title="Rules and ideas that shape it">
            <dl className="flex flex-col gap-3.5 text-sm">
              {b.rules.map((r) => <div key={r.name}><dt className="font-medium">{r.name}</dt><dd className="mt-0.5 leading-relaxed text-muted-foreground">{r.what}</dd></div>)}
            </dl>
          </Panel>
          <BriefCheck briefId={b.id} questions={check} cleared={results.some((r) => r.game === "brief" && r.key === b.id)} />
        </div>

        <div className="flex flex-col gap-4">
          <Panel title="Stack">
            <ul className="flex flex-wrap gap-1.5">{b.stack.map((x) => <li key={x} className="rounded-md bg-muted px-2 py-1 text-xs">{x}</li>)}</ul>
          </Panel>
          <Panel title="Words you will hear">
            <dl className="flex flex-col gap-3 text-sm">
              {b.vocabulary.map((v) => <div key={v.term}><dt className="font-medium">{v.term}</dt><dd className="text-muted-foreground">{v.means}</dd></div>)}
            </dl>
          </Panel>
          <Panel title="Interviews ask">
            <ul className="flex flex-col gap-2 text-sm">{b.interviews.map((q) => <li key={q}>{withInlineCode(q)}</li>)}</ul>
          </Panel>
          <Panel title="Build this to stand out"><p className="text-sm leading-relaxed">{b.build}</p></Panel>
          <Panel title="Keep going">
            <ul className="flex flex-col gap-2 text-sm">
              {b.skillIds.map((id) => <li key={id}><Link href={`/learn/${id}`} className="hover:underline">{cur.skillById.get(id)?.name}</Link></li>)}
              {b.incidentIds.map((id) => {
                const c = incidentById.get(id)!;
                return (
                  <li key={id}>
                    {closed.has(id)
                      ? <Link href={`/incidents/${id}`} className="hover:underline">{c.name}, {c.year}</Link>
                      : <span className="flex items-center gap-1.5 text-muted-foreground"><Lock className="size-3" /> Unopened case: {c.codename}</span>}
                  </li>
                );
              })}
            </ul>
            <ul className="mt-3 flex flex-col gap-1.5 border-t pt-3 text-xs">
              {b.sources.map((src) => (
                <li key={src.url}><a href={src.url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-muted-foreground hover:text-foreground hover:underline"><ExternalLink className="size-3 shrink-0" /> {src.label}</a></li>
              ))}
            </ul>
          </Panel>
        </div>
      </div>
    </div>
  );
}
