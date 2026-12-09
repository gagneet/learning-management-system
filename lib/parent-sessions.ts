// @featuretrace:parent-sessions — Pure shaping for the parent Sessions page: rows in centre time, place and attendance in words, day groups.
// Layer: domain
// Data flow: app/dashboard/parent/sessions/page.tsx (Prisma rows) → sessionRows → groupByDay → ParentSessionsView (centre-scoped)
// Related: app/dashboard/parent/sessions/page.tsx
//          app/dashboard/parent/sessions/ParentSessionsView.tsx
//          lib/parent-overview.ts (dayLabel, whenLabel)
// Tests: tests/api/parent-sessions.test.ts
import { dayLabel, whenLabel } from "@/lib/parent-overview";
import type { ParentNotice } from "@prisma/client";
import { canJoinOnline, isAbsent, noticeLabel } from "@/lib/absences";

/** How far back the page looks. */
export const PAST_WEEKS = 4;

export interface SessionInput {
  id: string;
  title: string;
  startTime: Date;
  /** R2-10: with it, a session between its start and end is "Happening now". */
  endTime?: Date | null;
  status: string;
  sessionMode: string;
  tutorName: string | null;
  /** The child's AttendanceRecord status for this session, if any. */
  attendance: string | null;
  /** WF-14b: the parent said late / joining online (AttendanceRecord.parentNotice). */
  parentNotice?: ParentNotice | null;
  lateMinutes?: number | null;
  meetingLink?: string | null;
}

export interface Tone {
  label: string;
  bg: string;
  ink: string;
}

export interface SessionRow {
  id: string;
  startTime: Date;
  /** "4:00 PM" in centre time. */
  time: string;
  title: string;
  place: string;
  tutor: string;
  /** Attendance (past) or a cancelled session, in words; null for an upcoming session with nothing to say. */
  status: Tone | null;
  upcoming: boolean;
  /** An upcoming, still-scheduled session: the parent may report an absence. */
  canReport: boolean;
  /** Already reported absent (or excused). */
  reported: boolean;
  /** WF-14b: "Late ~15 min" / "Joining online" the parent said; null = nothing said. */
  notice: string | null;
  /** WF-14b: the report dialog may offer "joining online" (hybrid with a link). */
  online: boolean;
  /** R2-10: a hybrid session without a link says so instead of quietly leaving "joining online" out. */
  onlineNote: string | null;
  /** "Mon 7 Dec · 4:00 PM · Maths & Reading" for the dialog. */
  label: string;
}

export interface DayGroup {
  key: string;
  day: string;
  rows: SessionRow[];
}

export const placeLabel = (mode: string): string => (mode === "ONLINE" ? "Online" : mode === "HYBRID" ? "In room or online" : "In room");

const NEUTRAL = { bg: "#F3F1EC", ink: "#4A5260" };
const HAPPENING_NOW: Tone = { label: "Happening now", bg: "#EAF0FA", ink: "#1E4A94" };
const WORDS: Record<string, Tone> = {
  PRESENT: { label: "Attended", bg: "#E9F5EE", ink: "#2E7D4F" },
  LATE: { label: "Late", bg: "#FDF1E6", ink: "#9A4A0C" },
  ABSENT: { label: "Absent", bg: "#FDECEA", ink: "#B42318" },
  EXCUSED: { label: "Excused", bg: "#EEECFA", ink: "#4E43B8" },
};

/**
 * Attendance for a past (or cancelled) session, always as a word. A session still SCHEDULED after its start was never
 * started in the system (WF-5): until its tutor or the centre says whether it ran, it is "Waiting for the centre to confirm".
 */
export function attendanceWord(sessionStatus: string, attendance: string | null): Tone {
  if (sessionStatus === "CANCELLED" || attendance === "CANCELLED") return { label: "Session cancelled", ...NEUTRAL };
  const word = attendance ? WORDS[attendance] : undefined;
  if (word) return word;
  return { label: sessionStatus === "SCHEDULED" ? "Waiting for the centre to confirm" : "Not marked", ...NEUTRAL };
}

/**
 * WF-12: the word on the overview's recent sessions: "Did not run" for a cancelled session (WF-5: resolved as not run, or
 * cancelled by the centre), "Attended" / "Late" / "Absent" / "Excused" once the register is taken, else nothing.
 */
export function recentAttendance(sessionStatus: string, attendance: string | null): string | null {
  if (sessionStatus === "CANCELLED") return "Did not run";
  return attendance && attendance !== "PENDING" ? attendanceWord(sessionStatus, attendance).label : null;
}

const timeOf = (d: Date, tz: string): string => whenLabel(d, tz).split(" · ")[1] ?? "";

export function sessionRows(rows: SessionInput[], now: Date, tz: string): SessionRow[] {
  return rows.map((r) => {
    const cancelled = r.status === "CANCELLED";
    // R2-10: between its start and its end a session is happening, not "Not marked".
    const live = !cancelled && r.startTime <= now && !!r.endTime && r.endTime > now;
    const upcoming = r.startTime > now || live;
    const canReport = r.startTime > now && r.status === "SCHEDULED";
    const online = canJoinOnline({ sessionMode: r.sessionMode, meetingLink: r.meetingLink ?? null });
    return {
      id: r.id,
      startTime: r.startTime,
      time: timeOf(r.startTime, tz),
      title: r.title,
      place: placeLabel(r.sessionMode),
      tutor: r.tutorName ?? "Your tutor",
      status: live ? HAPPENING_NOW : !upcoming || cancelled ? attendanceWord(r.status, r.attendance) : null,
      upcoming,
      canReport,
      reported: isAbsent(r.attendance),
      notice: noticeLabel({ status: r.attendance, parentNotice: r.parentNotice, lateMinutes: r.lateMinutes }),
      online,
      onlineNote: r.sessionMode === "HYBRID" && !online ? "Online joining isn't set up for this session" : null,
      label: `${whenLabel(r.startTime, tz)} · ${r.title}`,
    };
  });
}

/** Consecutive rows on the same centre day share a heading ("Today", "Mon 7 Dec"). */
export function groupByDay(rows: SessionRow[], now: Date, tz: string): DayGroup[] {
  const out: DayGroup[] = [];
  for (const r of rows) {
    const day = dayLabel(r.startTime, now, tz);
    const last = out.at(-1);
    if (last && last.day === day) last.rows.push(r);
    else out.push({ key: `${day}-${r.id}`, day, rows: [r] });
  }
  return out;
}
