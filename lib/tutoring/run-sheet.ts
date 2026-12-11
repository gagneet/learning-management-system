// @featuretrace:todays-sessions — Today's Sessions run-sheet rules: what each session needs before (plans, labels, absences, catch-ups) and after (register, paper).
// Layer: domain
// Data flow: loadTodaysSessions rows → runSheetChecks / rosterRows / sheetSummary → TodaysSessions page (centre-scoped)
// Related: lib/tutoring/run-sheet-load.ts
//          app/dashboard/tutor/my-day/page.tsx
//          lib/tutoring/my-day.ts (sessionPhase, upNext)
// WF-14b: a parent's late / joining-online notice shows as a roster chip and a "Told us" line (noticeLabel).
// Tests: tests/api/todays-sessions.test.ts, tests/api/parent-absence-notice.test.ts
import type { AttendanceStatus, ParentNotice, PlanItemKind, PlanItemStatus, SessionMode, SessionStatus } from "@prisma/client";
import { isAbsent, noticeLabel } from "@/lib/absences";
import { sessionEnd, sessionPhase } from "@/lib/tutoring/my-day";
import { needsWrapUp } from "@/lib/tutoring/wrap-up";

export interface RunSheetSession {
  id: string;
  title: string;
  status: SessionStatus;
  sessionMode: SessionMode;
  physicalLocation: string | null;
  meetingLink: string | null;
  startTime: Date;
  endTime: Date | null;
  duration: number | null;
  maxStudents: number | null;
  /** Read for the centre view (supervisors), where sessions belong to different tutors. */
  tutor?: { id: string; name: string | null };
  studentEnrollments: {
    id: string;
    student: { id: string; name: string | null };
    planItems: { kind: PlanItemKind; title: string; status: PlanItemStatus }[];
    _count: { paperWork: number };
    /** WF-3b: the student's part ended early (null: with the session). */
    endedAt: Date | null;
    /** WF-3b: wrap-up saved (null on an ended session: outstanding). */
    wrapUpAt: Date | null;
  }[];
  /** parentNotice / lateMinutes (WF-14b): the parent said late or joining online. */
  attendanceRecords: { studentId: string; status: AttendanceStatus; parentNotice?: ParentNotice | null; lateMinutes?: number | null }[];
}

export type CheckTone = "ok" | "warn" | "info";
export interface Check {
  key: "plans" | "labels" | "absent" | "notices" | "catchups" | "resolve" | "register" | "wrapup" | "paper";
  label: string;
  tone: CheckTone;
  href?: string;
}

const page = (id: string) => `/dashboard/tutor/sessions/${id}`;
const planned = (items: RunSheetSession["studentEnrollments"][number]["planItems"]) => items.filter((i) => i.status !== "SKIPPED");
const MARKED: AttendanceStatus[] = ["PRESENT", "LATE", "ABSENT", "EXCUSED", "CANCELLED"];
const nameOf = (e: { student: { name: string | null } }) => e.student.name ?? "Student";
const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

/** Before: still to run (or running). After: completed, or its time is over (a live or scheduled session nobody closed). */
export function isAfter(s: Pick<RunSheetSession, "status" | "startTime" | "endTime" | "duration">, now: Date): boolean {
  const phase = sessionPhase(s);
  return phase === "done" || (phase !== "cancelled" && sessionEnd(s) <= now);
}

/**
 * WF-5: still SCHEDULED although its time is over. Nobody pressed Start, so somebody has to say whether it ran
 * (→ Completed, register due) or not (→ Cancelled). Until then it holds up registers, parents' and students' lists.
 */
export function neverStarted(s: Pick<RunSheetSession, "status" | "startTime" | "endTime" | "duration">, now: Date): boolean {
  return s.status === "SCHEDULED" && sessionEnd(s) <= now;
}

/** Students coming (not reported absent) and how many of them have no planned work. */
function planState(s: RunSheetSession): { coming: number; noPlan: number; absent: Set<string> } {
  const absent = new Set(s.attendanceRecords.filter((a) => isAbsent(a.status)).map((a) => a.studentId));
  const coming = s.studentEnrollments.filter((e) => !absent.has(e.student.id));
  return { coming: coming.length, noPlan: coming.filter((e) => planned(e.planItems).length === 0).length, absent };
}

/** Students in this session whose wrap-up is due and not saved. */
export function wrapUpsOpen(s: Pick<RunSheetSession, "status" | "studentEnrollments">): number {
  return s.studentEnrollments.filter((e) => needsWrapUp(s.status, e.endedAt, e.wrapUpAt)).length;
}

/** The jobs for one session, in the order a tutor does them. Cancelled sessions have none. */
export function runSheetChecks(s: RunSheetSession, withCatchUp: Set<string>, now: Date): Check[] {
  if (s.status === "CANCELLED") return [];
  const enrolments = s.studentEnrollments;

  if (isAfter(s, now)) {
    const marked = new Set(s.attendanceRecords.filter((a) => MARKED.includes(a.status)).map((a) => a.studentId));
    const unmarked = enrolments.filter((e) => !marked.has(e.student.id)).length;
    const paper = enrolments.reduce((n, e) => n + e._count.paperWork, 0);
    const out: Check[] = [];
    if (neverStarted(s, now)) out.push({ key: "resolve", tone: "warn", label: "Not started: say whether it ran", href: page(s.id) });
    out.push(
      unmarked > 0
        ? { key: "register", tone: "warn", label: `Register: ${unmarked} not marked`, href: `/dashboard/tutor/attendance/${s.id}` }
        : { key: "register", tone: "ok", label: "Register complete" },
    );
    if (s.status === "COMPLETED") {
      const open = wrapUpsOpen(s);
      out.push(
        open > 0
          ? { key: "wrapup", tone: "warn", label: `Wrap-up: ${open} outstanding`, href: `/dashboard/tutor/attendance/${s.id}` }
          : { key: "wrapup", tone: "ok", label: "Wrap-up done" },
      );
    }
    if (paper > 0) out.push({ key: "paper", tone: "warn", label: plural(paper, "paper piece to mark", "paper pieces to mark"), href: "/dashboard/tutor/marking?type=paper" });
    return out;
  }

  const { noPlan, absent } = planState(s);
  const coming = enrolments.filter((e) => !absent.has(e.student.id));
  const out: Check[] = [
    noPlan > 0
      ? { key: "plans", tone: "warn", label: `${noPlan} of ${coming.length} student${coming.length === 1 ? "" : "s"} ${noPlan === 1 ? "has" : "have"} no plan`, href: page(s.id) }
      : { key: "plans", tone: "ok", label: `Plans ready for all ${coming.length}` },
  ];
  const written = coming.reduce((n, e) => n + planned(e.planItems).filter((i) => i.kind === "WRITTEN").length, 0);
  if (written > 0 && s.sessionMode !== "ONLINE") {
    out.push({ key: "labels", tone: "info", label: `Print paper labels (${plural(written, "written item", "written items")})`, href: `${page(s.id)}/labels` });
  }
  const away = enrolments.filter((e) => absent.has(e.student.id)).map(nameOf);
  if (away.length) out.push({ key: "absent", tone: "info", label: `${away.join(", ")} reported absent` });
  const told = enrolments.flatMap((e) => {
    const notice = noticeLabel(s.attendanceRecords.find((a) => a.studentId === e.student.id));
    return notice ? [`${nameOf(e)} ${notice[0].toLowerCase()}${notice.slice(1)}`] : [];
  });
  if (told.length) out.push({ key: "notices", tone: "info", label: `Told us: ${told.join(" · ")}` });
  const catchUps = coming.filter((e) => withCatchUp.has(e.student.id)).length;
  if (catchUps) out.push({ key: "catchups", tone: "info", label: `${catchUps} coming with a catch-up open`, href: "/dashboard/tutor/catchups" });
  return out;
}

const ATTENDANCE_LABEL: Record<AttendanceStatus, string> = { PENDING: "Not marked", PRESENT: "Present", LATE: "Late", ABSENT: "Absent", EXCUSED: "Excused", CANCELLED: "Cancelled" };

export interface RosterRow {
  id: string;
  name: string;
  /** Planned items' titles in order (skipped left out). */
  plan: string[];
  planDone: number;
  attendance: string;
  catchUp: boolean;
  /** WF-14b: "Late ~15 min" / "Joining online" from the parent; null = nothing said. */
  notice: string | null;
}

/** Who is booked, what each is doing, and where the register stands. */
export function rosterRows(s: RunSheetSession, withCatchUp: Set<string>): RosterRow[] {
  const att = new Map(s.attendanceRecords.map((a) => [a.studentId, a.status]));
  const records = new Map(s.attendanceRecords.map((a) => [a.studentId, a]));
  return s.studentEnrollments.map((e) => {
    const items = planned(e.planItems);
    return {
      id: e.student.id,
      name: nameOf(e),
      plan: items.map((i) => i.title),
      planDone: items.filter((i) => i.status === "DONE").length,
      attendance: ATTENDANCE_LABEL[att.get(e.student.id) ?? "PENDING"],
      catchUp: withCatchUp.has(e.student.id),
      notice: noticeLabel(records.get(e.student.id)),
    };
  });
}

/** The centre's day at a glance (Today in the centre): counts behind the supervisor's KPI strip. */
export function centreDay(list: RunSheetSession[], now: Date): { live: number; registersOpen: number; wrapUpsOpen: number; noPlan: number; absent: number; tutors: number; unresolved: number } {
  const running = list.filter((s) => s.status !== "CANCELLED");
  const before = running.filter((s) => !isAfter(s, now));
  const registersOpen = running
    .filter((s) => isAfter(s, now))
    .filter((s) => runSheetChecks(s, new Set(), now).some((c) => c.key === "register" && c.tone === "warn")).length;
  return {
    live: running.filter((s) => s.status === "LIVE").length,
    registersOpen,
    wrapUpsOpen: running.filter((s) => s.status === "COMPLETED" && wrapUpsOpen(s) > 0).length,
    noPlan: before.reduce((n, s) => n + planState(s).noPlan, 0),
    absent: before.reduce((n, s) => n + planState(s).absent.size, 0),
    tutors: new Set(running.map((s) => s.tutor?.id).filter((id): id is string => id !== undefined)).size,
    unresolved: running.filter((s) => neverStarted(s, now)).length,
  };
}

/** Sessions and student places today, cancelled left out. */
export function sheetSummary(list: Pick<RunSheetSession, "status" | "studentEnrollments">[]): { sessions: number; students: number } {
  const running = list.filter((s) => s.status !== "CANCELLED");
  return { sessions: running.length, students: running.reduce((n, s) => n + s.studentEnrollments.length, 0) };
}

/** NOT-10: shown on My Sessions when an old notification's session no longer exists. */
export const SESSION_GONE = "This session no longer exists. It may have been removed.";
