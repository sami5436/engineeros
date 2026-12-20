"use client";

import { Bookmark, BookOpen, ExternalLink, Search } from "lucide-react";
import { useMemo, useOptimistic, useState, useTransition } from "react";
import { updateResourceProgress } from "@/app/actions/resources";
import { Empty, TrackDot } from "@/components/common/ui-bits";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

export type ResourceStatus = "none" | "in_progress" | "done";
export interface ResourceRow {
  id: string;
  title: string;
  url: string;
  publisher: string;
  description: string;
  kind: string;
  trackIds: string[];
  bookmarked: boolean;
  status: ResourceStatus;
}
interface TrackLite { id: string; name: string; color: string }

type Patch = { id: string; bookmarked?: boolean; status?: ResourceStatus };

const STATUSES: { value: ResourceStatus; label: string }[] = [
  { value: "none", label: "Not started" },
  { value: "in_progress", label: "In progress" },
  { value: "done", label: "Done" },
];

const selectCls = "h-8 rounded-lg border bg-background px-2 text-xs outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50";

export function ResourceLibrary({ resources, tracks }: { resources: ResourceRow[]; tracks: TrackLite[] }) {
  const [query, setQuery] = useState("");
  const [track, setTrack] = useState("all");
  const [kind, setKind] = useState("all");
  const [onlyBookmarked, setOnlyBookmarked] = useState(false);
  const [, start] = useTransition();
  const [items, applyPatch] = useOptimistic(resources, (state, p: Patch) =>
    state.map((r) => (r.id === p.id ? { ...r, ...(p.bookmarked !== undefined ? { bookmarked: p.bookmarked } : {}), ...(p.status ? { status: p.status } : {}) } : r)),
  );

  const trackById = useMemo(() => new Map(tracks.map((t) => [t.id, t])), [tracks]);
  const kinds = useMemo(() => [...new Set(resources.map((r) => r.kind))].sort(), [resources]);
  const done = items.filter((r) => r.status === "done").length;
  const inProgress = items.filter((r) => r.status === "in_progress").length;

  const q = query.trim().toLowerCase();
  const shown = items.filter(
    (r) =>
      (track === "all" || r.trackIds.includes(track)) &&
      (kind === "all" || r.kind === kind) &&
      (!onlyBookmarked || r.bookmarked) &&
      (!q || `${r.title} ${r.publisher} ${r.description}`.toLowerCase().includes(q)),
  );

  function update(p: Patch) {
    start(async () => {
      applyPatch(p);
      await updateResourceProgress({ resourceId: p.id, bookmarked: p.bookmarked, status: p.status });
    });
  }

  if (resources.length === 0) {
    return <Empty icon={BookOpen} title="No resources yet">The curated library is empty. Seed the curriculum to populate it.</Empty>;
  }

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        <div className="relative min-w-[200px] flex-1 sm:max-w-xs">
          <Search aria-hidden className="pointer-events-none absolute left-2 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search resources"
            aria-label="Search resources"
            className="h-8 w-full rounded-lg border bg-background pl-7 pr-2 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
          />
        </div>
        <select aria-label="Filter by track" value={track} onChange={(e) => setTrack(e.target.value)} className={selectCls}>
          <option value="all">All tracks</option>
          {tracks.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
        </select>
        <select aria-label="Filter by kind" value={kind} onChange={(e) => setKind(e.target.value)} className={selectCls}>
          <option value="all">All kinds</option>
          {kinds.map((k) => <option key={k} value={k}>{k}</option>)}
        </select>
        <button
          type="button"
          aria-pressed={onlyBookmarked}
          onClick={() => setOnlyBookmarked((v) => !v)}
          className={cn("inline-flex h-8 items-center gap-1.5 rounded-lg border px-2.5 text-xs font-medium transition-colors", onlyBookmarked ? "border-foreground/30 bg-muted" : "text-muted-foreground hover:bg-muted/60")}
        >
          <Bookmark className={cn("size-3.5", onlyBookmarked && "fill-current")} />
          Bookmarked
        </button>
        <span className="ml-auto text-xs text-muted-foreground tabular-nums" aria-live="polite">
          {done} done · {inProgress} in progress · {shown.length} of {items.length} shown
        </span>
      </div>

      {shown.length === 0 ? (
        <Empty icon={Search} title="No matching resources">Try a different search or clear a filter.</Empty>
      ) : (
        <ul className="grid gap-2 md:grid-cols-2">
          {shown.map((r) => (
            <li key={r.id} className="flex flex-col gap-2 rounded-lg border bg-card p-3.5">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <a href={r.url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-[13px] font-medium hover:underline">
                    <span className="truncate">{r.title}</span>
                    <ExternalLink aria-hidden className="size-3 shrink-0 text-muted-foreground" />
                    <span className="sr-only">(opens in a new tab)</span>
                  </a>
                  <div className="text-xs text-muted-foreground">{r.publisher}</div>
                </div>
                <button
                  type="button"
                  aria-pressed={r.bookmarked}
                  aria-label={r.bookmarked ? `Remove bookmark for ${r.title}` : `Bookmark ${r.title}`}
                  onClick={() => update({ id: r.id, bookmarked: !r.bookmarked })}
                  className="rounded-md p-1 text-muted-foreground hover:bg-muted hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50 outline-none"
                >
                  <Bookmark className={cn("size-4", r.bookmarked && "fill-current text-foreground")} />
                </button>
              </div>
              <p className="text-xs text-muted-foreground">{r.description}</p>
              <div className="mt-auto flex flex-wrap items-center gap-1.5">
                <Badge variant="secondary">{r.kind}</Badge>
                {r.trackIds.map((id) => {
                  const t = trackById.get(id);
                  return t ? (
                    <span key={id} className="inline-flex items-center gap-1 text-[11px] text-muted-foreground">
                      <TrackDot color={t.color} />{t.name}
                    </span>
                  ) : null;
                })}
                <select
                  aria-label={`Status for ${r.title}`}
                  value={r.status}
                  onChange={(e) => update({ id: r.id, status: e.target.value as ResourceStatus })}
                  className={cn(selectCls, "ml-auto h-7")}
                >
                  {STATUSES.map((st) => <option key={st.value} value={st.value}>{st.label}</option>)}
                </select>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
