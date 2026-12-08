// @featuretrace:parent-assessment — Year levels & progress (template C): the selected child, then the dashboard's "How it's going"
// card expanded per subject (Year level, age-expected, lessons, level tests, history) and the tutor stars.
// Pure view: levels arrive as family labels (Year levels); never an assessment age, XP or rank.
// Layer: frontend
// Data flow: page.tsx (Prisma → levelLabel FAMILY, starsForStudent) → ParentAssessmentData → this view
// Related: app/dashboard/parent/assessment/page.tsx
//          app/dashboard/parent/ParentDashboardView.tsx (the compact card)
//          lib/parent-overview.ts
// Tests: tests/api/parent-assessment-view.test.ts
import type { ComponentType } from "react";
import { Award, BookOpen, Calculator, Cpu, FlaskConical, PenLine, Star } from "lucide-react";
import { RecordHeader, PageBody } from "@/components/templates";
import { LevelProgress } from "@/components/ui/LevelProgress";
import { Chip } from "@/components/ui/Chip";
import { TAGS, type LevelChange, type ProgressTag } from "@/lib/parent-overview";

export interface AssessmentSubject {
  id: string;
  subject: string;
  name: string;
  /** Family label only ("Year 4"). */
  level: string;
  expected: string | null;
  tag: ProgressTag | null;
  done: number;
  /** Lessons the level has (R2-1). */
  total: number;
  next: string;
  ready: boolean;
  /** "Started at Year 3 on 3 Feb 2026". */
  started: string | null;
  lessons: { id: string; number: number; title: string; status: string; score: number | null; when: string | null; feedback: string | null }[];
  tests: { id: string; title: string; score: number | null; outcome: string; promotedTo: string | null; when: string }[];
  /** Newest first, told so it agrees with `level` (WF-12: levelStory); `when` is null for a change found only by comparison. */
  history: LevelChange[];
}

export interface ParentAssessmentData {
  child: { name: string; meta: string };
  subjects: AssessmentSubject[];
  stars: { total: number; recent: { id: string; label: string; tutor: string; when: string; note: string | null }[] } | null;
}

const ICONS: Record<string, ComponentType<{ className?: string; "aria-hidden"?: boolean }>> = {
  MATHEMATICS: Calculator,
  ENGLISH: BookOpen,
  READING: BookOpen,
  WRITING: PenLine,
  SCIENCE: FlaskConical,
  STEM: Cpu,
};
const CARD = "rounded-[18px] border border-line bg-white dark:border-gray-700 dark:bg-gray-800";
const EYEBROW = "font-mono text-[11px] uppercase tracking-[0.06em] text-ink-3 dark:text-gray-400";
const SUMMARY = "flex min-h-11 cursor-pointer items-center gap-2 text-[13px] font-medium text-ink-2 hover:text-ink dark:text-gray-300 dark:hover:text-white";

function SubjectPanel({ s }: { s: AssessmentSubject }) {
  const Icon = ICONS[s.subject] ?? BookOpen;
  const tag = s.tag ? TAGS[s.tag] : null;
  return (
    <li className={`${CARD} flex flex-col gap-4 px-6 py-5`}>
      <div className="flex flex-wrap items-center gap-2 text-ink dark:text-white">
        <Icon className="h-[18px] w-[18px] shrink-0" aria-hidden />
        <h3 className="flex-1 text-[17px] font-semibold">{s.name}</h3>
        {s.ready && (
          <Chip bg="#EEECFA" ink="#4E43B8">
            <Award className="mr-1 h-3 w-3" aria-hidden="true" />
            Ready for level test
          </Chip>
        )}
        {tag && <Chip bg={tag.bg} ink={tag.ink} className="text-xs">{tag.label}</Chip>}
      </div>
      <p className="flex flex-wrap items-baseline gap-x-2">
        <span data-testid="level-label" className="text-[30px] font-semibold leading-tight text-ink dark:text-white">{s.level}</span>
        {s.expected && <span className="text-[13px] text-ink-2 dark:text-gray-300">{s.expected}</span>}
      </p>
      <LevelProgress done={s.done} total={s.total} label={`${s.name} lessons at ${s.level}`} color="#5B4FC4" />
      <p className="flex flex-wrap justify-between gap-2 text-[13px] text-ink-2 dark:text-gray-300">
        <span>{s.next}</span>
        <span className="font-mono text-xs">{s.done} / {s.total} lessons</span>
      </p>
      {s.started && <p className="text-xs text-ink-3 dark:text-gray-400">{s.started}</p>}

      {s.history.length > 0 && (
        <div className="border-t border-line-soft pt-3 dark:border-gray-700">
          <p className={EYEBROW}>Level changes</p>
          <ol className="mt-2 flex flex-col gap-2">
            {s.history.map((e) => (
              <li key={e.id} className="flex flex-wrap items-baseline gap-x-2 text-[13px] text-ink dark:text-gray-100">
                <span className="font-semibold">{e.change}</span>
                {e.from ? (
                  <span>
                    <span data-testid="level-label">{e.from}</span> → <span data-testid="level-label">{e.to}</span>
                  </span>
                ) : (
                  <span>
                    at <span data-testid="level-label">{e.to}</span>
                  </span>
                )}
                {e.when && <span className="ml-auto font-mono text-xs text-ink-3 dark:text-gray-400">{e.when}</span>}
                {e.reason && <span className="w-full text-xs text-ink-2 dark:text-gray-300">{e.reason}</span>}
              </li>
            ))}
          </ol>
        </div>
      )}

      {s.tests.length > 0 && (
        <div className="border-t border-line-soft pt-3 dark:border-gray-700">
          <p className={EYEBROW}>Level tests</p>
          <ul className="mt-2 flex flex-col gap-1.5">
            {s.tests.map((a) => (
              <li key={a.id} className="flex flex-wrap items-baseline gap-x-2 text-[13px] text-ink dark:text-gray-100">
                <span className="font-medium">{a.title}</span>
                {a.score !== null && <span className="tabular-nums">{a.score}%</span>}
                <span className="text-ink-2 dark:text-gray-300">{a.outcome}</span>
                {a.promotedTo && (
                  <span>
                    → <span data-testid="level-label">{a.promotedTo}</span>
                  </span>
                )}
                <span className="ml-auto font-mono text-xs text-ink-3 dark:text-gray-400">{a.when}</span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {s.lessons.length > 0 && (
        <details className="border-t border-line-soft pt-1 dark:border-gray-700">
          <summary className={SUMMARY}>
            <BookOpen className="h-4 w-4" aria-hidden="true" />
            {s.lessons.length} lesson{s.lessons.length === 1 ? "" : "s"} at this level
          </summary>
          <ol className="mt-1 flex flex-col divide-y divide-line-soft dark:divide-gray-700">
            {s.lessons.map((l) => (
              <li key={l.id} className="flex flex-wrap items-baseline gap-x-3 py-2 text-[13px]">
                <span className="w-7 font-mono text-xs text-ink-3 dark:text-gray-400">{l.number}</span>
                <span className="min-w-0 flex-1 text-ink dark:text-gray-100">{l.title}</span>
                <span className="text-ink-2 dark:text-gray-300">{l.status}</span>
                {l.score !== null && <span className="tabular-nums font-semibold text-ink dark:text-white">{l.score}%</span>}
                {l.when && <span className="font-mono text-xs text-ink-3 dark:text-gray-400">{l.when}</span>}
                {l.feedback && <span className="w-full pl-10 font-read text-xs text-ink-2 dark:text-gray-300">&ldquo;{l.feedback}&rdquo;</span>}
              </li>
            ))}
          </ol>
        </details>
      )}
    </li>
  );
}

export function ParentAssessmentView({ d }: { d: ParentAssessmentData }) {
  return (
    <PageBody audience="student" gap="gap-[22px]">
      <RecordHeader name={d.child.name} eyebrow="Year levels & progress" meta={d.child.meta} crumb={false} />
      <div className="grid items-start gap-[22px] lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
        <section aria-labelledby="subjects-heading" className="flex flex-col gap-4">
          <h2 id="subjects-heading" className="text-[17px] font-semibold text-ink dark:text-white">Assessment progress by subject</h2>
          {d.subjects.length === 0 ? (
            <p className={`${CARD} px-6 py-8 text-center text-ink-2 dark:text-gray-300`}>
              No Year levels yet. The centre places each subject after the first assessment.
            </p>
          ) : (
            <ul className="flex flex-col gap-4">
              {d.subjects.map((s) => <SubjectPanel key={s.id} s={s} />)}
            </ul>
          )}
        </section>
        {d.stars && (
          <section aria-labelledby="stars-heading" className={`${CARD} flex flex-col gap-3 px-6 py-5`}>
            <div className="flex items-center gap-2">
              <Star className="h-[18px] w-[18px] text-owl" aria-hidden="true" />
              <h2 id="stars-heading" className="flex-1 text-[17px] font-semibold text-ink dark:text-white">Tutor stars</h2>
              <span className="text-[13px] text-ink-2 dark:text-gray-300">{d.stars.total} in total</span>
            </div>
            {d.stars.recent.length === 0 ? (
              <p className="text-[13px] text-ink-2 dark:text-gray-300">No stars yet. Tutors give a star for things like keeping going, a good strategy or helping the group.</p>
            ) : (
              <ul className="flex flex-col divide-y divide-line-soft dark:divide-gray-700">
                {d.stars.recent.map((s) => (
                  <li key={s.id} className="flex flex-col gap-0.5 py-2.5">
                    <span className="flex items-baseline gap-2 text-sm">
                      <span className="flex-1 font-semibold text-ink dark:text-white">{s.label}</span>
                      <span className="font-mono text-xs text-ink-3 dark:text-gray-400">{s.when}</span>
                    </span>
                    <span className="text-xs text-ink-2 dark:text-gray-300">from {s.tutor}</span>
                    {s.note && <span className="font-read text-[13px] text-ink dark:text-gray-100">{s.note}</span>}
                  </li>
                ))}
              </ul>
            )}
          </section>
        )}
      </div>
    </PageBody>
  );
}
