import "server-only";
import { asc, eq, inArray } from "drizzle-orm";
import { db, schema as s } from "@/db";
import { competencyLevel, readinessIndicator } from "@/lib/core/metrics";
import { getSkillLevels } from "@/lib/data";

export async function getCareerPaths() {
  return db.select().from(s.careerPaths).orderBy(asc(s.careerPaths.sortOrder));
}

export async function getCareerMatrix(userId: string, pathIds: number[]) {
  if (pathIds.length === 0) return new Map<number, { readiness: number; competencies: CompetencyRow[] }>();
  const [comps, levels] = await Promise.all([
    db.select().from(s.careerCompetencies).where(inArray(s.careerCompetencies.careerPathId, pathIds)).orderBy(asc(s.careerCompetencies.sortOrder)),
    getSkillLevels(userId),
  ]);
  const links = comps.length
    ? await db.select().from(s.competencySkills).where(inArray(s.competencySkills.competencyId, comps.map((c) => c.id)))
    : [];
  const skillsOf = new Map<number, string[]>();
  for (const l of links) skillsOf.set(l.competencyId, [...(skillsOf.get(l.competencyId) ?? []), l.skillId]);

  const out = new Map<number, { readiness: number; competencies: CompetencyRow[] }>();
  for (const pid of pathIds) {
    const rows: CompetencyRow[] = comps
      .filter((c) => c.careerPathId === pid)
      .map((c) => {
        const skillIds = skillsOf.get(c.id) ?? [];
        const skillLevels = skillIds.map((id) => levels.get(id)?.level ?? 0);
        const current = competencyLevel({ requiredLevel: c.requiredLevel, skillLevels });
        return { id: c.id, name: c.name, description: c.description, requiredLevel: c.requiredLevel, current, skillIds, skillLevels, met: current >= c.requiredLevel };
      });
    out.set(pid, { readiness: readinessIndicator(rows.map((r) => ({ requiredLevel: r.requiredLevel, skillLevels: r.skillLevels }))), competencies: rows });
  }
  return out;
}

export interface CompetencyRow {
  id: number;
  name: string;
  description: string;
  requiredLevel: number;
  current: number;
  skillIds: string[];
  skillLevels: number[];
  met: boolean;
}

export async function getPrimaryCareer(careerPathId: number | null) {
  if (!careerPathId) return null;
  const [p] = await db.select().from(s.careerPaths).where(eq(s.careerPaths.id, careerPathId));
  return p ?? null;
}
