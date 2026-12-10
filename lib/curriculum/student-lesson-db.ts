// @featuretrace:lesson-plans — Which level lesson a student may open (own level in their centre, or on their own plan item) and its plan.
// Layer: service
// Data flow: AgeAssessmentLesson (own centre or platform) + StudentAgeAssessment (own level) | SessionPlanItem (own) → effectivePlanLessons → page / route (centre-scoped)
// Related: lib/curriculum/lesson-plan-db.ts
//          lib/curriculum/student-lesson.ts
//          app/api/v1/student-lessons/[lessonId]/route.ts
//          app/dashboard/student/lessons/[lessonId]/page.tsx
// Tests: tests/api/student-lesson-route.test.ts
import { prisma } from "@/lib/prisma";
import { lessonPlanOf, type LessonPlan } from "./lesson-plan";
import { effectivePlanLessons, PLAN_LESSON_SELECT, type PlanLesson } from "./lesson-plan-db";
import { studentCanWork } from "@/lib/tutoring/session-end";

export interface StudentLessonAccess {
  /** The lesson the centre uses (its own copy wins over the platform lesson). */
  lesson: PlanLesson;
  /** The FULL plan, answers included: send a student only studentView(plan). */
  plan: LessonPlan | null;
  /** The lesson's Quick Check (its first active exercise). */
  quickCheckId: string | null;
  /** The student's placement at this lesson's level, if any (for the way back to the level's lesson page). */
  placementId: string | null;
  /** The plan item the lesson was opened from; `canWork` = the session is live and not ended for the student. */
  item: { id: string; enrollmentId: string; sessionId: string; canWork: boolean; ended: boolean } | null;
}

/**
 * The lesson for this student, or null when they may not open it: a lesson of another centre, or one that is neither at
 * their level in that subject nor on one of their own plan items.
 */
export async function loadStudentLesson(
  student: { id: string; centerId: string | null | undefined },
  lessonId: string,
  planItemId?: string | null,
): Promise<StudentLessonAccess | null> {
  const centreId = student.centerId;
  if (!centreId) return null;
  const row = await prisma.ageAssessmentLesson.findFirst({ where: { id: lessonId, isActive: true }, select: PLAN_LESSON_SELECT });
  if (!row || (row.centreId !== null && row.centreId !== centreId)) return null;

  const [found, placement] = await Promise.all([
    planItemId
      ? prisma.sessionPlanItem.findFirst({
          where: { id: planItemId, ageLessonId: lessonId, centreId, enrollment: { studentId: student.id } },
          select: { id: true, enrollmentId: true, enrollment: { select: { endedAt: true, sessionId: true, session: { select: { status: true } } } } },
        })
      : null,
    prisma.studentAgeAssessment.findFirst({
      where: { studentId: student.id, centreId, subject: row.subject, currentAgeId: row.assessmentAgeId },
      select: { id: true },
    }),
  ]);
  if (!found && !placement) return null;

  const [effective] = row.centreId === null ? await effectivePlanLessons([row], centreId) : [{ lesson: row, plan: lessonPlanOf(row) }];
  if (!effective) return null; // effectivePlanLessons answers one per input; guard anyway
  // The Quick Check of the lesson the centre uses (a copy has its own, LP-5); the asked-for lesson's only when that has none.
  const checkOf = (ageLessonId: string) =>
    prisma.exercise.findFirst({ where: { ageLessonId, isActive: true }, orderBy: [{ sequenceOrder: "asc" }, { createdAt: "asc" }], select: { id: true } });
  const quickCheck = (await checkOf(effective.lesson.id)) ?? (effective.lesson.id !== row.id ? await checkOf(row.id) : null);
  return {
    lesson: effective.lesson,
    plan: effective.plan,
    quickCheckId: quickCheck?.id ?? null,
    placementId: placement?.id ?? null,
    item: found
      ? {
          id: found.id,
          enrollmentId: found.enrollmentId,
          sessionId: found.enrollment.sessionId,
          canWork: studentCanWork(found.enrollment.session, found.enrollment.endedAt),
          ended: found.enrollment.endedAt !== null,
        }
      : null,
  };
}
