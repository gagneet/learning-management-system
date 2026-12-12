// @featuretrace:tutor-my-day — Loads the tutor's Home (My Day): sessions, help, marking, attention, plus level-vs-age and this week's group sizes.
// Each tile counts exactly what the page it opens lists (help inbox, Marking Queue, My Students).
// Layer: service
// Data flow: My Day page + GET /api/academic/tutor/my-day → getTutorMyDayData → MyDayClient/MyDayView (centre-scoped)
// Related: lib/tutoring/my-day.ts
//          app/dashboard/tutor/_home/MyDayPage.tsx
//          app/api/academic/tutor/my-day/route.ts
//          lib/tutor-students.ts (tutorStudentWhere: the same student list as My Students)
// Tests: tests/api/tutor-home.test.ts, tests/api/help-requests.test.ts
import { prisma } from '@/lib/prisma';
import { centreTimezone, dayRangeInZone } from '@/lib/academic/route-helpers';
import { levelGapRows, weekLoad, weekRangeInZone } from '@/lib/tutoring/my-day';
import { flagCountsSelect, flagsFor, needsAttention, tutorStudentWhere } from '@/lib/tutor-students';
import { countTutorMarking } from '@/lib/marking/tutor-load';
import { OPEN_HELP_STATUSES } from '@/lib/help-requests';
import type { Prisma } from '@prisma/client';

/** The tutor's day, in the centre's timezone. Lists are capped for the page; the stats are true totals. */
export async function getTutorMyDayData(tutorId: string, centreId: string) {
  const now = new Date();
  const timeZone = await centreTimezone(centreId);
  const { start: today, end: tomorrow } = dayRangeInZone(now, timeZone);
  const week = weekRangeInZone(now, timeZone);
  // The help inbox's scope for a tutor (lib/help-inbox.ts helpInboxWhere, status "open").
  const openHelp: Prisma.HelpRequestWhereInput = { centreId, session: { tutorId }, status: { in: [...OPEN_HELP_STATUSES] } };

  const [todaySessions, helpRequests, helpTotal, marking, weekSessions, myStudents] = await Promise.all([
    prisma.session.findMany({
      where: { tutorId, centreId, startTime: { gte: today, lt: tomorrow } },
      include: {
        studentEnrollments: {
          include: {
            student: { select: { id: true, name: true, email: true, avatar: true } },
            course: { select: { title: true, slug: true } },
          },
        },
        attendanceRecords: { select: { studentId: true, status: true } },
      },
      orderBy: { startTime: 'asc' },
    }),
    prisma.helpRequest.findMany({
      where: openHelp,
      include: {
        student: { select: { id: true, name: true, avatar: true } },
        exercise: { select: { title: true, exerciseType: true } },
        session: { select: { title: true, startTime: true } },
      },
      // Longest wait first. Students don't choose a priority (UX decision D1).
      orderBy: { createdAt: 'asc' },
      take: 20,
    }),
    prisma.helpRequest.count({ where: openHelp }),
    countTutorMarking(tutorId, centreId, now),
    // This week's sessions (students per session chart)
    prisma.session.findMany({
      where: { tutorId, centreId, startTime: { gte: week.start, lt: week.end }, status: { not: 'CANCELLED' } },
      select: { startTime: true, studentEnrollments: { select: { studentId: true } } },
      orderBy: { startTime: 'asc' },
    }),
    // The tutor's students and their flags: the same list and the same flags as My Students.
    prisma.user.findMany({ where: tutorStudentWhere(tutorId, centreId), select: { id: true, ...flagCountsSelect(tutorId, now) } }),
  ]);

  // Level vs age: numeracy placements of the tutor's students.
  const myStudentIds = myStudents.map((s) => s.id);
  const numeracy = myStudentIds.length
    ? await prisma.studentAgeAssessment.findMany({
        where: { centreId, subject: 'MATHEMATICS', studentId: { in: myStudentIds } },
        select: {
          student: { select: { name: true, dateOfBirth: true } },
          currentAge: { select: { ageYear: true, ageMonth: true } },
        },
      })
    : [];
  const levelGaps = levelGapRows(
    numeracy.map((n) => ({ name: n.student.name, dateOfBirth: n.student.dateOfBirth, ageYear: n.currentAge.ageYear, ageMonth: n.currentAge.ageMonth })),
    now,
    timeZone,
  );

  const stats = {
    // Cancelled sessions stay in the list (marked cancelled) but aren't sessions to run.
    sessionsToday: todaySessions.filter((s) => s.status !== 'CANCELLED').length,
    activeHelpRequests: helpTotal,
    pendingMarking: marking.total,
    markingPastSla: marking.pastSla,
    studentsNeedingAttention: myStudents.filter((s) => needsAttention(flagsFor(s, false))).length,
    totalStudents: myStudents.length,
  };

  return {
    success: true,
    date: today.toISOString(),
    todaySessions,
    helpRequests,
    stats,
    timeZone,
    levelGaps,
    weekLoad: weekLoad(weekSessions.map((ws) => ({ startTime: ws.startTime, students: ws.studentEnrollments.length })), timeZone),
  };
}
