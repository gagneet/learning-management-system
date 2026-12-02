// @featuretrace:tutor-my-day — Loads the tutor's day: sessions, help, marking, attention, plus level-vs-age and this week's group sizes.
// Layer: service
// Data flow: My Day page + GET /api/academic/tutor/my-day → getTutorMyDayData → MyDayClient/MyDayView (centre-scoped)
// Related: lib/tutoring/my-day.ts
//          app/dashboard/tutor/my-day/MyDayPage.tsx
//          app/api/academic/tutor/my-day/route.ts
//          lib/tutor-students.ts (tutorStudentWhere: the same student list as My Students)
// Tests: tests/api/help-requests.test.ts
import { prisma } from '@/lib/prisma';
import { centreTimezone, dayRangeInZone } from '@/lib/academic/route-helpers';
import { levelGapRows, weekLoad, weekRangeInZone } from '@/lib/tutoring/my-day';
import { tutorStudentWhere } from '@/lib/tutor-students';

/**
 * Fetches comprehensive daily overview data for a tutor.
 * Optimized for performance by:
 * 1. Filtering for active enrollments only (completedAt: null)
 * 2. Limiting the number of students processed for attention analysis
 * 3. Using direct database queries instead of internal API calls
 */
export async function getTutorMyDayData(tutorId: string, centreId: string) {
  // Today's range in the centre timezone (not the server's)
  const now = new Date();
  const timeZone = await centreTimezone(centreId);
  const { start: today, end: tomorrow } = dayRangeInZone(now, timeZone);
  const week = weekRangeInZone(now, timeZone);

  // Stage 1: Fetch base data in parallel.
  const [
    todaySessions,
    helpRequests,
    pendingMarking,
    activeEnrollments,
    weekSessions,
    myStudents,
  ] = await Promise.all([
    // 1. Today's sessions
    prisma.session.findMany({
      where: {
        tutorId,
        startTime: {
          gte: today,
          lt: tomorrow,
        },
      },
      include: {
        studentEnrollments: {
          include: {
            student: {
              select: {
                id: true,
                name: true,
                email: true,
                avatar: true,
              },
            },
            course: {
              select: {
                title: true,
                slug: true,
              },
            },
          },
        },
        attendanceRecords: {
          select: {
            studentId: true,
            status: true,
          },
        },
      },
      orderBy: {
        startTime: 'asc',
      },
    }),

    // 2. Active help requests (PENDING or ACKNOWLEDGED)
    prisma.helpRequest.findMany({
      where: {
        status: {
          in: ['PENDING', 'ACKNOWLEDGED', 'IN_PROGRESS'],
        },
        session: {
          tutorId,
        },
      },
      include: {
        student: {
          select: {
            id: true,
            name: true,
            avatar: true,
          },
        },
        exercise: {
          select: {
            title: true,
            exerciseType: true,
          },
        },
        session: {
          select: {
            title: true,
            startTime: true,
          },
        },
      },
      // Longest wait first. Students don't choose a priority (UX decision D1).
      orderBy: { createdAt: 'asc' },
      take: 20,
    }),

    // 3. Pending marking (SUBMITTED homework)
    prisma.homeworkAssignment.findMany({
      where: {
        centreId,
        status: 'SUBMITTED',
        course: {
          teacherId: tutorId,
        },
      },
      include: {
        student: {
          select: {
            id: true,
            name: true,
            avatar: true,
          },
        },
        course: {
          select: {
            title: true,
          },
        },
        exercise: {
          select: {
            title: true,
          },
        },
      },
      orderBy: {
        submittedAt: 'asc', // Oldest first
      },
      take: 20,
    }),

    // 4. Active students (for attention analysis)
    // ⚡ Bolt Optimization: Filter by completedAt: null to only process active students
    // and limit to 100 most recent to ensure predictable performance.
    prisma.enrollment.findMany({
      where: {
        course: {
          teacherId: tutorId,
          centerId: centreId,
        },
        completedAt: null, // Only active students
      },
      include: {
        user: {
          select: {
            id: true,
            name: true,
            email: true,
            avatar: true,
          },
        },
        course: {
          select: {
            title: true,
          },
        },
      },
      orderBy: {
        enrolledAt: 'desc',
      },
      take: 100,
    }),

    // 5. This week's sessions (students per session chart)
    prisma.session.findMany({
      where: {
        tutorId,
        centreId,
        startTime: { gte: week.start, lt: week.end },
        status: { not: 'CANCELLED' },
      },
      select: { startTime: true, studentEnrollments: { select: { studentId: true } } },
      orderBy: { startTime: 'asc' },
    }),

    // 6. All of the tutor's students: the same definition as My Students
    prisma.user.findMany({ where: tutorStudentWhere(tutorId, centreId), select: { id: true } }),
  ]);

  // Stage 2: Extract unique student IDs and fetch recent activity specifically for them.
  const studentIds = Array.from(new Set(activeEnrollments.map((e) => e.user.id)));

  const recentActivity = await prisma.exerciseAttempt.findMany({
    where: {
      studentId: { in: studentIds },
      createdAt: {
        gte: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000),
      },
    },
    select: {
      studentId: true,
      score: true,
      maxScore: true,
    },
  });

  // Calculate students needing attention
  type AttentionRow = (typeof activeEnrollments)[number]["user"] & {
    courses: { title: string; progress: number }[];
    totalProgress: number;
    attemptsCount: number;
    attemptsTotal: number;
  };
  const studentMap = new Map<string, AttentionRow>();
  activeEnrollments.forEach((enrollment) => {
    const studentId = enrollment.user.id;
    if (!studentMap.has(studentId)) {
      studentMap.set(studentId, {
        ...enrollment.user,
        courses: [],
        totalProgress: 0,
        attemptsCount: 0,
        attemptsTotal: 0,
      });
    }
    const student = studentMap.get(studentId);
    if (student) {
      student.courses.push({
        title: enrollment.course.title,
        progress: enrollment.progress,
      });
      student.totalProgress += enrollment.progress;
    }
  });

  // Add attempt data
  recentActivity.forEach((attempt) => {
    const student = studentMap.get(attempt.studentId);
    if (student) {
      student.attemptsCount++;
      student.attemptsTotal += attempt.maxScore > 0 && attempt.score !== null ? (attempt.score / attempt.maxScore) * 100 : 0;
    }
  });

  const studentsNeedingAttention = Array.from(studentMap.values())
    .map((student) => ({
      ...student,
      averageProgress: student.courses.length > 0 ? student.totalProgress / student.courses.length : 0,
      averageScore: student.attemptsCount > 0 ? student.attemptsTotal / student.attemptsCount : 0,
    }))
    .filter((student) => student.averageProgress < 50 || student.averageScore < 60)
    .sort((a, b) => a.averageProgress - b.averageProgress)
    .slice(0, 10);

  // Level vs age: numeracy placements of the tutor's students (course enrolments + sessions).
  const myStudentIds = new Set(myStudents.map((s) => s.id));
  const numeracy = myStudentIds.size
    ? await prisma.studentAgeAssessment.findMany({
        where: { centreId, subject: 'MATHEMATICS', studentId: { in: [...myStudentIds] } },
        select: {
          student: { select: { name: true, dateOfBirth: true } },
          currentAge: { select: { ageYear: true, ageMonth: true } },
        },
      })
    : [];
  const levelGaps = levelGapRows(
    numeracy.map((n) => ({ name: n.student.name, dateOfBirth: n.student.dateOfBirth, ageYear: n.currentAge.ageYear, ageMonth: n.currentAge.ageMonth })),
    now,
  );

  // Calculate stats
  const stats = {
    sessionsToday: todaySessions.length,
    activeHelpRequests: helpRequests.length,
    pendingMarking: pendingMarking.length,
    studentsNeedingAttention: studentsNeedingAttention.length,
    totalStudents: myStudentIds.size,
    completedSessions: todaySessions.filter((s) => s.status === 'COMPLETED').length,
    upcomingSessions: todaySessions.filter((s) => s.status === 'SCHEDULED').length,
  };

  return {
    success: true,
    date: today.toISOString(),
    todaySessions,
    helpRequests,
    pendingMarking,
    studentsNeedingAttention,
    stats,
    timeZone,
    levelGaps,
    weekLoad: weekLoad(weekSessions.map((ws) => ({ startTime: ws.startTime, students: ws.studentEnrollments.length })), timeZone),
  };
}
