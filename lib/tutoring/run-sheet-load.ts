// @featuretrace:todays-sessions — DB side of Today's Sessions: the tutor's sessions today (centre timezone) with plans, register and unmarked paper, plus open catch-ups.
// Layer: service
// Data flow: tutor + centre → Session (today, own) · CatchUpPackage (open, those students) → RunSheetSession[] (centre-scoped)
// @featuretrace:session-wrap-up — loadEarlierWrapUps: wrap-ups skipped on earlier days stay listed until the centre's expiry.
// loadEarlierUnresolved (WF-5): sessions from earlier days nobody started or resolved, for Today in the centre.
// Related: lib/tutoring/run-sheet.ts
//          app/dashboard/tutor/my-day/page.tsx
// Tests: tests/api/todays-sessions.test.ts
import { prisma } from "@/lib/prisma";
import { centreTimezone, dayRangeInZone } from "@/lib/academic/route-helpers";
import { neverStarted, type RunSheetSession } from "./run-sheet";
import { closeSettingsFor } from "./close-settings";
import { wrapUpDeadline } from "./wrap-up";

const DAY = 24 * 60 * 60_000;

export interface EarlierWrapUp {
  id: string;
  title: string;
  startTime: Date;
  tutorName: string | null;
  /** Students whose wrap-up is outstanding. */
  open: number;
  deadline: Date;
}

/**
 * WF-3b: completed sessions before today (centre timezone) with a wrap-up outstanding and still open (centre's wrapUpDays).
 * One tutor's, or (tutorId null) the centre's.
 */
export async function loadEarlierWrapUps(tutorId: string | null, centreId: string, now: Date = new Date()): Promise<EarlierWrapUp[]> {
  const [timeZone, { wrapUpDays }] = await Promise.all([centreTimezone(centreId), closeSettingsFor(centreId)]);
  const { start } = dayRangeInZone(now, timeZone);
  const sessions = await prisma.session.findMany({
    where: {
      ...(tutorId && { tutorId }),
      centreId,
      status: "COMPLETED",
      // a day's margin for sessions longer than the default or ending after midnight; the deadline filter below is exact
      startTime: { gte: new Date(start.getTime() - (wrapUpDays + 1) * DAY), lt: start },
      studentEnrollments: { some: { wrapUpAt: null } },
    },
    orderBy: { startTime: "desc" },
    select: {
      id: true, title: true, startTime: true, endTime: true, duration: true,
      tutor: { select: { name: true } },
      _count: { select: { studentEnrollments: { where: { wrapUpAt: null } } } },
    },
  });
  return sessions
    .map((s) => ({ id: s.id, title: s.title, startTime: s.startTime, tutorName: s.tutor.name, open: s._count.studentEnrollments, deadline: wrapUpDeadline(s, wrapUpDays) }))
    .filter((s) => s.deadline > now);
}

/** How far back Today in the centre (and the daily reminder) look for never-started sessions. */
export const UNRESOLVED_LOOKBACK_DAYS = 7;

/** WF-5: the centre's sessions from the last week, before today (centre timezone), that nobody started or resolved. */
export async function loadEarlierUnresolved(
  centreId: string,
  now: Date = new Date(),
): Promise<{ id: string; title: string; startTime: Date; tutorName: string | null }[]> {
  const { start } = dayRangeInZone(now, await centreTimezone(centreId));
  const sessions = await prisma.session.findMany({
    where: { centreId, status: "SCHEDULED", startTime: { gte: new Date(start.getTime() - UNRESOLVED_LOOKBACK_DAYS * DAY), lt: start } },
    orderBy: { startTime: "asc" },
    select: { id: true, title: true, status: true, startTime: true, endTime: true, duration: true, tutor: { select: { name: true } } },
  });
  return sessions.filter((s) => neverStarted(s, now)).map((s) => ({ id: s.id, title: s.title, startTime: s.startTime, tutorName: s.tutor.name }));
}

/** One tutor's sessions today, or (tutorId null) every session in the centre today. */
export async function loadTodaysSessions(
  tutorId: string | null,
  centreId: string,
  now: Date = new Date(),
): Promise<{ sessions: RunSheetSession[]; withCatchUp: Set<string>; timeZone: string }> {
  const timeZone = await centreTimezone(centreId);
  const { start, end } = dayRangeInZone(now, timeZone);
  const sessions = await prisma.session.findMany({
    where: { ...(tutorId && { tutorId }), centreId, startTime: { gte: start, lt: end } },
    orderBy: { startTime: "asc" },
    select: {
      id: true, title: true, status: true, sessionMode: true, physicalLocation: true, meetingLink: true,
      startTime: true, endTime: true, duration: true, maxStudents: true,
      tutor: { select: { id: true, name: true } },
      studentEnrollments: {
        orderBy: { student: { name: "asc" } },
        select: {
          id: true,
          endedAt: true,
          wrapUpAt: true,
          student: { select: { id: true, name: true } },
          planItems: { orderBy: { order: "asc" }, select: { kind: true, title: true, status: true } },
          _count: { select: { paperWork: { where: { markedAt: null } } } },
        },
      },
      attendanceRecords: { select: { studentId: true, status: true, parentNotice: true, lateMinutes: true } },
    },
  });
  const studentIds = [...new Set(sessions.flatMap((s) => s.studentEnrollments.map((e) => e.student.id)))];
  const open = studentIds.length
    ? await prisma.catchUpPackage.findMany({
        where: { centreId, studentId: { in: studentIds }, status: { in: ["PENDING", "IN_PROGRESS", "OVERDUE"] } },
        select: { studentId: true },
      })
    : [];
  return { sessions, withCatchUp: new Set(open.map((c) => c.studentId)), timeZone };
}
