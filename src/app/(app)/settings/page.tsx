import Link from "next/link";
import { PageHeader, Panel } from "@/components/common/ui-bits";
import { SettingsForm } from "@/components/settings/settings-form";
import { getPrimaryCareer } from "@/lib/career";
import { getCareerWeights, getCurriculum, getPrefs, getUserWeights } from "@/lib/data";
import { requireUserId } from "@/lib/session";

export const metadata = { title: "Settings" };

export default async function SettingsPage() {
  const userId = await requireUserId();
  const [cur, prefs, weights] = await Promise.all([getCurriculum(), getPrefs(userId), getUserWeights(userId)]);
  const [career, careerWeights] = await Promise.all([getPrimaryCareer(prefs.careerPathId), getCareerWeights(prefs.careerPathId)]);
  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader title="Settings" />
      <SettingsForm
        prefs={{ timezone: prefs.timezone, weeklyBudgetMinutes: prefs.weeklyBudgetMinutes, defaultSessionMinutes: prefs.defaultSessionMinutes as 15, dailyXpGoal: prefs.dailyXpGoal, studyDays: prefs.studyDays }}
        tracks={cur.tracks.map((t) => ({ id: t.id, code: t.code, name: t.name, color: t.color, defaultWeight: t.defaultWeight }))}
        weights={weights}
        career={career ? { name: career.name, weights: careerWeights ?? {} } : null}
      />
      <Panel title="Career target" className="mt-4">
        <p className="text-sm">
          {career ? <>Primary target: <span className="font-medium">{career.name}</span>. Its track weights are blended 50/50 with yours.</> : "No primary target set."}{" "}
          <Link href="/career" className="text-primary underline underline-offset-2">Change on Career Paths</Link>
        </p>
      </Panel>
    </div>
  );
}
