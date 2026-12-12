// @featuretrace:student-home — Loads everything the student home shows, for the signed-in student only, in the centre's zone.
// Layer: service
// Data flow: app/dashboard/student/page.tsx → loadStudentHome → Prisma (own rows, centre-scoped) → lib/student-home.ts → StudentHomeView
// Tests: tests/api/student-young-band.test.ts (loadOpenHelp)
// Related: lib/student-home.ts
//          components/student-home/YoungHome.tsx
//          components/student-home/MiddleHome.tsx
//          components/student-home/TeenHome.tsx
import { withLessonsRequired } from "@/lib/academic/promotion-readiness-db";
import type { PlanItemKind, SessionMode, SessionStatus } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { centreTimezone, dayRangeInZone } from "@/lib/academic/route-helpers";
import { gamificationFor } from "@/lib/gamification-settings";
import { studentTier, type StudentTier } from "@/lib/student-band";
import { groupGoalForStudent, type GroupGoalView } from "@/lib/rewards/load";
import { OPEN_HELP_STATUSES } from "@/lib/help-requests";
import {
  HANDED_IN,
  SUBJECT_NAME,
  dueThisWeek,
  focusSession,
  homeworkRows,
  levelChart,
  longDate,
  planSteps,
  relativeDay,
  subjectLevels,
  timeText,
  weeklyRun,
  type HomeworkRow,
  type LevelChartData,
  type PlanStep,
  type RunWeek,
  type SubjectLevel,
} from "@/lib/student-home";
import { TERMS } from "@/lib/curriculum/terms";

export interface TodayView {
  sessionId: string;
  title: string;
  tutorName: string;
  timeText: string;
  placeText: string;
  status: SessionStatus;
  steps: PlanStep[];
  doneCount: number;
  continueHref: string | null;
  continueTitle: string | null;
}

export interface NextSessionView {
  id: string;
  title: string;
  mode: SessionMode;
  whenText: string;
  tutorName: string;
  live: boolean;
  /** External meeting link when the tutor set one; otherwise the session page. */
  joinHref: string;
  external: boolean;
}

export interface StudentHomeView {
  tier: StudentTier;
  firstName: string;
  fullName: string;
  centreName: string | null;
  todayLabel: string;
  /** Centre rewards switch (lib/gamification-settings.ts): false hides stars and the awards link. */
  rewards: boolean;
  today: TodayView | null;
  homework: HomeworkRow[];
  dueThisWeek: { count: number; soonest: string | null };
  levels: SubjectLevel[];
  levelChart: (LevelChartData & { subjectName: string }) | null;
  tutorNote: { text: string; tutorName: string; when: string } | null;
  weeklyRun: { weeks: RunWeek[]; count: number } | null;
  /** The class's shared target this week (Phase 6), or null when the class has none. */
  groupGoal: GroupGoalView | null;
  /** Badges earned plus tutor stars (TUTOR_RECOGNITION). */
  stars: number;
  nextSession: NextSessionView | null;
  upcomingAssessment: { title: string; detail: string } | null;
  goals: { id: string; text: string; achieved: boolean; targetText: string | null }[];
  /** R2-9: the student's help request still open (pending, seen or being helped); Home says help is coming. */
  openHelp: { id: string } | null;
}

export type { PlanItemKind };

const OPEN_SESSION: SessionStatus[] = ["SCHEDULED", "LIVE"];

/** R2-9: the student's open help request in their centre, newest first; null once it is resolved or cancelled. */
export function loadOpenHelp(studentId: string, centreId: string | undefined): Promise<{ id: string } | null> {
  return prisma.helpRequest.findFirst({
    where: { studentId, centreId, status: { in: [...OPEN_HELP_STATUSES] } },
    select: { id: true },
    orderBy: { createdAt: "desc" },
  });
}

export async function loadStudentHome(
  user: { id: string; name?: string | null; centerId: string | null | undefined; centerName?: string | null },
  now: Date = new Date(),
): Promise<StudentHomeView> {
  const centreId = user.centerId ?? undefined;
  const [me, tz, settings] = await Promise.all([
    prisma.user.findUnique({ where: { id: user.id }, select: { dateOfBirth: true, name: true } }),
    centreTimezone(centreId),
    gamificationFor(centreId),
  ]);
  const dob = me?.dateOfBirth ?? null;
  const { start, end } = dayRangeInZone(now, tz);
  const runFrom = new Date(now.getTime() - 6 * 7 * 86_400_000);

  const [todaySessions, upcoming, homework, placements, note, attendance, badgeCount, starCount, goals, openHelp] = await Promise.all([
    prisma.session.findMany({
      where: { centreId, startTime: { gte: start, lt: end }, status: { in: [...OPEN_SESSION, "COMPLETED"] }, studentEnrollments: { some: { studentId: user.id } } },
      select: {
        id: true, title: true, status: true, startTime: true, endTime: true, duration: true, sessionMode: true, physicalLocation: true,
        tutor: { select: { name: true } },
        studentEnrollments: {
          where: { studentId: user.id },
          select: { id: true, planItems: { select: { id: true, order: true, kind: true, title: true, plannedMinutes: true, status: true, exerciseId: true } } },
        },
      },
      orderBy: { startTime: "asc" },
    }),
    prisma.session.findMany({
      where: { centreId, status: { in: OPEN_SESSION }, OR: [{ status: "LIVE" }, { startTime: { gte: now } }], studentEnrollments: { some: { studentId: user.id } } },
      select: { id: true, title: true, status: true, startTime: true, sessionMode: true, meetingLink: true, tutor: { select: { name: true } } },
      orderBy: { startTime: "asc" },
      take: 5,
    }),
    // P-L8: all open work (however overdue) plus work due in the last 14 days; open first (enum order), then soonest due.
    prisma.homeworkAssignment.findMany({
      where: { studentId: user.id, centreId, OR: [{ status: { notIn: HANDED_IN } }, { dueDate: { gte: new Date(now.getTime() - 14 * 86_400_000) } }] },
      select: {
        id: true, status: true, dueDate: true, totalScore: true, totalMaxScore: true,
        exercise: { select: { id: true, title: true } },
        course: { select: { title: true } },
        assignedBy: { select: { name: true } },
        exercises: { select: { isCompleted: true } },
      },
      orderBy: [{ status: "asc" }, { dueDate: "asc" }],
      take: 30,
    }),
    prisma.studentAgeAssessment.findMany({
      where: { studentId: user.id, centreId, status: { notIn: ["ARCHIVED", "COMPLETED"] } },
      select: {
        id: true, subject: true, centreId: true, currentAgeId: true, lessonsCompleted: true, status: true, readyForPromotion: true,
        currentAge: { select: { ageYear: true, ageMonth: true, australianYear: true } },
        historyLog: { select: { createdAt: true, toAge: { select: { ageYear: true, ageMonth: true } } }, orderBy: { createdAt: "asc" } },
      },
      orderBy: { subject: "asc" },
    }),
    // Students only ever see notes their tutor marked as shared (same rule as /api/v1/tutor-notes).
    prisma.tutorNote.findFirst({
      where: { studentId: user.id, visibility: "EXTERNAL" },
      select: { content: true, createdAt: true, tutor: { select: { name: true } } },
      orderBy: { createdAt: "desc" },
    }),
    prisma.attendanceRecord.findMany({
      where: { studentId: user.id, centreId, session: { startTime: { gte: runFrom, lte: now } } },
      select: { status: true, session: { select: { startTime: true } }, catchUpPackage: { select: { status: true } } },
    }),
    settings.enabled ? prisma.badgeAward.count({ where: { userId: user.id, badge: { isActive: true } } }) : Promise.resolve(0),
    settings.enabled ? prisma.tutorStar.count({ where: { studentId: user.id } }) : Promise.resolve(0),
    prisma.studentGoal.findMany({
      where: { studentId: user.id },
      select: { id: true, goalText: true, isAchieved: true, targetDate: true },
      orderBy: [{ isAchieved: "asc" }, { createdAt: "desc" }],
      take: 4,
    }),
    loadOpenHelp(user.id, centreId),
  ]);

  const focus = focusSession(todaySessions, now);
  const next = upcoming.find((s) => s.status === "LIVE") ?? upcoming[0] ?? null;
  const nextDay = next ? relativeDay(next.startTime, now, tz) : "";
  const enrollment = focus?.studentEnrollments[0];
  const today: TodayView | null =
    focus && enrollment
      ? {
          sessionId: focus.id,
          title: focus.title,
          tutorName: focus.tutor.name ?? "your tutor",
          timeText: timeText(focus.startTime, tz),
          placeText:
            focus.sessionMode === "PHYSICAL"
              ? (focus.physicalLocation ?? "At the centre")
              : focus.sessionMode === "HYBRID"
                ? `${focus.physicalLocation ?? "At the centre"} or online`
                : "Online",
          status: focus.status,
          ...planSteps(enrollment.planItems, { sessionId: focus.id, enrollmentId: enrollment.id }),
        }
      : null;

  const levels = subjectLevels(await withLessonsRequired(placements), dob, now);
  // Maths when it has a history, else the first subject that has one.
  const withHistory = placements.filter((p) => p.historyLog.length > 0);
  const chartFrom = withHistory.find((p) => p.subject === "MATHEMATICS") ?? withHistory[0];
  const chart = chartFrom ? levelChart(chartFrom.historyLog, dob, now, tz) : null;
  const promo = levels.find((l) => l.promotionNext);
  const fullName = me?.name ?? user.name ?? "";

  return {
    tier: studentTier(dob, now),
    firstName: fullName.split(/\s+/)[0] || "there",
    fullName,
    centreName: user.centerName ?? null,
    todayLabel: longDate(now, tz),
    rewards: settings.enabled,
    today,
    homework: homeworkRows(homework, now, tz),
    dueThisWeek: dueThisWeek(homework, now, tz),
    levels,
    levelChart: chart && chartFrom ? { ...chart, subjectName: SUBJECT_NAME[chartFrom.subject] } : null,
    tutorNote: note ? { text: note.content, tutorName: note.tutor.name ?? "Your tutor", when: relativeDay(note.createdAt, now, tz) } : null,
    weeklyRun: weeklyRun(
      attendance.map((a) => ({ status: a.status, sessionStart: a.session.startTime, catchUpStatus: a.catchUpPackage?.status ?? null })),
      now,
    ),
    stars: badgeCount + starCount,
    groupGoal: await groupGoalForStudent(user.id, tz, now),
    nextSession: next
      ? {
          id: next.id,
          title: next.title,
          mode: next.sessionMode,
          whenText: nextDay === "today" ? timeText(next.startTime, tz) : `${nextDay} · ${timeText(next.startTime, tz)}`,
          tutorName: next.tutor.name ?? "Your tutor",
          live: next.status === "LIVE",
          joinHref: next.meetingLink ?? `/dashboard/student/session/${next.id}`,
          external: Boolean(next.meetingLink),
        }
      : null,
    openHelp,
    upcomingAssessment: promo ? { title: `${promo.subjectName} ${TERMS.levelTest}`, detail: `${promo.yearLabel} → next level · ask your tutor for the date` } : null,
    goals: goals.map((g) => ({
      id: g.id,
      text: g.goalText,
      achieved: g.isAchieved,
      targetText: g.targetDate ? `By ${new Intl.DateTimeFormat("en-AU", { timeZone: tz, day: "numeric", month: "short", year: "numeric" }).format(g.targetDate)}` : null,
    })),
  };
}
