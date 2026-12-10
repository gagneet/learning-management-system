// @featuretrace:parent-overview — Parent dashboard (design: Parent Dashboard): child pills, "How {child} is going" subject cards
// with Year levels, level-vs-age line by term, recent sessions with shared tutor notes, next session ("Absent or late?"),
// tutor recognition (latest star), this term, payments.
// Pure view: no data fetching. Never shows assessment ages, XP or ranks.
// @featuretrace:user-guides — GD-3: the progress and next-session cards carry data-tour ids the parent tour points at.
// Layer: frontend
// Data flow: page.tsx (Prisma → lib/parent-overview) → ParentView props → this view
// Related: app/dashboard/parent/page.tsx
//          app/dashboard/parent/ChildPills.tsx
//          lib/parent-overview.ts
//          components/parent/ReportAbsenceButton.tsx
// Tests: tests/api/parent-dashboard-view.test.ts
import Link from "next/link";
import type { ComponentType } from "react";
import { Armchair, BookOpen, Calculator, Cpu, FlaskConical, MonitorSmartphone, PenLine, RefreshCw, Star, Video } from "lucide-react";
import { LevelProgress } from "@/components/ui/LevelProgress";
import { LineChart } from "@/components/charts/LineChart";
import { SERIES } from "@/lib/design/tokens";
import { TAGS, yearShort, type ProgressTag } from "@/lib/parent-overview";
import ReportAbsenceButton from "@/components/parent/ReportAbsenceButton";
import { ChildPills, type ChildPill } from "./ChildPills";

export interface SubjectCard {
  subject: string;
  name: string;
  /** Family label only ("Year 4", "Year level pending"). */
  level: string;
  /** "Age-expected: Year 5" (null without a date of birth). */
  expected: string | null;
  tag: ProgressTag | null;
  done: number;
  /** Lessons the level has (R2-1). */
  total: number;
  next: string;
  /** WF-12: the latest level change, agreeing with `level` ("Moved up from Year 3 · 2 Dec 2026"). */
  change?: string | null;
}

export interface RecentSession {
  id: string;
  day: string;
  mode: string;
  title: string;
  /** Only notes shared with parents (EXTERNAL). */
  note: { text: string; by: string } | null;
  tutor: string;
  /** "Attended", "Late", "Absent", "Excused" once the register is taken; null before. */
  attendance?: string | null;
}

export interface ParentView {
  child: { id: string; first: string };
  kids: ChildPill[];
  subjects: SubjectCard[];
  chart: { subject: string; labels: string[]; level: (number | null)[]; expected: (number | null)[]; min: number; max: number } | null;
  sessions: RecentSession[];
  next: {
    when: string;
    where: string;
    mode: string;
    sessionId: string;
    /** Scheduled and not started yet (a LIVE session can't be reported). */
    canReport: boolean;
    /** The child is already marked absent or excused for it. */
    reported: boolean;
    /** WF-14b: "Late ~15 min" / "Joining online" the parent said. */
    notice?: string | null;
    /** WF-14b: the dialog may offer "joining online" (hybrid with a link). */
    online?: boolean;
    /** "Mon 7 Dec · 4:00 PM · Maths & Reading" for the dialog. */
    label: string;
    /** WF-14: the session is on now (LIVE). */
    live?: boolean;
  } | null;
  /** The child's latest tutor star (null hides the card). Never XP or ranks. */
  recognition: { label: string; note: string | null; by: string; when: string; term: string | null } | null;
  /** "11 / 12", or a sentence when there is nothing to count ("No homework set this term"). */
  term: { attended: string; homework: string; catchup: string | null };
  /** `action` is "Pay now" only when the centre has set payment instructions (WF-12); `href` opens the soonest invoice. */
  payments: { amount: string; due: string | null; what: string; href: string; action: "Pay now" | "View invoice" } | null;
}

const ICONS: Record<string, ComponentType<{ className?: string; "aria-hidden"?: boolean }>> = {
  MATHEMATICS: Calculator,
  ENGLISH: BookOpen,
  READING: BookOpen,
  WRITING: PenLine,
  SCIENCE: FlaskConical,
  STEM: Cpu,
};
const MODE_ICON: Record<string, ComponentType<{ className?: string; "aria-hidden"?: boolean }>> = { Online: Video, Hybrid: MonitorSmartphone };

const CARD = "rounded-[18px] border border-line bg-white dark:border-gray-700 dark:bg-gray-800";
const H2 = "text-[17px] font-semibold text-ink dark:text-white";
const LINK = "inline-flex min-h-11 items-center text-sm font-medium text-[#3A3190] underline-offset-4 hover:underline dark:text-indigo-300";
// Due dates in amber; one shade darker on the Gray theme's dimmed cards keeps 4.5:1.
const AMBER = "text-[#B45309] dark:text-amber-300 [.theme-gray_&]:text-[#92400E]";

function Subject({ s }: { s: SubjectCard }) {
  const Icon = ICONS[s.subject] ?? BookOpen;
  const tag = s.tag ? TAGS[s.tag] : null;
  return (
    <li className="flex flex-col gap-3 rounded-[14px] bg-[#F8F7FD] px-5 py-[18px] dark:bg-gray-700">
      <div className="flex items-center gap-2 text-ink dark:text-white">
        <Icon className="h-[18px] w-[18px] shrink-0" aria-hidden />
        <h3 className="flex-1 text-[15px] font-semibold">{s.name}</h3>
        {tag && (
          <span className="rounded-full px-2.5 py-[3px] text-xs font-semibold" style={{ background: tag.bg, color: tag.ink }}>
            {tag.label}
          </span>
        )}
      </div>
      <p className="flex flex-wrap items-baseline gap-x-2">
        <span data-testid="level-label" className="text-[30px] font-semibold leading-tight text-ink dark:text-white">{s.level}</span>
        {s.expected && <span className="text-[13px] text-ink-2 dark:text-gray-300">{s.expected}</span>}
      </p>
      <LevelProgress done={s.done} total={s.total} label={`${s.name} lessons at ${s.level}`} color="#5B4FC4" />
      <p className="text-[13px] text-ink-2 dark:text-gray-300">{s.next}</p>
      {s.change && <p className="text-xs text-ink-3 dark:text-gray-400">{s.change}</p>}
    </li>
  );
}

/** A count ("7 / 8") with its label, or the sentence that says there is nothing to count (WF-12). */
function TermFigure({ value, label, name }: { value: string; label: string; name: string }) {
  if (!/^\d+ \/ \d+$/.test(value)) {
    return (
      <div>
        <dt className="sr-only">{name}</dt>
        <dd className="text-[13px] text-ink-2 dark:text-gray-300">{value}</dd>
      </div>
    );
  }
  return (
    <div className="flex flex-col-reverse gap-0.5">
      <dt className="text-[13px] text-ink-2 dark:text-gray-300">{label}</dt>
      <dd className="text-[26px] font-semibold text-ink dark:text-white">{value}</dd>
    </div>
  );
}

export function ParentDashboardView({ v }: { v: ParentView }) {
  return (
    <div className="flex flex-col gap-[22px]">
      {v.kids.length > 1 && <ChildPills kids={v.kids} selectedId={v.child.id} />}

      <div className="grid items-start gap-[22px] lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
        <div className="flex flex-col gap-[22px]">
          <section data-tour="parent-4-progress" className={`${CARD} flex flex-col gap-[18px] px-[26px] py-6`} aria-labelledby="how-going">
            <div className="flex flex-wrap items-baseline gap-x-2.5">
              <h1 id="how-going" className="flex-1 text-xl font-semibold text-ink dark:text-white">How {v.child.first} is going</h1>
              <span className="text-[13px] text-ink-3 dark:text-gray-400">updated after each session</span>
            </div>
            {v.subjects.length ? (
              <ul className="grid gap-4 sm:grid-cols-2">
                {v.subjects.map((s) => (
                  <Subject key={s.subject} s={s} />
                ))}
              </ul>
            ) : (
              <p className="text-sm text-ink-2 dark:text-gray-300">
                {v.child.first} hasn&apos;t been placed at a level yet. A tutor does this after a short diagnostic assessment.
              </p>
            )}
            {v.chart && (
              <LineChart
                bare
                headingLevel="h3"
                title={`${v.chart.subject} level compared with age-expected`}
                xLabels={v.chart.labels}
                series={[
                  { label: v.chart.subject, color: "#5B4FC4", values: v.chart.level },
                  { label: "Age-expected", color: SERIES.reference, values: v.chart.expected, dashed: true, step: true },
                ]}
                min={v.chart.min}
                max={v.chart.max}
                ticks={v.chart.max - v.chart.min}
                format={yearShort}
              />
            )}
            <Link href="/dashboard/parent/assessment" className={`${LINK} self-start`}>
              Year levels &amp; progress
            </Link>
          </section>

          <section className={`${CARD} flex flex-col px-[26px] py-6`}>
            <div className="mb-2 flex items-center">
              <h2 className="flex-1 text-xl font-semibold text-ink dark:text-white">Recent sessions</h2>
              <Link href="/dashboard/parent/sessions" className={LINK}>All sessions</Link>
            </div>
            {v.sessions.length === 0 ? (
              <p className="py-2 text-sm text-ink-2 dark:text-gray-300">No sessions yet. Notes from {v.child.first}&apos;s tutor appear here after each session.</p>
            ) : (
              <ul>
                {v.sessions.map((s) => {
                  const ModeIcon = MODE_ICON[s.mode] ?? Armchair;
                  return (
                    <li key={s.id} className="grid grid-cols-[96px_minmax(0,1fr)] gap-[18px] border-t border-line-soft py-3.5 dark:border-gray-700">
                      <div className="flex flex-col gap-1">
                        <span className="text-sm font-semibold text-ink dark:text-white">{s.day}</span>
                        <span className="flex items-center gap-1 text-xs text-ink-3 dark:text-gray-400">
                          <ModeIcon className="h-3 w-3" aria-hidden />
                          {s.mode}
                        </span>
                      </div>
                      <div className="flex flex-col gap-1.5">
                        <span className="text-sm font-medium text-ink dark:text-white">
                          {s.title}
                          {s.attendance && <span className="ml-2 text-xs font-normal text-ink-2 dark:text-gray-300">· {s.attendance}</span>}
                        </span>
                        {s.note ? (
                          <>
                            <p className="font-read text-[15px] leading-normal text-[#33394A] dark:text-gray-200">{s.note.text}</p>
                            <span className="text-xs text-ink-3 dark:text-gray-400">{s.note.by}, tutor</span>
                          </>
                        ) : (
                          <span className="text-xs text-ink-3 dark:text-gray-400">With {s.tutor}</span>
                        )}
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>
        </div>

        <div className="flex flex-col gap-[22px]">
          <section data-tour="parent-5-next-session" className="flex flex-col gap-2.5 rounded-[18px] bg-role-parent px-6 py-[22px] text-white" aria-labelledby="next-session">
            <h2 id="next-session" className="text-[13px] font-normal">{v.next?.live ? "In session now" : "Next session"}</h2>
            {v.next ? (
              <>
                <p className="text-xl font-semibold">{v.next.when}</p>
                <p className="text-sm">{v.next.where}</p>
                {(v.next.canReport || v.next.reported || v.next.notice) && (
                  <div className="mt-1.5 flex flex-wrap gap-2">
                    <ReportAbsenceButton
                      variant="onRole"
                      sessionId={v.next.sessionId}
                      studentId={v.child.id}
                      childName={v.child.first}
                      sessionLabel={v.next.label}
                      reported={v.next.reported}
                      notice={v.next.notice}
                      online={v.next.online}
                    />
                  </div>
                )}
              </>
            ) : (
              <p className="text-base font-semibold">No sessions booked yet.</p>
            )}
          </section>

          {v.recognition && (
            <section className={`${CARD} flex flex-col gap-3 px-6 py-[22px]`} aria-labelledby="recognition">
              <div className="flex items-center gap-2.5">
                <Star className="h-[18px] w-[18px] text-[#A87A0B] dark:text-amber-300" aria-hidden="true" />
                <h2 id="recognition" className={`${H2} flex-1`}>Tutor recognition</h2>
              </div>
              <p className="text-sm font-semibold text-ink dark:text-white">{v.recognition.label}</p>
              {v.recognition.note && (
                <blockquote className="font-read text-base leading-normal text-ink dark:text-gray-100">&ldquo;{v.recognition.note}&rdquo;</blockquote>
              )}
              <p className="text-xs text-ink-3 dark:text-gray-400">
                {v.recognition.by} · {v.recognition.when}
              </p>
              {v.recognition.term && <p className="text-[13px] text-ink-2 dark:text-gray-300">{v.recognition.term}</p>}
            </section>
          )}

          <section className={`${CARD} flex flex-col gap-3.5 px-6 py-[22px]`}>
            <h2 className={H2}>This term</h2>
            <dl className="grid grid-cols-2 gap-3">
              <TermFigure value={v.term.attended} label="sessions attended" name="Sessions" />
              <TermFigure value={v.term.homework} label="homework done" name="Homework" />
            </dl>
            {v.term.catchup && (
              <p className="flex items-center gap-2.5 rounded-xl bg-[#FDF1E6] px-3.5 py-3 text-[13px] text-[#7E3D12] dark:bg-orange-950/40 dark:text-orange-100">
                <RefreshCw className="h-4 w-4 shrink-0" aria-hidden="true" />
                {v.term.catchup}
              </p>
            )}
          </section>

          <section className={`${CARD} flex flex-col gap-3 px-6 py-[22px]`}>
            <div className="flex items-center">
              <h2 className={`${H2} flex-1`}>Payments</h2>
              <Link href="/dashboard/parent/payments?show=paid" className={LINK}>History</Link>
            </div>
            {v.payments ? (
              <>
                <div className="flex items-center gap-3">
                  <div className="flex flex-1 flex-col">
                    <span className="text-sm font-medium text-ink dark:text-white">{v.payments.what}</span>
                    {v.payments.due && <span className={`text-xs ${AMBER}`}>{v.payments.due}</span>}
                  </div>
                  <strong className="text-xl font-semibold text-ink dark:text-white">{v.payments.amount}</strong>
                </div>
                <Link
                  href={v.payments.href}
                  className="flex h-[46px] items-center justify-center rounded-xl bg-ink text-sm font-medium text-white hover:bg-[#0F151E] dark:bg-white dark:text-ink dark:hover:bg-gray-100"
                >
                  {v.payments.action}
                </Link>
              </>
            ) : (
              <p className="text-sm text-ink-2 dark:text-gray-300">Nothing to pay right now.</p>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}
