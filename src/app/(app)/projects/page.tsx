import { asc, eq, inArray } from "drizzle-orm";
import { PageHeader } from "@/components/common/ui-bits";
import { ProjectBoard } from "@/components/projects/project-board";
import { db, schema as s } from "@/db";
import { getCurriculum, getSkillLevels } from "@/lib/data";
import { requireUserId } from "@/lib/session";

export const metadata = { title: "Projects" };

export default async function ProjectsPage() {
  const userId = await requireUserId();
  const [cur, levels, projects] = await Promise.all([
    getCurriculum(),
    getSkillLevels(userId),
    db.select().from(s.projects).where(eq(s.projects.userId, userId)).orderBy(asc(s.projects.id)),
  ]);
  const ids = projects.map((p) => p.id);
  const [milestones, skills] = ids.length
    ? await Promise.all([
        db.select().from(s.projectMilestones).where(inArray(s.projectMilestones.projectId, ids)).orderBy(asc(s.projectMilestones.sortOrder), asc(s.projectMilestones.id)),
        db.select().from(s.projectSkills).where(inArray(s.projectSkills.projectId, ids)),
      ])
    : [[], []];

  return (
    <div>
      <PageHeader title="Project portfolio" description="Projects are where mastery becomes evidence. Completing one that uses a skill unlocks level 4 for it." />
      <ProjectBoard
        allSkills={cur.skills.map((k) => ({ id: k.id, name: k.name, track: cur.trackById.get(k.trackId)!.name }))}
        projects={projects.map((p) => ({
          id: p.id,
          title: p.title,
          description: p.description,
          difficulty: p.difficulty,
          status: p.status,
          isCustom: p.isCustom,
          estimatedHours: p.estimatedHours,
          repoUrl: p.repoUrl ?? "",
          notes: p.notes,
          learningObjectives: p.learningObjectives,
          acceptanceCriteria: p.acceptanceCriteria,
          testingRequirements: p.testingRequirements,
          milestones: milestones.filter((m) => m.projectId === p.id).map((m) => ({ id: m.id, title: m.title, done: m.done })),
          skills: skills.filter((k) => k.projectId === p.id).map((k) => ({ id: k.skillId, name: cur.skillById.get(k.skillId)?.name ?? k.skillId, level: levels.get(k.skillId)?.level ?? 0 })),
        }))}
      />
    </div>
  );
}
