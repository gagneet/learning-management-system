// @featuretrace:student-pages — My Assessment (template A): per subject, the level's lessons as a path (5–8) or bar (9+) and the next promotion test.
// Layer: frontend
// Data flow: app/dashboard/student/assessment/page.tsx (own placements, centre curriculum) → AssessmentView (pure, no hooks)
// Related: lib/student-home.ts (subjectLevels, pathWindow), lib/student-pages.ts (lessonMap, promotionText)
//          components/ui/LevelProgress.tsx
// Tests: tests/api/student-pages-views.test.ts
import Link from "next/link";
import { Check, Clock, Play, Trophy } from "lucide-react";
import { PageBody } from "@/components/templates";
import { PageHeader } from "@/components/ui/PageHeader";
import { LevelProgress } from "@/components/ui/LevelProgress";
import { SubjectChip } from "@/components/ui/Chip";
import { pathWindow, type SubjectLevel, type VsTone } from "@/lib/student-home";
import { LESSON_STATE_LABEL, type LessonState } from "@/lib/student-pages";
import type { StudentTier } from "@/lib/student-band";
import { TERMS } from "@/lib/curriculum/terms";

export interface SubjectMap extends SubjectLevel {
  lessons: { id: string; lessonNumber: number; title: string; state: LessonState }[];
  promotion: string;
}

const VS: Record<VsTone, string> = {
  ahead: "text-[#1E5A33] dark:text-green-300",
  at: "text-ink-2 dark:text-gray-300",
  behind: "text-[#9A4A0C] dark:text-orange-300",
};

const TILE: Record<LessonState, string> = {
  done: "border-role-student bg-role-student text-white",
  waiting: "border-[#EBD9A4] bg-[#FCF5DD] text-[#6B4E05]",
  again: "border-[#F0C9A8] bg-[#FDF0E6] text-[#9A4A0C] dark:border-orange-700 dark:bg-orange-950 dark:text-orange-200",
  next: "border-2 border-role-student bg-white text-[#0E6E78] dark:bg-gray-800 dark:text-teal-200",
  todo: "border-line bg-white text-ink-2 dark:border-gray-600 dark:bg-gray-800 dark:text-gray-300",
};

const lessonHref = (placementId: string, lessonId: string) => `/dashboard/student/assessment/${placementId}/lesson/${lessonId}`;

function SubjectCard({ s, tier }: { s: SubjectMap; tier: StudentTier }) {
  const young = tier === "tier1";
  const next = s.lessons.find((l) => l.state === "next");
  const win = pathWindow(s.done, s.total);
  return (
    <section aria-labelledby={`subject-${s.placementId}`} className={`flex flex-col gap-4 border border-line bg-white px-6 py-6 dark:border-gray-700 dark:bg-gray-800 ${young ? "rounded-card-young" : "rounded-card-student"}`}>
      <div className="flex flex-wrap items-center gap-2.5">
        <SubjectChip subject={s.subjectName} />
        <h2 id={`subject-${s.placementId}`} className={`flex-1 font-semibold text-ink dark:text-white ${young ? "text-2xl" : "text-xl"}`}>
          {s.subjectName} · {s.yearLabel}
        </h2>
        {tier === "tier3" && s.vs && <span className={`text-[13px] font-medium ${VS[s.vs.tone]}`}>{s.vs.text} vs your year</span>}
      </div>
      <p className="flex items-baseline gap-2.5 text-ink dark:text-white">
        <span className={`font-semibold leading-none ${young ? "text-5xl" : "text-4xl"}`}>{s.done}</span>
        <span className="font-read text-lg text-ink-2 dark:text-gray-300">of {s.total} lessons mastered</span>
      </p>
      {young ? (
        <LevelProgress variant="path" done={win.done} total={win.total} label={`${s.subjectName}: lessons mastered`} />
      ) : (
        <LevelProgress done={s.done} total={s.total} label={`${s.subjectName}: lessons mastered`} />
      )}
      <p className="flex items-center gap-2 font-read text-[17px] text-ink dark:text-gray-100">
        <Trophy className="h-5 w-5 shrink-0 text-[#B07F00]" aria-hidden="true" />
        {s.promotion}
      </p>

      {next && (
        <Link
          href={lessonHref(s.placementId, next.id)}
          data-primary
          className={`inline-flex items-center justify-center gap-2.5 self-start rounded-2xl bg-role-student px-5 font-semibold text-white hover:bg-[#0B6A73] ${young ? "min-h-[64px] text-xl" : "min-h-[52px] text-base"}`}
        >
          <Play className="h-5 w-5" aria-hidden="true" />
          <span>
            Next: lesson {next.lessonNumber}
            <span className="sr-only"> of {s.subjectName}</span>
            {!young && <span className="font-normal">, {next.title}</span>}
          </span>
        </Link>
      )}

      {!young && s.lessons.length > 0 && (
        <details className="group">
          <summary className="inline-flex min-h-11 cursor-pointer items-center text-sm font-medium text-[#0E6E78] underline-offset-2 hover:underline dark:text-teal-300">
            All {s.lessons.length} lessons on this level
          </summary>
          <ol aria-label={`${s.subjectName} lessons`} className="mt-3 grid grid-cols-[repeat(auto-fill,minmax(44px,1fr))] gap-2">
            {s.lessons.map((l) => (
              <li key={l.id}>
                <Link
                  href={lessonHref(s.placementId, l.id)}
                  title={l.title}
                  className={`flex h-11 items-center justify-center rounded-[10px] border font-mono text-sm font-semibold ${TILE[l.state]}`}
                >
                  {l.state === "done" ? <Check className="h-4 w-4" aria-hidden="true" /> : l.state === "waiting" ? <Clock className="h-4 w-4" aria-hidden="true" /> : <span aria-hidden="true">{l.lessonNumber}</span>}
                  <span className="sr-only">
                    Lesson {l.lessonNumber}: {l.title}, {LESSON_STATE_LABEL[l.state]}
                  </span>
                </Link>
              </li>
            ))}
          </ol>
        </details>
      )}
    </section>
  );
}

export default function AssessmentView({ tier, subjects }: { tier: StudentTier; subjects: SubjectMap[] }) {
  const young = tier === "tier1";
  return (
    <PageBody audience={young ? "young" : "student"}>
      <PageHeader
        size={young ? "tier1" : "tier2"}
        title={young ? "My learning map" : "My assessment progress"}
        description={young ? "Every star is a lesson you know. Keep going!" : `Your level in each subject, the lessons you've mastered, and when your next ${TERMS.levelTest} is.`}
      />
      {subjects.length === 0 ? (
        <p className="rounded-card-student border border-line bg-white px-6 py-8 font-read text-[17px] text-ink-2 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-300">
          No placements yet. Your tutor will place you on a level after your first assessment.
        </p>
      ) : (
        <div className={`grid gap-6 ${young ? "" : "lg:grid-cols-2"}`}>
          {subjects.map((s) => (
            <SubjectCard key={s.placementId} s={s} tier={tier} />
          ))}
        </div>
      )}
    </PageBody>
  );
}
