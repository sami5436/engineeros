import { ExternalLink } from "lucide-react";
import Link from "next/link";
import { Markdown } from "@/components/common/markdown";
import type { Incident } from "@/content/incidents";

/** The true story behind a case. Only shown once the case is closed. */
export function CaseDebrief({ incident: c }: { incident: Incident }) {
  return (
    <article className="overflow-hidden rounded-lg border bg-card">
      <header className="border-b px-4 py-4 sm:px-5">
        <p className="text-xs text-muted-foreground">This really happened</p>
        <h2 className="mt-0.5 text-xl font-semibold tracking-tight">{c.name}, {c.year}</h2>
      </header>
      <div className="grid gap-5 px-4 py-4 sm:px-5 md:grid-cols-[1fr_13rem]">
        <div className="min-w-0">
          <Markdown>{c.story}</Markdown>
          <div className="mt-4 rounded-md bg-primary/10 px-3.5 py-3">
            <div className="mb-1 text-xs font-medium text-primary">Take it to work</div>
            <Markdown className="text-sm">{c.lesson}</Markdown>
          </div>
        </div>
        <dl className="flex flex-row flex-wrap gap-x-6 gap-y-3 md:flex-col">
          {c.facts.map((f) => (
            <div key={f.label}>
              <dt className="text-xs text-muted-foreground">{f.label}</dt>
              <dd className="font-semibold tabular">{f.value}</dd>
            </div>
          ))}
        </dl>
      </div>
      <footer className="flex flex-wrap items-center gap-x-5 gap-y-2 border-t px-4 py-3 text-xs sm:px-5">
        {c.sources.map((src) => (
          <a key={src.url} href={src.url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-muted-foreground hover:text-foreground hover:underline">
            <ExternalLink className="size-3" /> {src.label}
          </a>
        ))}
        <Link href={`/learn/${c.skillId}`} className="ml-auto text-primary hover:underline">Learn the idea behind it</Link>
      </footer>
    </article>
  );
}
