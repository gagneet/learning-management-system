// @featuretrace:tutoring-plan — Generates every enrolled student's plan from their level placement and centre curriculum.
// @featuretrace:carry-over — WF-3d: a new plan starts with the student's waiting Continue work (carryOverInto).
// Layer: service
// Data flow: POST /api/academic/sessions/manage → generateSessionPlans → StudentAgeAssessment + AgeAssessmentLesson → SessionPlanItem (centre-scoped)
// Related: lib/tutoring/plan.ts
//          app/api/academic/sessions/manage/route.ts
//          lib/tutoring/carry-over.ts
// Table: SessionPlanItem
// Tests: tests/api/tutoring-session-plan.test.ts
import type { Prisma, TuitionSubject } from "@prisma/client";
import { resolveLessons, visibleCurriculum } from "@/lib/academic/curriculum";
import { buildStudentPlan, planWarnings, type PlanLesson, type PlanWarning } from "@/lib/tutoring/plan";
import { carryOverInto } from "@/lib/tutoring/carry-over";

export interface PlanStudent {
  enrollmentId: string;
  studentId: string;
  /** Subject to plan; null = the student's most recently updated placement. */
  subject: TuitionSubject | null;
}

export async function generateSessionPlans(
  tx: Prisma.TransactionClient,
  args: { centreId: string; lessonMinutes: number; students: PlanStudent[] },
): Promise<{ warnings: PlanWarning[] }> {
  const { centreId, lessonMinutes, students } = args;
  if (students.length === 0) return { warnings: [] };

  const placements = await tx.studentAgeAssessment.findMany({
    where: { centreId, status: "ACTIVE", studentId: { in: students.map((s) => s.studentId) } },
    select: { studentId: true, subject: true, currentAgeId: true, currentLessonNumber: true, updatedAt: true },
    orderBy: { updatedAt: "desc" },
  });
  const placementFor = (s: PlanStudent) =>
    placements.find((p) => p.studentId === s.studentId && (s.subject === null || p.subject === s.subject)) ?? null;
  const chosen = students.map(placementFor);

  const wanted = chosen.filter((p): p is NonNullable<typeof p> => p !== null);
  const lessons = wanted.length
    ? resolveLessons(
        (await tx.ageAssessmentLesson.findMany({
          where: {
            isActive: true,
            AND: [
              visibleCurriculum(centreId),
              { OR: wanted.map((p) => ({ assessmentAgeId: p.currentAgeId, subject: p.subject, lessonNumber: p.currentLessonNumber })) },
            ],
          },
          select: {
            id: true,
            assessmentAgeId: true,
            subject: true,
            lessonNumber: true,
            centreId: true,
            title: true,
            exercises: { where: { isActive: true }, orderBy: { sequenceOrder: "asc" }, select: { id: true } },
          },
        })).map(({ exercises, ...l }) => ({ ...l, exerciseIds: exercises.map((x) => x.id) })),
      )
    : [];
  const lessonFor = (p: (typeof wanted)[number] | null): PlanLesson | null =>
    (p &&
      lessons.find(
        (l) => l.assessmentAgeId === p.currentAgeId && l.subject === p.subject && l.lessonNumber === p.currentLessonNumber,
      )) ??
    null;

  await tx.sessionPlanItem.createMany({
    data: students.flatMap((s, index) =>
      buildStudentPlan({ index, groupSize: students.length, lessonMinutes, lesson: lessonFor(chosen[index]) }).map((item) => ({
        ...item,
        enrollmentId: s.enrollmentId,
        centreId,
      })),
    ),
  });
  // WF-3d: work left unfinished last time (outcome Continue) goes first.
  for (const s of students) await carryOverInto(tx, { centreId, studentId: s.studentId, enrollmentId: s.enrollmentId });
  return { warnings: planWarnings(lessonMinutes, students.length) };
}
