"use client";
// @featuretrace:tutor-assessment — Printable assessment progress report (template H): summary, per-subject detail with the 25-lesson grid, meeting notes on paper.
// Layer: frontend
// Data flow: report/page.tsx (placements, profile; staff in the centre or the student's parent) → DocPage → window.print / copy link for the parent
// Related: app/dashboard/tutor/students/[studentId]/assessment/report/page.tsx
//          components/templates/DocPage.tsx
import { useState, type CSSProperties } from "react";
import { ArrowUpCircle, Link2, Printer } from "lucide-react";
import { DocPage, primaryButton, secondaryButton } from "@/components/templates";
import { formatInZone } from "@/lib/academic/timezone";


interface AcademicProfile {
  chronologicalAge: number | null;
  readingAge: number | null;
  numeracyAge: number | null;
  spellingAge: number | null;
}

interface LessonCompletion {
  status: string;
  lesson: {
    lessonNumber: number;
    title: string;
    difficultyScore: number;
  };
}

interface HistoryEntry {
  changeType: string;
  reason: string | null;
  testScore: number | null;
  createdAt: string;
  fromAge: { displayLabel: string } | null;
  toAge: { displayLabel: string };
  changedBy: { name: string | null; role: string };
}

interface PromotionAttempt {
  outcome: string;
  percentageScore: number | null;
  startedAt: string;
  promotionTest: {
    title: string;
    totalMarks: number;
    passingScore: number;
  } | null;
  promotedToAge: { displayLabel: string } | null;
}

interface Placement {
  id: string;
  subject: string;
  lessonsCompleted: number;
  /** Lessons the current level has (R2-1). */
  lessonsRequired: number;
  status: string;
  readyForPromotion: boolean;
  placedAt: string;
  placementMethod: string;
  placementNotes: string | null;
  currentAge: { displayLabel: string; australianYear: string | null };
  initialAge: { displayLabel: string } | null;
  placedBy: { name: string | null; role: string };
  lessonCompletions: LessonCompletion[];
  historyLog: HistoryEntry[];
  promotionAttempts: PromotionAttempt[];
}

interface Props {
  student: {
    id: string;
    name: string;
    email: string;
    academicProfile: AcademicProfile | null;
    center: { name: string };
  };
  placements: Placement[];
  reportGeneratedBy: { name: string | null; role: string };
  reportDate: string;
  /** The student's centre zone (centreTimezone()): dates are that centre's calendar days. */
  timeZone: string;
  /** Staff viewing a student who has a parent account: offer "Share with parent". */
  canShare?: boolean;
}


const EXACT = { printColorAdjust: "exact", WebkitPrintColorAdjust: "exact" } as CSSProperties;

/** Lesson cell tints with readable numbers; the legend gives each a word. */
const LESSON_CELL: Record<string, { bg: string; ink: string; label: string }> = {
  NOT_STARTED: { bg: "#EFECE5", ink: "#4A5260", label: "Not started" },
  IN_PROGRESS: { bg: "#EAF0FA", ink: "#1E4A94", label: "In progress" },
  SUBMITTED: { bg: "#FCF5DD", ink: "#6B4E05", label: "Submitted" },
  MARKED: { bg: "#2E7D4F", ink: "#FFFFFF", label: "Marked" },
  NEEDS_REVISION: { bg: "#FDECEA", ink: "#9B2A20", label: "Needs revision" },
};

const CHANGE_TYPE_LABELS: Record<string, string> = {
  INITIAL_PLACEMENT: "Initial placement",
  PROMOTED: "Promoted",
  LEVEL_SKIPPED: "Level skipped",
  REGRESSED: "Regressed",
  MANUAL_OVERRIDE: "Manual override",
};

const words = (s: string) => s.charAt(0) + s.slice(1).toLowerCase().replace(/_/g, " ");
const formatRole = (role: string) => role.replace(/_/g, " ").toLowerCase().replace(/\b\w/g, (c) => c.toUpperCase());
const label = "font-mono text-[11px] uppercase tracking-[0.06em] text-ink-3 dark:text-gray-400";

function LessonGrid({ lessonCompletions, total }: { lessonCompletions: LessonCompletion[]; total: number }) {
  const cells = Array.from({ length: total }, (_, i) => {
    const lc = lessonCompletions.find((l) => l.lesson.lessonNumber === i + 1);
    return { n: i + 1, status: lc?.status ?? "NOT_STARTED", title: lc?.lesson.title ?? `Lesson ${i + 1}` };
  });
  const counts = Object.entries(LESSON_CELL)
    .map(([k, v]) => [v.label, cells.filter((c) => (LESSON_CELL[c.status] ? c.status : "NOT_STARTED") === k).length] as const)
    .filter(([, n]) => n > 0)
    .map(([l, n]) => `${n} ${l.toLowerCase()}`)
    .join(", ");
  return (
    <div>
      <div role="img" aria-label={`Lessons 1 to ${total}: ${counts}`} className="grid max-w-[260px] grid-cols-5 gap-1">
        {cells.map((c) => {
          const t = LESSON_CELL[c.status] ?? LESSON_CELL.NOT_STARTED;
          return (
            <span key={c.n} title={`#${c.n} ${c.title}: ${t.label}`} className="flex aspect-square items-center justify-center rounded-[4px] font-mono text-[10px] font-semibold" style={{ background: t.bg, color: t.ink, ...EXACT }}>
              {c.n}
            </span>
          );
        })}
      </div>
      <ul className="mt-2 flex flex-wrap gap-x-4 gap-y-1">
        {Object.values(LESSON_CELL).map((t) => (
          <li key={t.label} className="flex items-center gap-1.5 text-xs text-ink-2 dark:text-gray-300">
            <span className="inline-block h-3 w-3 rounded-sm border border-line" style={{ background: t.bg, ...EXACT }} aria-hidden="true" />
            {t.label}
          </li>
        ))}
      </ul>
    </div>
  );
}

function PlacementDetail({ placement, timeZone }: { placement: Placement; timeZone: string }) {
  const formatDate = (iso: string) => formatInZone(iso, timeZone, "date");
  const graded = placement.lessonCompletions.filter((lc) => ["MARKED", "COMPLETED"].includes(lc.status)).length;
  return (
    <section id={`subject-${placement.id}`} aria-labelledby={`subject-${placement.id}-title`} className="flex scroll-mt-24 flex-col gap-4 border-t border-line-soft pt-5 break-inside-avoid dark:border-gray-700">
      <h2 id={`subject-${placement.id}-title`}>{words(placement.subject)}</h2>
      <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
        <div className="flex flex-col gap-3">
          <dl className="flex flex-wrap gap-6">
            <div>
              <dt className={label}>Current level</dt>
              <dd className="text-2xl font-semibold text-ink dark:text-white">{placement.currentAge.displayLabel}</dd>
              {placement.currentAge.australianYear && <dd className="text-[13px] text-ink-2 dark:text-gray-300">{placement.currentAge.australianYear}</dd>}
            </div>
            {placement.initialAge && placement.initialAge.displayLabel !== placement.currentAge.displayLabel && (
              <div>
                <dt className={label}>Started at</dt>
                <dd className="text-lg font-semibold text-ink-2 dark:text-gray-200">{placement.initialAge.displayLabel}</dd>
              </div>
            )}
          </dl>
          <p className="text-[13px] text-ink-2 dark:text-gray-300">
            <strong className="text-ink dark:text-white">{placement.lessonsCompleted}</strong> of {placement.lessonsRequired} mastered · <strong className="text-ink dark:text-white">{graded}</strong> graded
          </p>
          <p className={label}>Lesson progress (1–{placement.lessonsRequired})</p>
          <LessonGrid lessonCompletions={placement.lessonCompletions} total={placement.lessonsRequired} />
        </div>
        <div className="flex flex-col gap-4 text-[13px]">
          <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 text-ink-2 dark:text-gray-300">
            <dt className="font-medium text-ink dark:text-gray-100">Placed</dt>
            <dd>
              {formatDate(placement.placedAt)} by {placement.placedBy.name ?? "—"} ({formatRole(placement.placedBy.role)})
            </dd>
            <dt className="font-medium text-ink dark:text-gray-100">Method</dt>
            <dd>{words(placement.placementMethod)}</dd>
            {placement.placementNotes && (
              <>
                <dt className="font-medium text-ink dark:text-gray-100">Notes</dt>
                <dd>{placement.placementNotes}</dd>
              </>
            )}
          </dl>
          {placement.promotionAttempts.length > 0 && (
            <div>
              <h3 className={`${label} mb-2`}>Promotion attempts</h3>
              <ul className="flex flex-col divide-y divide-line-soft dark:divide-gray-700">
                {placement.promotionAttempts.map((a, i) => (
                  <li key={i} className="flex flex-wrap items-center gap-x-3 py-1.5">
                    <span className="flex-1 font-semibold text-ink dark:text-white">
                      {words(a.outcome)}
                      {a.promotedToAge && <span className="ml-1 font-normal text-ink-2 dark:text-gray-300">to {a.promotedToAge.displayLabel}</span>}
                    </span>
                    <span className="text-xs text-ink-2 dark:text-gray-300">
                      {a.percentageScore !== null && <span className="mr-2 font-mono text-ink dark:text-gray-100">{a.percentageScore}%</span>}
                      {a.promotionTest && `pass ${a.promotionTest.passingScore}% · `}
                      {formatDate(a.startedAt)}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          )}
          {placement.historyLog.length > 0 && (
            <div>
              <h3 className={`${label} mb-2`}>Level history</h3>
              <ol className="flex flex-col gap-1.5 border-l-2 border-line-soft pl-3 dark:border-gray-700">
                {placement.historyLog.map((e, i) => (
                  <li key={i} className="text-xs text-ink-2 dark:text-gray-300">
                    <span className="font-medium text-ink dark:text-gray-100">{CHANGE_TYPE_LABELS[e.changeType] ?? words(e.changeType)}</span>{" "}
                    {e.fromAge ? `${e.fromAge.displayLabel} to ${e.toAge.displayLabel}` : `at ${e.toAge.displayLabel}`}
                    {e.testScore !== null && ` (${e.testScore}%)`} · {formatDate(e.createdAt)}
                    {e.reason && <span className="block italic">{e.reason}</span>}
                  </li>
                ))}
              </ol>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}

export function AssessmentReportClient({ student, placements, reportGeneratedBy, reportDate, timeZone, canShare = false }: Props) {
  const [shared, setShared] = useState("");
  const totalCompleted = placements.reduce((sum, p) => sum + p.lessonsCompleted, 0);
  const readyCount = placements.filter((p) => p.readyForPromotion).length;
  const profile = student.academicProfile;

  const share = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setShared("Link copied. The parent can open it when signed in to their account.");
    } catch {
      setShared(`Copy this link for the parent: ${window.location.href}`);
    }
  };

  return (
    <>
      <style>{`
        @media print {
          @page { margin: 18mm 14mm; }
          * { -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important; }
          .dark main#main-content article { background: #ffffff !important; }
          .dark main#main-content article :where(p, span, dt, dd, h1, h2, h3, li, strong) { color: #111827 !important; }
        }
      `}</style>
      <DocPage
        eyebrow={`${student.center.name} · Confidential`}
        title="Assessment Progress Report"
        meta={`${student.name} · generated ${reportDate} by ${reportGeneratedBy.name ?? "a staff member"} (${formatRole(reportGeneratedBy.role)})`}
        contents={[
          { id: "summary", label: "Summary" },
          ...placements.map((p) => ({ id: `subject-${p.id}`, label: words(p.subject) })),
        ]}
        actions={
          <>
            {canShare && (
              <button type="button" onClick={share} className={secondaryButton}>
                <Link2 className="h-4 w-4" aria-hidden="true" />
                Share with parent
              </button>
            )}
            <button type="button" onClick={() => window.print()} className={primaryButton}>
              <Printer className="h-4 w-4" aria-hidden="true" />
              Print Report
            </button>
          </>
        }
      >
        <p role="status" className="text-[13px] text-need-ok empty:hidden print:hidden dark:text-green-300">
          {shared}
        </p>

        <section id="summary" aria-labelledby="summary-title" className="flex scroll-mt-24 flex-col gap-4">
          <h2 id="summary-title">Summary</h2>
          <dl className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {[
              ["Age", profile?.chronologicalAge],
              ["Reading age", profile?.readingAge],
              ["Numeracy age", profile?.numeracyAge],
              ["Spelling age", profile?.spellingAge],
            ].map(([l, v]) => (
              <div key={l as string} className="rounded-[12px] border border-line px-3 py-2.5 dark:border-gray-700">
                <dt className={label}>{l}</dt>
                <dd className="text-xl font-semibold text-ink dark:text-white">{v != null ? `${v} y` : "—"}</dd>
              </div>
            ))}
          </dl>
          <p className="text-[13px] text-ink-2 dark:text-gray-300">
            <strong className="text-ink dark:text-white">{placements.length}</strong> active subjects · <strong className="text-ink dark:text-white">{totalCompleted}</strong> lessons completed
            {readyCount > 0 && (
              <>
                {" "}· <strong className="text-ink dark:text-white">{readyCount}</strong> ready for promotion
              </>
            )}
          </p>
          {placements.length === 0 ? (
            <p className="text-ink-2 dark:text-gray-300">No active subject placements recorded for this student.</p>
          ) : (
            <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {placements.map((p) => (
                <li key={p.id} className="flex flex-col gap-2 rounded-[12px] border border-line px-4 py-3 break-inside-avoid dark:border-gray-700">
                  <p className={label}>{words(p.subject)}</p>
                  <p className="text-xl font-semibold leading-tight text-ink dark:text-white">
                    {p.currentAge.displayLabel}
                    {p.currentAge.australianYear && <span className="ml-2 text-xs font-normal text-ink-2 dark:text-gray-300">{p.currentAge.australianYear}</span>}
                  </p>
                  <div className="h-1.5 overflow-hidden rounded-full bg-[#EFECE5]" style={EXACT} aria-hidden="true">
                    <span className="block h-full rounded-full bg-[#0E7C86]" style={{ width: `${Math.min(100, (p.lessonsCompleted / Math.max(1, p.lessonsRequired)) * 100)}%`, ...EXACT }} />
                  </div>
                  <p className="text-xs text-ink-2 dark:text-gray-300">
                    {p.lessonsCompleted} / {p.lessonsRequired} lessons · {words(p.status)}
                  </p>
                  {p.readyForPromotion && (
                    <p className="flex items-center gap-1 text-xs font-semibold text-[#1F5C39] dark:text-green-300">
                      <ArrowUpCircle className="h-3.5 w-3.5" aria-hidden="true" />
                      Ready for promotion
                    </p>
                  )}
                </li>
              ))}
            </ul>
          )}
        </section>

        {placements.map((p, i) => (
          <div key={p.id} className={i > 0 ? "print:break-before-page" : ""}>
            <PlacementDetail placement={p} timeZone={timeZone} />
          </div>
        ))}

        {/* Paper only: room for the meeting. */}
        <section className="hidden break-before-page print:block" aria-hidden="true">
          <h2>Meeting notes and next steps</h2>
          <p className="text-xs italic">For the tutor during the parent–teacher meeting. These notes are not stored digitally.</p>
          {Array.from({ length: 12 }).map((_, i) => (
            <div key={i} className="mb-5 h-6 border-b border-line" />
          ))}
          <div className="mt-10 grid grid-cols-2 gap-10">
            <p className="border-t border-line-hover pt-1 text-xs">Tutor signature and date</p>
            <p className="border-t border-line-hover pt-1 text-xs">Parent or guardian signature and date</p>
          </div>
        </section>
      </DocPage>
    </>
  );
}
