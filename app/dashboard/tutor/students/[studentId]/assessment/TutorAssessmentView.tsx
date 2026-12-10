"use client";
// @featuretrace:tutor-assessment — A student's subject assessment results (template C body): level vs age chart, one card per subject with lessons, promotion attempts and level history.
// Layer: frontend
// Data flow: page.tsx (placements as JSON) → level chart (DivergingBars) + subject cards → promote link when ready
// Related: app/dashboard/tutor/students/[studentId]/assessment/page.tsx
//          app/dashboard/tutor/students/[studentId]/assessment/StudentAssessmentClient.tsx (the student's own view; types shared)
//          lib/tutor-students.ts (levelBand, subjectShort)
import { useState } from "react";
import Link from "next/link";
import { ArrowUpCircle, BookOpen, ChevronDown, Clock, Star } from "lucide-react";
import { DivergingBars } from "@/components/charts/DivergingBars";
import { LevelProgress } from "@/components/ui/LevelProgress";
import { Banner } from "@/components/ui/Banner";
import { signed } from "@/components/charts/scale";
import { formatInZone } from "@/lib/academic/timezone";
import { levelBand, subjectShort } from "@/lib/tutor-students";
import { TERMS } from "@/lib/curriculum/terms";
import type { StudentAssessmentClient } from "./StudentAssessmentClient";
import type { ComponentProps } from "react";

type Placement = ComponentProps<typeof StudentAssessmentClient>["placements"][number];

const SUBJECTS = ["ENGLISH", "MATHEMATICS", "SCIENCE", "STEM", "READING", "WRITING"];
const CHANGE_TYPE_LABELS: Record<string, string> = {
  INITIAL_PLACEMENT: "Initial placement",
  PROMOTED: "Promoted",
  LEVEL_SKIPPED: "Level skipped",
  REGRESSED: "Regressed",
  MANUAL_OVERRIDE: "Manual override",
};
const words = (s: string) => s.charAt(0) + s.slice(1).toLowerCase().replace(/_/g, " ");

const gapOf = (p: Placement, chronoAge: number | null) =>
  chronoAge === null ? null : Math.round((p.currentAge.ageYear + p.currentAge.ageMonth / 12 - chronoAge) * 10) / 10;

function Disclosure({ id, icon, title, children }: { id: string; icon: React.ReactNode; title: string; children: React.ReactNode }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="border-t border-line-soft dark:border-gray-700">
      <button
        type="button"
        aria-expanded={open}
        aria-controls={id}
        onClick={() => setOpen((v) => !v)}
        className="flex min-h-11 w-full items-center gap-2 px-5 text-left text-[13px] font-medium text-ink hover:bg-paper dark:text-gray-100 dark:hover:bg-gray-700/40"
      >
        <span aria-hidden="true">{icon}</span>
        <span className="flex-1">{title}</span>
        <ChevronDown className={`h-4 w-4 transition-transform ${open ? "rotate-180" : ""}`} aria-hidden="true" />
      </button>
      {open && (
        <div id={id} className="px-5 pb-4">
          {children}
        </div>
      )}
    </div>
  );
}

function SubjectCard({ p, chronoAge, studentId, timeZone }: { p: Placement; chronoAge: number | null; studentId: string; timeZone: string }) {
  const day = (iso: string) => formatInZone(iso, timeZone, "date");
  const gap = gapOf(p, chronoAge);
  const band = levelBand(gap);
  const graded = p.lessonCompletions.filter((lc) => ["MARKED", "COMPLETED"].includes(lc.status)).length;
  return (
    <li className="overflow-hidden rounded-card border border-line bg-white dark:border-gray-700 dark:bg-gray-800">
      <div className="flex flex-col gap-3 px-5 py-4">
        <div className="flex items-start gap-3">
          <div className="min-w-0 flex-1">
            <h2 className="text-[13px] text-ink-2 dark:text-gray-300">{subjectShort(p.subject)}</h2>
            <p className="text-[26px] font-semibold leading-tight text-ink dark:text-white">
              Level {p.currentAge.displayLabel}
              {p.currentAge.australianYear && <span className="ml-2 text-[13px] font-normal text-ink-2 dark:text-gray-300">{p.currentAge.australianYear}</span>}
            </p>
            {band && (
              <p className="text-[13px] text-ink-2 dark:text-gray-300">
                {band} ({signed(gap ?? 0)} yrs vs age)
              </p>
            )}
          </div>
          {p.readyForPromotion ? (
            <span className="inline-flex items-center gap-1 rounded-full bg-[#E9F5EE] px-2 py-0.5 text-[11px] font-semibold text-[#1F5C39] dark:bg-green-950/50 dark:text-green-200">
              <ArrowUpCircle className="h-3 w-3" aria-hidden="true" />
              Ready to promote
            </span>
          ) : (
            <span className="rounded-full bg-subtle px-2 py-0.5 text-[11px] font-semibold text-ink-2 dark:bg-gray-700 dark:text-gray-200">{words(p.status)}</span>
          )}
        </div>
        <LevelProgress done={Math.min(p.lessonsCompleted, p.lessonsRequired)} total={p.lessonsRequired} label={`${subjectShort(p.subject)} level ${p.currentAge.displayLabel}`} />
        <p className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-ink-2 dark:text-gray-300">
          <span>
            Lesson {Math.min(p.currentLessonNumber, p.lessonsRequired)} of {p.lessonsRequired}
          </span>
          <span>
            {p.lessonsCompleted} / {p.lessonsRequired} mastered
          </span>
          <span>{graded} graded</span>
          {p.initialAge && p.initialAge.id !== p.currentAge.id && <span>Started at {p.initialAge.displayLabel}</span>}
          <span>Placed by {p.placedBy.name ?? "—"}</span>
        </p>
        {p.readyForPromotion && (
          <Link
            href={`/dashboard/tutor/students/${studentId}/promote?placementId=${p.id}&subject=${p.subject}`}
            className="inline-flex min-h-11 items-center justify-center gap-2 self-start rounded-[10px] bg-[var(--role-ink,#1C2430)] px-4 text-sm font-semibold text-white hover:brightness-110 dark:bg-white dark:text-ink"
          >
            Conduct Promotion Test
          </Link>
        )}
      </div>

      <Disclosure id={`lessons-${p.id}`} icon={<BookOpen className="h-4 w-4" />} title={`Lesson breakdown (${p.lessonCompletions.length} tracked)`}>
        {p.lessonCompletions.length === 0 ? (
          <p className="text-sm text-ink-2 dark:text-gray-300">No lessons tracked yet.</p>
        ) : (
          <ul className="grid gap-1.5 sm:grid-cols-2">
            {p.lessonCompletions.map((lc) => (
              <li key={lc.id} className="flex items-center gap-2 rounded-lg bg-paper px-3 py-2 text-xs dark:bg-gray-900">
                <span className="w-8 shrink-0 font-mono text-ink-2 dark:text-gray-300">#{lc.lesson.lessonNumber}</span>
                <span className="flex-1 truncate text-ink dark:text-gray-100">{lc.lesson.title}</span>
                <span className="shrink-0 font-medium text-ink-2 dark:text-gray-300">{words(lc.status)}</span>
                {lc.percentageScore !== null && <span className="shrink-0 font-mono text-ink dark:text-gray-100">{lc.percentageScore}%</span>}
              </li>
            ))}
          </ul>
        )}
      </Disclosure>

      {p.promotionAttempts.length > 0 && (
        <Disclosure id={`attempts-${p.id}`} icon={<Star className="h-4 w-4" />} title={`Promotion attempts (${p.promotionAttempts.length})`}>
          <ul className="flex flex-col gap-1.5">
            {p.promotionAttempts.map((a) => (
              <li key={a.id} className="flex items-center gap-3 rounded-lg bg-paper px-3 py-2 text-[13px] dark:bg-gray-900">
                <span className="flex-1 font-semibold text-ink dark:text-white">
                  {words(a.outcome)}
                  {a.promotedToAge && <span className="ml-2 font-normal text-ink-2 dark:text-gray-300">to {a.promotedToAge.displayLabel}</span>}
                </span>
                {a.percentageScore !== null && <span className="font-mono text-xs">{a.percentageScore}%</span>}
                <span className="text-xs text-ink-2 dark:text-gray-300">{day(a.startedAt)}</span>
              </li>
            ))}
          </ul>
        </Disclosure>
      )}

      {p.historyLog.length > 0 && (
        <Disclosure id={`history-${p.id}`} icon={<Clock className="h-4 w-4" />} title={`Level change history (${p.historyLog.length})`}>
          <ol className="flex flex-col gap-2 border-l-2 border-line-soft pl-4 dark:border-gray-700">
            {p.historyLog.map((e) => (
              <li key={e.id} className="text-xs">
                <p className="font-medium text-ink dark:text-gray-100">
                  {CHANGE_TYPE_LABELS[e.changeType] ?? words(e.changeType)}{" "}
                  <span className="font-normal text-ink-2 dark:text-gray-300">{e.fromAge ? `${e.fromAge.displayLabel} to ${e.toAge.displayLabel}` : `at ${e.toAge.displayLabel}`}</span>
                </p>
                {e.reason && <p className="text-ink-2 dark:text-gray-300">{e.reason}</p>}
                <p className="text-ink-2 dark:text-gray-300">
                  {e.changedBy.name} · {day(e.createdAt)}
                </p>
              </li>
            ))}
          </ol>
        </Disclosure>
      )}
    </li>
  );
}

/** `timeZone`: the centre's (centreTimezone()), so attempt and history dates are the centre's calendar days. */
export function TutorAssessmentView({ student, placements, timeZone }: { student: { id: string; name: string; chronoAge: number | null }; placements: Placement[]; timeZone: string }) {
  const unplaced = SUBJECTS.filter((s) => !placements.some((p) => p.subject === s));
  const chartRows = placements.flatMap((p) => {
    const g = gapOf(p, student.chronoAge);
    return g === null ? [] : [{ label: `${subjectShort(p.subject)} ${p.currentAge.displayLabel}`, value: g }];
  });

  return (
    <>
      <dl className="grid grid-cols-2 gap-3 md:grid-cols-4">
        {[
          ["Active subjects", placements.length],
          ["Ready to promote", placements.filter((p) => p.readyForPromotion).length],
          ["Lessons completed", placements.reduce((a, p) => a + p.lessonsCompleted, 0)],
          ["Age", student.chronoAge ?? "—"],
        ].map(([l, v]) => (
          <div key={l} className="flex flex-col-reverse gap-1 rounded-card border border-line bg-white px-4 py-3.5 dark:border-gray-700 dark:bg-gray-800">
            <dt className="text-xs text-ink-2 dark:text-gray-300">{l}</dt>
            <dd className="text-[26px] font-semibold leading-tight text-ink dark:text-white">{v}</dd>
          </div>
        ))}
      </dl>

      {chartRows.length > 0 && (
        <DivergingBars
          title="Level vs age"
          note={`Each subject's current level minus ${student.name}'s age, in years.`}
          rows={chartRows}
          limit={3}
          axis={["−3 yrs", "at age", "+3 yrs"]}
        />
      )}
      {placements.length > 0 && student.chronoAge === null && <Banner tone="info">Add a date of birth to compare levels with age.</Banner>}

      {placements.length === 0 ? (
        <div className="rounded-card border border-dashed border-line px-6 py-10 text-center dark:border-gray-700">
          <p className="text-base font-semibold text-ink dark:text-white">No placements yet.</p>
          <p className="mt-1 text-sm text-ink-2 dark:text-gray-300">
            {student.name} hasn&apos;t been placed in a subject.{" "}
            <Link href={`/dashboard/tutor/students/${student.id}/checks`} className="font-semibold underline underline-offset-4">
              Give a {TERMS.startingPoint}
            </Link>{" "}
            to place them.
          </p>
        </div>
      ) : (
        <ul className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          {placements.map((p) => (
            <SubjectCard key={p.id} p={p} chronoAge={student.chronoAge} studentId={student.id} timeZone={timeZone} />
          ))}
        </ul>
      )}

      {unplaced.length > 0 && (
        <Banner
          tone="info"
          title={`Not yet placed in ${unplaced.length} subject${unplaced.length > 1 ? "s" : ""}:`}
          action={<Link href={`/dashboard/tutor/students/${student.id}/checks`}>Give a {TERMS.startingPoint}</Link>}
        >
          {unplaced.map(words).join(", ")}.
        </Banner>
      )}
    </>
  );
}
