// @featuretrace:todays-sessions — DB side of Today's Sessions: the tutor's sessions today (centre timezone) with plans, register and unmarked paper, plus open catch-ups.
// Layer: service
// Data flow: tutor + centre → Session (today, own) · CatchUpPackage (open, those students) → RunSheetSession[] (centre-scoped)
// Related: lib/tutoring/run-sheet.ts
//          app/dashboard/tutor/my-day/page.tsx
// Tests: tests/api/todays-sessions.test.ts
import { prisma } from "@/lib/prisma";
import { centreTimezone, dayRangeInZone } from "@/lib/academic/route-helpers";
import type { RunSheetSession } from "./run-sheet";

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
          student: { select: { id: true, name: true } },
          planItems: { orderBy: { order: "asc" }, select: { kind: true, title: true, status: true } },
          _count: { select: { paperWork: { where: { markedAt: null } } } },
        },
      },
      attendanceRecords: { select: { studentId: true, status: true } },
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
