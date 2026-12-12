// @featuretrace:tutor-my-day — Tutor Home layout (no hooks): header, four stat tiles, up next (live + next session), help, marking, two charts.
// @featuretrace:help-request — My Day lists open help requests, longest wait first; each row opens its detail page.
// Layer: frontend
// Data flow: MyDayClient (getTutorMyDayData + /api/v1/lesson-marking-queue, refreshed every 60 s) → MyDayView
// Related: lib/tutoring/my-day.ts
//          app/dashboard/tutor/_home/MyDayClient.tsx
//          lib/academic/tutor-actions.ts
// Tests: tests/api/tutor-my-day.test.ts
import Link from "next/link";
import type { SessionMode, SessionStatus, TuitionSubject } from "@prisma/client";
import { AlertTriangle, Armchair, Calendar, ClipboardCheck, Columns2, Hand, Video } from "lucide-react";
import { PageHeader } from "@/components/ui/PageHeader";
import { StatTile } from "@/components/ui/Card";
import { Chip, SubjectChip } from "@/components/ui/Chip";
import { SeatBar } from "@/components/ui/SeatBar";
import { BarChart } from "@/components/charts/BarChart";
import { DivergingBars } from "@/components/charts/DivergingBars";
import { EFFECTIVE_GROUP_SIZE } from "@/lib/tutoring/capacity";
import {
  clock,
  dateEyebrow,
  firstName,
  greeting,
  lessonLine,
  sessionCta,
  sessionMode,
  sessionPhase,
  sessionStatusLabel,
  sessionsDelta,
  upNext,
  shortAge,
  SUBJECT_LABEL,
  waitWords,
  type GapRow,
  type ModeKind,
  type SessionPhase,
} from "@/lib/tutoring/my-day";

/** Dates arrive as Date from the server render and as ISO strings from the 60 s refresh. */
type DateLike = Date | string;
const toDate = (d: DateLike): Date => (d instanceof Date ? d : new Date(d));
const toDateOrNull = (d: DateLike | null | undefined): Date | null => (d ? toDate(d) : null);

/** The fields of getTutorMyDayData() this view reads. */
export interface MyDayViewData {
  todaySessions: {
    id: string;
    title: string;
    status: SessionStatus;
    startTime: DateLike;
    endTime: DateLike | null;
    duration?: number | null;
    sessionMode: SessionMode;
    physicalLocation: string | null;
    studentEnrollments: unknown[];
  }[];
  helpRequests: {
    id: string;
    createdAt: DateLike;
    message: string | null;
    student: { name: string };
    exercise: { title: string } | null;
    session: { title: string } | null;
  }[];
  stats: { sessionsToday: number; activeHelpRequests: number; pendingMarking: number; markingPastSla: number; studentsNeedingAttention: number; totalStudents: number };
  levelGaps: GapRow[];
  weekLoad: GapRow[];
}

/** A row of /api/v1/lesson-marking-queue (only the fields shown here). */
export interface SubmittedLesson {
  id: string;
  completedAt?: DateLike | null;
  student?: { name?: string | null } | null;
  lesson?: { lessonNumber: number; title: string; subject: TuitionSubject | string } | null;
  placement?: { currentAge?: { displayLabel?: string | null } | null } | null;
}

export interface MyDayViewProps {
  data: MyDayViewData;
  toMark: SubmittedLesson[];
  tutorName: string;
  now: Date;
  timeZone: string;
}

const CARD = "rounded-card border border-line bg-white px-[22px] py-5 dark:border-gray-700 dark:bg-gray-800";
const H2 = "text-base font-semibold text-ink dark:text-white";
const LINK = "inline-flex items-center [@media(pointer:coarse)]:min-h-11 text-[13px] font-medium text-[var(--role-ink,#1E4A94)] underline-offset-4 hover:underline dark:text-blue-300";
const EMPTY = "py-3 text-sm text-ink-3 dark:text-gray-400";
const DAY_MS = 86_400_000;

const MODE_ICON: Record<ModeKind, typeof Video> = { room: Armchair, hybrid: Columns2, online: Video };
const PHASE_CHIP: Record<SessionPhase, { bg: string; ink: string }> = {
  live: { bg: "#FDECEA", ink: "#C2362B" },
  done: { bg: "#E9F5EE", ink: "#1F5C39" },
  upcoming: { bg: "#EAF0FA", ink: "#1E4A94" },
  cancelled: { bg: "#F3F1EC", ink: "#4A5260" },
};

/** The design's gap colours (red ≤ −1, orange < 0, green ≥ 0), a step darker so the value labels keep 4.5:1 on the Gray theme too. */
const gapTextTone = (v: number): string => (v <= -1 ? "#C2362B" : v < 0 ? "#A8521A" : "#276B43");

/** What's live and the next session to start; the whole day (plans, registers) is on Today's Sessions. */
function SessionsCard({ sessions, now, timeZone }: { sessions: MyDayViewData["todaySessions"]; now: Date; timeZone: string }) {
  const next = upNext(sessions.map((raw) => ({ ...raw, startTime: toDate(raw.startTime), endTime: toDateOrNull(raw.endTime) })), now);
  const running = sessions.filter((s) => s.status !== "CANCELLED").length;
  return (
    <section id="todays-sessions" aria-labelledby="todays-sessions-h" className={`${CARD} flex scroll-mt-24 flex-col gap-3.5`}>
      <div className="flex flex-wrap items-baseline gap-x-3">
        <h2 id="todays-sessions-h" className={`${H2} flex-1`}>Up next</h2>
        <Link href="/dashboard/tutor/my-day" className={LINK}>
          Today&apos;s sessions{running > 0 ? ` (${running})` : ""}
        </Link>
      </div>
      {next.length === 0 ? (
        <p className={EMPTY}>{running === 0 ? "No sessions today." : "Nothing left to start today."}</p>
      ) : (
        <ul className="flex flex-col gap-3.5">
          {next.map((raw) => {
            const s = { id: raw.id, status: raw.status, startTime: toDate(raw.startTime), endTime: toDateOrNull(raw.endTime), duration: raw.duration };
            const phase = sessionPhase(s);
            const mode = sessionMode(raw.sessionMode, raw.physicalLocation);
            const ModeIcon = MODE_ICON[mode.kind];
            const cta = sessionCta(s);
            const count = raw.studentEnrollments.length;
            const live = phase === "live";
            return (
              <li
                key={raw.id}
                className={`grid grid-cols-[64px_minmax(0,1fr)] items-center gap-x-4 gap-y-3 rounded-[14px] border px-4 py-3.5 sm:grid-cols-[78px_minmax(0,1fr)_auto] ${
                  live ? "border-[#C9D8F0] bg-[#F5F8FD] dark:border-blue-800 dark:bg-blue-950/30" : "border-line bg-white dark:border-gray-700 dark:bg-gray-800"
                }`}
              >
                <p className="flex flex-col font-mono text-[13px]">
                  <span className="font-medium text-ink dark:text-white">{clock(s.startTime, timeZone)}</span>
                  {s.endTime && <span className="text-[11px] text-ink-3 dark:text-gray-400">to {clock(s.endTime, timeZone)}</span>}
                </p>
                <div className="flex min-w-0 flex-col gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="text-[15px] font-semibold text-ink dark:text-white">{raw.title}</h3>
                    <Chip bg={PHASE_CHIP[phase].bg} ink={PHASE_CHIP[phase].ink}>{sessionStatusLabel(s, now)}</Chip>
                  </div>
                  <div className="flex flex-wrap items-center gap-x-3.5 gap-y-1 text-xs text-ink-2 dark:text-gray-300">
                    <span className="inline-flex items-center gap-1.5">
                      <ModeIcon className="h-3.5 w-3.5" aria-hidden="true" />
                      {mode.label}
                    </span>
                    <span className="inline-flex items-center gap-2">
                      <span aria-hidden="true">{count} student{count === 1 ? "" : "s"}</span>
                      <SeatBar count={count} recommended={EFFECTIVE_GROUP_SIZE} />
                    </span>
                  </div>
                </div>
                <Link
                  href={cta.href}
                  className={`col-span-2 inline-flex h-[38px] items-center justify-center whitespace-nowrap rounded-[10px] px-3.5 text-[13px] font-medium transition-colors duration-150 ease-out sm:col-span-1 [@media(pointer:coarse)]:h-11 ${
                    cta.primary
                      ? "bg-role-tutor text-white hover:bg-[#2A58A6]"
                      : "bg-subtle text-ink hover:bg-[#E8E4DC] dark:bg-gray-700 dark:text-white dark:hover:bg-gray-600"
                  }`}
                >
                  {cta.label}
                  <span className="sr-only">: {raw.title}</span>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
      {next.length > 0 && (
        <p className="flex flex-wrap items-center gap-2 text-xs text-ink-3 dark:text-gray-400">
          <span className="h-3 w-1.5 rounded-sm bg-role-tutor" aria-hidden="true" />
          Seat up to the recommended {EFFECTIVE_GROUP_SIZE}
          <span className="ml-2.5 h-3 w-1.5 rounded-sm bg-[#E3A26B]" aria-hidden="true" />
          Above recommended
        </p>
      )}
    </section>
  );
}

function HelpCard({ requests, now }: { requests: MyDayViewData["helpRequests"]; now: Date }) {
  return (
    <section id="help-requests" aria-labelledby="help-requests-h" className={`${CARD} flex scroll-mt-24 flex-col gap-2.5`}>
      <div className="flex flex-wrap items-baseline gap-x-3">
        <h2 id="help-requests-h" className={`${H2} flex-1`}>Help requests</h2>
        <span className="text-xs text-ink-3 dark:text-gray-400">longest wait first</span>
      </div>
      {requests.length === 0 ? (
        <p className={EMPTY}>No one is waiting for help.</p>
      ) : (
        <ul>
          {requests.map((r) => {
            const wait = now.getTime() - toDate(r.createdAt).getTime();
            const recent = wait < 3_600_000;
            return (
              <li key={r.id} className="border-t border-line-soft dark:border-gray-700">
                <Link
                  href={`/dashboard/tutor/help/${r.id}`}
                  className="grid min-h-11 grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 py-2.5 text-ink hover:text-ink dark:text-white"
                >
                  <span className={`h-2 w-2 rounded-full ${recent ? "bg-need-help" : "bg-need-idle"}`} aria-hidden="true" />
                  <span className="flex min-w-0 flex-col gap-0.5">
                    <span className="text-sm font-medium">
                      {r.student.name}
                      {r.session && <span className="text-xs font-normal text-ink-3 dark:text-gray-400"> · {r.session.title}</span>}
                    </span>
                    <span className="truncate font-read text-[13px] text-ink-2 dark:text-gray-300">
                      {r.message ?? r.exercise?.title ?? "Asked for help"}
                    </span>
                  </span>
                  <span className={`font-mono text-xs ${recent ? "text-[#C2362B] dark:text-red-300" : "text-[#A8521A] dark:text-amber-300"}`}>
                    <span className="sr-only">waiting </span>
                    {shortAge(wait)}
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}

function MarkingCard({ items, now }: { items: SubmittedLesson[]; now: Date }) {
  return (
    <section aria-labelledby="to-mark-h" className={`${CARD} flex flex-col gap-2.5`}>
      <div className="flex flex-wrap items-baseline gap-x-3">
        <h2 id="to-mark-h" className={`${H2} flex-1`}>Lessons to mark</h2>
        <Link href="/dashboard/tutor/marking" className={LINK}>Marking queue</Link>
      </div>
      {items.length === 0 ? (
        <p className={EMPTY}>Nothing waiting to be marked.</p>
      ) : (
        <ul>
          {items.map((m) => {
            const done = toDateOrNull(m.completedAt);
            const age = done ? now.getTime() - done.getTime() : null;
            const subject = m.lesson ? SUBJECT_LABEL[m.lesson.subject as TuitionSubject] ?? m.lesson.subject : null;
            return (
              <li key={m.id} className="grid grid-cols-[minmax(0,1fr)_auto_auto] items-center gap-3 border-t border-line-soft py-2.5 text-sm dark:border-gray-700">
                <span className="flex min-w-0 flex-col">
                  <span className="font-medium text-ink dark:text-white">{m.student?.name ?? "Student"}</span>
                  {m.lesson && (
                    <span className="truncate text-xs text-ink-3 dark:text-gray-400">{lessonLine(m.lesson, m.placement?.currentAge?.displayLabel ?? null)}</span>
                  )}
                </span>
                {subject ? <SubjectChip subject={subject} /> : <span />}
                <span className={`w-11 text-right font-mono text-xs ${age !== null && age >= DAY_MS ? "text-[#A8521A] dark:text-amber-300" : "text-ink-3 dark:text-gray-400"}`}>
                  {age !== null && (
                    <>
                      <span className="sr-only">submitted </span>
                      {shortAge(age)}
                      <span className="sr-only"> ago</span>
                    </>
                  )}
                </span>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}

function EmptyChart({ title, text }: { title: string; text: string }) {
  return (
    <section aria-label={title} className={`${CARD} flex flex-col gap-2`}>
      <h2 className={H2}>{title}</h2>
      <p className={EMPTY}>{text}</p>
    </section>
  );
}

export function MyDayView({ data, toMark, tutorName, now, timeZone }: MyDayViewProps) {
  const { todaySessions, helpRequests, stats, levelGaps, weekLoad } = data;
  const sessionTimes = todaySessions.map((s) => ({ id: s.id, status: s.status, startTime: toDate(s.startTime), endTime: toDateOrNull(s.endTime) }));
  const oldestHelp = helpRequests[0] ? now.getTime() - toDate(helpRequests[0].createdAt).getTime() : null;
  const overdue = stats.markingPastSla;
  const name = firstName(tutorName);

  return (
    <div className="flex flex-col gap-6">
      <PageHeader eyebrow={dateEyebrow(now, timeZone)} title={`${greeting(now, timeZone)}${name ? `, ${name}` : ""}`} />

      <section aria-label="Today at a glance" className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatTile href="/dashboard/tutor/my-day" icon={<Calendar />} label="Sessions today" value={stats.sessionsToday} delta={sessionsDelta(sessionTimes, now, timeZone)} />
        <StatTile
          href="/dashboard/tutor/help"
          icon={<Hand />}
          label="Help requests"
          value={stats.activeHelpRequests}
          tone={stats.activeHelpRequests > 0 ? "alert" : "default"}
          delta={oldestHelp !== null ? `Longest waiting ${waitWords(oldestHelp)}` : "No one waiting"}
        />
        <StatTile
          href="/dashboard/tutor/marking"
          icon={<ClipboardCheck />}
          label="To mark"
          value={stats.pendingMarking}
          delta={
            overdue > 0 ? <span className="text-[#A8521A] dark:text-amber-300">{overdue} past 48 h</span> : stats.pendingMarking > 0 ? "All within 48 h" : undefined
          }
        />
        <StatTile
          href="/dashboard/tutor/students"
          icon={<AlertTriangle />}
          label="Need attention"
          value={stats.studentsNeedingAttention}
          delta={`of ${stats.totalStudents} student${stats.totalStudents === 1 ? "" : "s"}`}
        />
      </section>

      <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)]">
        <SessionsCard sessions={todaySessions} now={now} timeZone={timeZone} />
        <div className="flex flex-col gap-5">
          <HelpCard requests={helpRequests} now={now} />
          <MarkingCard items={toMark} now={now} />
        </div>
      </div>

      <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)]">
        {levelGaps.length > 0 ? (
          <DivergingBars title="My students: level vs age" note="Numeracy assessment age minus actual age, years" rows={levelGaps} colorFor={gapTextTone} />
        ) : (
          <EmptyChart title="My students: level vs age" text="None of your students has a numeracy placement and a birth date yet." />
        )}
        {weekLoad.length > 0 ? (
          <BarChart
            title="Students per session"
            note="this week"
            data={weekLoad}
            reference={{ value: EFFECTIVE_GROUP_SIZE, label: `ideal ≤ ${EFFECTIVE_GROUP_SIZE}`, color: "#276B43" }}
            colorFor={(b) => (b.value > EFFECTIVE_GROUP_SIZE ? "#E3A26B" : "#2F62B8")}
            valueLabel="Students"
          />
        ) : (
          <EmptyChart title="Students per session" text="No sessions this week." />
        )}
      </div>
    </div>
  );
}
