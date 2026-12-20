import { asc, eq } from "drizzle-orm";
import { PageHeader } from "@/components/common/ui-bits";
import { ResourceLibrary, type ResourceRow } from "@/components/resources/resource-library";
import { db, schema as s } from "@/db";
import { getCurriculum } from "@/lib/data";
import { requireUserId } from "@/lib/session";

export const metadata = { title: "Resources" };

export default async function ResourcesPage() {
  const userId = await requireUserId();
  const [cur, rows, progress] = await Promise.all([
    getCurriculum(),
    db.select().from(s.resources).orderBy(asc(s.resources.title)),
    db.select().from(s.resourceProgress).where(eq(s.resourceProgress.userId, userId)),
  ]);
  const byId = new Map(progress.map((p) => [p.resourceId, p]));
  const resources: ResourceRow[] = rows.map((r) => ({
    id: r.id,
    title: r.title,
    url: r.url,
    publisher: r.publisher,
    description: r.description,
    kind: r.kind,
    trackIds: r.trackIds,
    bookmarked: byId.get(r.id)?.bookmarked ?? false,
    status: byId.get(r.id)?.status ?? "none",
  }));
  const tracks = cur.tracks.map((t) => ({ id: t.id, name: t.name, color: t.color }));

  return (
    <>
      <PageHeader title="Resources" description="Free, authoritative sources. Links go to the publishers' own sites." />
      <ResourceLibrary resources={resources} tracks={tracks} />
    </>
  );
}
