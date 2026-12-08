// @featuretrace:skill-map — Platform admin's Skill Map: every step by subject and year, with its wording, codes and on/off switch to edit.
// Layer: frontend
// Data flow: auth() (SUPER_ADMIN) → effectiveSteps → StepEditor per step → PATCH /api/v1/skill-steps/[code] (global)
// Related: lib/curriculum/step-store.ts
//          app/admin/skill-map/StepEditor.tsx
// Tests: tests/api/skill-steps.test.ts
import Link from "next/link";
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { ListPage } from "@/components/templates";
import { Card } from "@/components/ui/Card";
import { isSkillSubject, SKILL_MAP, SKILL_SUBJECTS } from "@/lib/curriculum";
import { AC9_ATTRIBUTION, describeCode } from "@/lib/curriculum/ac9";
import { codeOf, stepsFor } from "@/lib/curriculum/skill-map";
import { effectiveSteps } from "@/lib/curriculum/step-store";
import { TERMS, YEAR_LEVELS, yearLabel, yearTag, type SkillSubject } from "@/lib/curriculum/terms";
import { StepEditor } from "./StepEditor";

const SUBJECT_LABEL: Record<SkillSubject, string> = { MATHEMATICS: "Mathematics", ENGLISH: "English" };
const chip = (on: boolean): string =>
  `inline-flex min-h-[44px] items-center rounded-full border px-4 text-sm font-medium ${on ? "border-ink bg-ink text-paper dark:border-white dark:bg-white dark:text-gray-900" : "border-line text-ink-2 hover:border-ink dark:border-gray-600 dark:text-gray-300"}`;

export default async function AdminSkillMapPage({ searchParams }: { searchParams: Promise<{ subject?: string; year?: string }> }) {
  const session = await auth();
  if (!session) redirect("/login");
  if (session.user.role !== "SUPER_ADMIN") redirect("/dashboard");

  const sp = await searchParams;
  const subject: SkillSubject = sp.subject && isSkillSubject(sp.subject) ? sp.subject : "MATHEMATICS";
  const asked = Number(sp.year);
  const year = sp.year && Number.isInteger(asked) && asked >= 0 && asked <= 10 ? asked : 0;
  const all = await effectiveSteps();
  const steps = stepsFor(all, subject, year);
  const off = all.filter((s) => !s.isActive).length;

  return (
    <ListPage
      eyebrow="Platform curriculum"
      title={TERMS.map}
      description={`Edit a ${TERMS.step.toLowerCase()}'s title, goal and curriculum codes, or switch it off. Changes apply to every centre; a step's questions, year and order are set in code. ${off > 0 ? `${off} switched off.` : "All steps are on."}`}
    >
      <nav aria-label="Subject and year" className="space-y-3">
        <p className="flex flex-wrap gap-2">
          {SKILL_SUBJECTS.map((s) => (
            <Link key={s} className={chip(s === subject)} aria-current={s === subject ? "page" : undefined} href={`/admin/skill-map?subject=${s}&year=${year}`}>{SUBJECT_LABEL[s]}</Link>
          ))}
        </p>
        <p className="flex flex-wrap gap-2">
          {YEAR_LEVELS.map((y) => (
            <Link key={y} className={chip(y === year)} aria-current={y === year ? "page" : undefined} aria-label={yearLabel(y)} href={`/admin/skill-map?subject=${subject}&year=${y}`}>{yearTag(y)}</Link>
          ))}
        </p>
      </nav>

      <ul className="space-y-4">
        {steps.map((s) => (
          <li key={codeOf(s)}>
            <Card className="p-5">
              <p className="font-mono text-xs text-ink-3 dark:text-gray-400">
                {codeOf(s)} · {SKILL_MAP[subject].topics.find((t) => t.code === s.topic)?.title}{!s.isActive && " · switched off"}
              </p>
              <ul className="mt-2 space-y-1 text-sm text-ink-2 dark:text-gray-300">
                {s.codes.map((c) => (
                  <li key={c}><span className="font-mono text-xs">{c}</span> {describeCode(c)}</li>
                ))}
              </ul>
              <StepEditor key={`${codeOf(s)}-${s.title}-${s.goal}-${s.codes.join()}-${s.isActive}`} code={codeOf(s)} title={s.title} goal={s.goal} codes={s.codes} isActive={s.isActive} />
            </Card>
          </li>
        ))}
      </ul>
      <p className="text-xs text-ink-3 dark:text-gray-400">{AC9_ATTRIBUTION}</p>
    </ListPage>
  );
}
