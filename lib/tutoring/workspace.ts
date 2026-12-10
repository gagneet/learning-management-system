// @featuretrace:tutoring-workspace — Loads one student's own session: their plan, the item to work on now, open help request.
// @featuretrace:lesson-plans — LP-3: each item says whether its level lesson has a plan (lessonId), for "Learn the lesson".
// Layer: service
// Data flow: /dashboard/student/session/[sessionId] → loadStudentWorkspace → StudentSessionEnrollment + SessionPlanItem + own AttendanceRecord (centre-scoped)
// Related: app/dashboard/student/session/[sessionId]/page.tsx
//          components/tutoring/StudentWorkspace.tsx
//          lib/tutoring/plan.ts
// Tests: tests/api/tutoring-workspace.test.ts
import { OPEN_HELP_STATUSES } from "@/lib/help-requests";
import { DEFAULT_TIMEZONE, isValidTimeZone } from "@/lib/academic/timezone";
import type { PlanItemKind, PlanItemStatus, Prisma, PrismaClient, SessionMode, SessionStatus } from "@prisma/client";
import { lessonPlanOf } from "@/lib/curriculum/lesson-plan";


/** The item in progress, else the first still to do (by order); null when nothing is left. */
export function currentPlanItem<T extends { order: number; status: PlanItemStatus }>(items: T[]): T | null {
  const sorted = [...items].sort((a, b) => a.order - b.order);
  return sorted.find((i) => i.status === "IN_PROGRESS") ?? sorted.find((i) => i.status === "TODO") ?? null;
}

export interface WorkspaceItem {
  id: string;
  order: number;
  kind: PlanItemKind;
  title: string;
  startMinute: number;
  plannedMinutes: number;
  status: PlanItemStatus;
  /** Only set when the exercise is still active. */
  exerciseId: string | null;
  exerciseTitle: string | null;
  /** LP-3: the item's level lesson when it has a lesson plan, for "Learn the lesson". */
  lessonId?: string | null;
}

export interface StudentWorkspaceView {
  enrollmentId: string;
  session: {
    id: string;
    title: string;
    status: SessionStatus;
    startTime: string;
    /** The centre's IANA zone: times on the student's screen are centre time, not the device's. */
    timeZone: string;
    sessionMode: SessionMode;
    meetingLink: string | null;
    videoRoomUrl: string | null;
    tutorName: string;
  };
  lessonTitle: string | null;
  items: WorkspaceItem[];
  currentItemId: string | null;
  openHelpRequest: { id: string; status: string; responseText: string | null } | null;
  /** WF-3a: when the tutor ended the session for this student (ISO); null while they are still working. */
  endedAt: string | null;
  /** WF-6: the register says Absent; the catch-up once it exists (made when a live session ends). Null = not marked absent. */
  absence: { catchUpId: string | null } | null;
}

const SELECT = {
  id: true,
  endedAt: true,
  session: {
    select: {
      id: true,
      title: true,
      status: true,
      startTime: true,
      sessionMode: true,
      meetingLink: true,
      videoRoomUrl: true,
      tutor: { select: { name: true } },
      centre: { select: { timezone: true } },
    },
  },
  planItems: {
    select: {
      id: true,
      order: true,
      kind: true,
      title: true,
      startMinute: true,
      plannedMinutes: true,
      status: true,
      exerciseId: true,
      exercise: { select: { title: true, isActive: true } },
      ageLessonId: true,
      ageLesson: { select: { title: true, centreId: true, estimatedMinutes: true, contentData: true, skillStep: { select: { code: true, isActive: true } } } },
    },
    orderBy: { order: "asc" },
  },
  helpRequests: {
    where: { status: { in: [...OPEN_HELP_STATUSES] } },
    select: { id: true, status: true, responseText: true },
    orderBy: { createdAt: "desc" },
    take: 1,
  },
} satisfies Prisma.StudentSessionEnrollmentSelect;

/** The signed-in student's own enrolment in this session, or null (another student's, or none → 404). */
export async function loadStudentWorkspace(
  db: Pick<PrismaClient, "studentSessionEnrollment">,
  student: { id: string; centerId: string | null | undefined },
  sessionId: string,
): Promise<StudentWorkspaceView | null> {
  if (!student.centerId) return null; // every student belongs to a centre; without one there is nothing to show
  const row = await db.studentSessionEnrollment.findFirst({
    where: { sessionId, studentId: student.id, centreId: student.centerId },
    select: {
      ...SELECT,
      session: {
        select: {
          ...SELECT.session.select,
          // WF-6: only this student's own register row.
          attendanceRecords: { where: { studentId: student.id }, select: { status: true, catchUpPackage: { select: { id: true } } } },
        },
      },
    },
  });
  if (!row) return null;

  const items: WorkspaceItem[] = [...row.planItems]
    .sort((a, b) => a.order - b.order)
    .map((i) => ({
      id: i.id,
      order: i.order,
      kind: i.kind,
      title: i.title,
      startMinute: i.startMinute,
      plannedMinutes: i.plannedMinutes,
      status: i.status,
      exerciseId: i.exercise?.isActive ? i.exerciseId : null,
      exerciseTitle: i.exercise?.isActive ? i.exercise.title : null,
      lessonId: i.ageLessonId && i.ageLesson && lessonPlanOf(i.ageLesson) ? i.ageLessonId : null,
    }));
  const s = row.session;
  const register = s.attendanceRecords?.[0];
  return {
    enrollmentId: row.id,
    session: {
      id: s.id,
      title: s.title,
      status: s.status,
      startTime: s.startTime.toISOString(),
      timeZone: isValidTimeZone(s.centre.timezone) ? s.centre.timezone : DEFAULT_TIMEZONE,
      sessionMode: s.sessionMode,
      meetingLink: s.meetingLink,
      videoRoomUrl: s.videoRoomUrl,
      tutorName: s.tutor.name ?? "Your tutor",
    },
    lessonTitle: row.planItems.find((i) => i.ageLesson)?.ageLesson?.title ?? null,
    items,
    currentItemId: currentPlanItem(items)?.id ?? null,
    openHelpRequest: row.helpRequests[0] ?? null,
    endedAt: row.endedAt?.toISOString() ?? null,
    absence: register?.status === "ABSENT" ? { catchUpId: register.catchUpPackage?.id ?? null } : null,
  };
}
