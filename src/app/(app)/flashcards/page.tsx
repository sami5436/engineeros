import { and, asc, eq, gte } from "drizzle-orm";
import { Layers, Play } from "lucide-react";
import Link from "next/link";
import { CardManager } from "@/components/flashcards/card-manager";
import { Empty, PageHeader, Panel, Stat, TrackDot } from "@/components/common/ui-bits";
import { buttonVariants } from "@/components/ui/button";
import { db, schema as s } from "@/db";
import { nowMs } from "@/lib/core/dates";
import { retentionRate } from "@/lib/core/srs";
import { getCurriculum } from "@/lib/data";
import { requireUserId } from "@/lib/session";
import { cn } from "@/lib/utils";

export const metadata = { title: "Flashcards" };

export default async function FlashcardsPage() {
  const userId = await requireUserId();
  const cur = await getCurriculum();
  const now = nowMs();
  const since = new Date(now - 30 * 86_400_000);
  const [deck, reviews] = await Promise.all([
    db
      .select({ id: s.flashcards.id, front: s.flashcards.front, back: s.flashcards.back, skillId: s.flashcards.skillId, own: s.flashcards.userId, dueAt: s.userFlashcards.dueAt, intervalDays: s.userFlashcards.intervalDays, lapses: s.userFlashcards.lapses })
      .from(s.userFlashcards)
      .innerJoin(s.flashcards, eq(s.flashcards.id, s.userFlashcards.flashcardId))
      .where(eq(s.userFlashcards.userId, userId))
      .orderBy(asc(s.userFlashcards.dueAt)),
    db.select({ rating: s.flashcardReviews.rating }).from(s.flashcardReviews).where(and(eq(s.flashcardReviews.userId, userId), gte(s.flashcardReviews.reviewedAt, since))),
  ]);
  const due = deck.filter((c) => c.dueAt.getTime() <= now).length;
  const week = deck.filter((c) => c.dueAt.getTime() <= now + 7 * 86_400_000).length;
  const mature = deck.filter((c) => c.intervalDays >= 21).length;
  const retention = retentionRate(reviews.map((r) => r.rating));
  const byTrack = new Map<string, number>();
  for (const c of deck) {
    const t = c.skillId ? cur.skillById.get(c.skillId)?.trackId : undefined;
    byTrack.set(t ?? "custom", (byTrack.get(t ?? "custom") ?? 0) + 1);
  }

  return (
    <div>
      <PageHeader
        title="Flashcards"
        description="Spaced repetition with SM-2. Cards unlock as you complete lessons; rate each answer Again, Hard, Good or Easy."
        actions={<Link href="/flashcards/review" className={cn(buttonVariants(), due === 0 && "pointer-events-none opacity-50")}><Play /> Review {due} due</Link>}
      />
      <div className="mb-4 grid grid-cols-2 gap-3 md:grid-cols-5">
        <Stat label="Due now" value={due} />
        <Stat label="Due in 7 days" value={week} />
        <Stat label="In deck" value={deck.length} sub={`${mature} mature (21d+)`} />
        <Stat label="Retention (30d)" value={retention === null ? "n/a" : `${Math.round(retention * 100)}%`} sub={`${reviews.length} reviews`} />
        <Stat label="Lapses" value={deck.reduce((n, c) => n + c.lapses, 0)} sub="forgotten after learning" />
      </div>
      <div className="grid gap-4 lg:grid-cols-[240px_1fr]">
        <Panel title="By track">
          {deck.length === 0 ? (
            <p className="text-xs text-muted-foreground">Empty for now.</p>
          ) : (
            <ul className="flex flex-col gap-1.5 text-sm">
              {cur.tracks.filter((t) => byTrack.get(t.id)).map((t) => (
                <li key={t.id} className="flex items-center justify-between gap-2"><span className="flex min-w-0 items-center gap-1.5"><TrackDot color={t.color} /><span className="truncate">{t.name}</span></span><span className="text-xs text-muted-foreground tabular">{byTrack.get(t.id)}</span></li>
              ))}
              {byTrack.get("custom") && <li className="flex justify-between"><span>Your cards</span><span className="text-xs text-muted-foreground tabular">{byTrack.get("custom")}</span></li>}
            </ul>
          )}
        </Panel>
        {deck.length === 0 ? (
          <Empty icon={Layers} title="Your deck is empty">
            Complete a lesson to unlock its cards, add a whole skill below, or write your own.
          </Empty>
        ) : null}
        <div className={cn(deck.length === 0 && "lg:col-start-2")}>
          <CardManager
            skills={cur.skills.map((k) => ({ id: k.id, name: k.name, track: cur.trackById.get(k.trackId)!.name }))}
            cards={deck.map((c) => ({ id: c.id, front: c.front, back: c.back, own: Boolean(c.own), skill: c.skillId ? (cur.skillById.get(c.skillId)?.name ?? null) : null, dueInDays: Math.ceil((c.dueAt.getTime() - now) / 86_400_000), intervalDays: c.intervalDays }))}
          />
        </div>
      </div>
    </div>
  );
}
