// @featuretrace:parent-session — WF-14: what a parent sees and may do about one session, in plain words (no database).
// Layer: domain
// Data flow: app/dashboard/parent/sessions/[id]/page.tsx (own children's enrolments) → parentPhase / childDetail → ParentSessionDetail;
//            DELETE /api/v1/absences → withdrawCheck; POST /api/tickets {sessionId} → sessionTicketText; parent overview → catchUpLine (centre-scoped)
// Related: components/parent/ParentSessionDetail.tsx
//          app/api/v1/absences/route.ts
//          app/api/tickets/route.ts
//          lib/tutoring/session-report.ts (NEXT_TIME, the released report)
// Tests: tests/api/parent-session.test.ts, tests/api/parent-absence-withdraw.test.ts, tests/api/parent-session-ticket.test.ts
import type { AttendanceStatus, CatchUpStatus, ParentNotice, PlanItemStatus, SessionOutcomeKind, SessionStatus } from "@prisma/client";
import { attendanceWord, type Tone } from "@/lib/parent-sessions";
import { NEXT_TIME, type ReportBody } from "@/lib/tutoring/session-report";
import { sessionEnd } from "@/lib/tutoring/my-day";
import { noticeLabel } from "@/lib/absences";

type SessionTimes = { status: SessionStatus; startTime: Date; endTime: Date | null; duration: number | null };

/** upcoming · live (its time, started or not) · done · cancelled · not-run (past its end, nobody started it: WF-5). */
export type ParentPhase = "upcoming" | "live" | "done" | "cancelled" | "not-run";

export function parentPhase(s: SessionTimes, now: Date): ParentPhase {
  if (s.status === "CANCELLED") return "cancelled";
  if (s.status === "COMPLETED") return "done";
  if (s.status === "LIVE") return "live";
  if (s.startTime > now) return "upcoming";
  return sessionEnd(s) <= now ? "not-run" : "live";
}

export interface ChildInput {
  enrollmentId: string;
  studentId: string;
  name: string;
  /** WF-14b: parentNotice / lateMinutes = the parent said late or joining online. */
  attendance: { status: AttendanceStatus; notes: string | null; parentNotice?: ParentNotice | null; lateMinutes?: number | null } | null;
  planItems: { title: string; status: PlanItemStatus; ageLessonId: string | null }[];
  outcomes: { ageLessonId: string | null; outcome: SessionOutcomeKind }[];
  /** EXTERNAL notes only: the page never loads INTERNAL ones. */
  notes: { content: string; tutorName: string | null; createdAt: Date }[];
  /** RELEASED report only. */
  report: { id: string; body: ReportBody; familyNote: string | null } | null;
}

export interface ChildDetail {
  enrollmentId: string;
  studentId: string;
  first: string;
  attendance: Tone | null;
  work: { title: string; state: string; next: string | null }[];
  notes: { text: string; by: string; when: string }[];
  report: ChildInput["report"];
  canReport: boolean;
  canWithdraw: boolean;
  /** WF-14b: "Late ~15 min" / "Joining online" the parent said; null = nothing said. */
  notice: string | null;
}

const NEUTRAL = { bg: "#F3F1EC", ink: "#4A5260" };
const ITEM_WORD: Record<PlanItemStatus, string> = { DONE: "Done", IN_PROGRESS: "Started", TODO: "Not reached", SKIPPED: "Skipped" };
const PARENT_NOTE = /^Reported by parent/;
const shortDay = (d: Date, tz: string) =>
  new Intl.DateTimeFormat("en-AU", { timeZone: tz, weekday: "short", day: "numeric", month: "short" }).format(d).replace(",", "");
const dayMonth = (d: Date, tz: string) => new Intl.DateTimeFormat("en-AU", { timeZone: tz, day: "numeric", month: "short" }).format(d);
/** What happens next for a lesson, from the tutor's outcome; nothing when there is no decided change. */
const nextTime = (o: SessionOutcomeKind | undefined): string | null => (o && o !== "NOT_ASSESSED" ? NEXT_TIME[o] : null);
const firstName = (name: string) => name.split(" ")[0] || name;

export function childDetail(c: ChildInput, phase: ParentPhase, tz: string): ChildDetail {
  const status = c.attendance?.status ?? null;
  const parentReported = status === "ABSENT" && PARENT_NOTE.test(c.attendance?.notes ?? "");
  const absent = status === "ABSENT" || status === "EXCUSED";
  const notice = noticeLabel(c.attendance);
  const attendance: Tone | null =
    phase === "cancelled"
      ? { label: "Session cancelled", ...NEUTRAL }
      : phase === "not-run"
        ? absent
          ? attendanceWord("SCHEDULED", status)
          : { label: "Waiting for the centre to confirm", ...NEUTRAL }
        : phase === "upcoming" || phase === "live"
          ? absent
            ? { label: "Absence reported", ...NEUTRAL }
            : notice && phase === "upcoming"
              ? { label: `${notice} reported`, ...NEUTRAL }
              : phase === "live"
                ? { label: "In session now", ...NEUTRAL }
                : null
          : attendanceWord("COMPLETED", status);
  // The work: planned (upcoming), or how far it got with what happens next (done). Nothing for a session that didn't run,
  // and a released report replaces the list: it is the reviewed family view.
  const showWork = !c.report && (phase === "upcoming" || phase === "live" || phase === "done");
  const work = showWork
    ? c.planItems.map((i) => ({
        title: i.title,
        state: phase === "done" ? ITEM_WORD[i.status] : "Planned",
        next: phase === "done" ? nextTime(c.outcomes.find((o) => i.ageLessonId && o.ageLessonId === i.ageLessonId)?.outcome) : null,
      }))
    : [];
  return {
    enrollmentId: c.enrollmentId,
    studentId: c.studentId,
    first: firstName(c.name),
    attendance,
    work,
    notes: c.notes.map((n) => ({ text: n.content, by: n.tutorName ?? "Your tutor", when: shortDay(n.createdAt, tz) })),
    report: c.report,
    canReport: phase === "upcoming" && !absent && !notice,
    canWithdraw: phase === "upcoming" && (parentReported || notice !== null),
    notice,
  };
}

export type WithdrawResult = { ok: true } | { ok: false; status: 409; error: string };

/** A parent may take back their own absence report until the session starts. */
export function withdrawCheck(
  s: { status: SessionStatus; startTime: Date },
  record: { status: AttendanceStatus; notes: string | null; parentNotice?: ParentNotice | null } | null,
  now: Date,
): WithdrawResult {
  // WF-14b: a late / joining-online notice (not marked yet) may be taken back the same way.
  const notice = record?.status === "PENDING" && !!record.parentNotice;
  if (notice) return s.status !== "SCHEDULED" || s.startTime <= now ? { ok: false, status: 409, error: "The session has started. Please ask the centre." } : { ok: true };
  if (!record || record.status !== "ABSENT") return { ok: false, status: 409, error: "There is no absence report to withdraw." };
  if (!PARENT_NOTE.test(record.notes ?? "")) return { ok: false, status: 409, error: "The centre recorded this absence. Please ask the centre to change it." };
  if (s.status !== "SCHEDULED" || s.startTime <= now) return { ok: false, status: 409, error: "The session has started. Please ask the centre." };
  return { ok: true };
}

/** The overview's catch-up line. Before the missed session has ended there is nothing to catch up yet. */
export function catchUpLine(cu: { status: CatchUpStatus; dueDate: Date; session: SessionTimes }, now: Date, tz: string): string {
  const missed = dayMonth(cu.session.startTime, tz);
  if (cu.status === "OVERDUE") return `Catch-up for ${missed} was due ${dayMonth(cu.dueDate, tz)}.`;
  if (sessionEnd(cu.session) > now) return `Catch-up for ${missed} will be ready after the session.`;
  return `Catch-up for ${missed} is ready, due ${dayMonth(cu.dueDate, tz)}.`;
}

/** "Ask about this session": the subject and the opening line, written on the server so they always name the right session. */
export function sessionTicketText(a: { child: string; title: string; when: string; tutor: string }): { subject: string; context: string } {
  return {
    subject: `Question about ${firstName(a.child)}'s session on ${a.when}`,
    context: `About ${a.child}'s session "${a.title}" on ${a.when} with ${a.tutor}.`,
  };
}
