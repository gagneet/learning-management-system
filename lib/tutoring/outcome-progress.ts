// @featuretrace:outcome-progress — WF-3e: the wrap-up outcome drives the next plan. Advance completes the lesson, moves the
//                                  placement to the next lesson and points the next booked plan at it; Repeat and Continue
//                                  keep the lesson (same exercises; Continue work is carried by WF-3d).
// Layer: service
// Data flow: wrap-up save → applyAdvances → AgeLessonCompletion (COMPLETED, sessionId) + StudentAgeAssessment.currentLessonNumber
//            + next SCHEDULED plan's items re-pointed; then refreshLessonProgress (centre-scoped)
// Related: app/api/academic/sessions/[sessionId]/wrap-up/route.ts
//          lib/academic/lesson-progress.ts
//          lib/tutoring/carry-over.ts
//          lib/tutoring/session-plan.ts
// Tests: tests/api/outcome-progress.test.ts
import type { Prisma, SessionOutcomeKind, TuitionSubject } from "@prisma/client";
import { resolveLessons, visibleCurriculum } from "@/lib/academic/curriculum";
import type { PlacementForProgress } from "@/lib/academic/lesson-progress";

/** Lessons in one level (lib/academic/lesson-progress.ts marks a placement ready for promotion at 25). */
const LAST_LESSON = 25;

export interface OutcomeChange {
  studentId: string;
  ageLessonId: string | null;
  before: SessionOutcomeKind | null;
  after: SessionOutcomeKind;
}

type Lesson = { id: string; title: string; exerciseIds: string[] };

/** The lesson the centre teaches at this step (its own row wins over the platform's), or null when there is none. */
async function lessonAt(tx: Prisma.TransactionClient, centreId: string, assessmentAgeId: string, subject: TuitionSubject, lessonNumber: number): Promise<Lesson | null> {
  const rows = await tx.ageAssessmentLesson.findMany({
    where: { isActive: true, AND: [visibleCurriculum(centreId), { assessmentAgeId, subject, lessonNumber }] },
    select: {
      id: true,
      assessmentAgeId: true,
      subject: true,
      lessonNumber: true,
      centreId: true,
      title: true,
      exercises: { where: { isActive: true }, orderBy: { sequenceOrder: "asc" }, select: { id: true } },
    },
  });
  const l = resolveLessons(rows)[0];
  return l ? { id: l.id, title: l.title, exerciseIds: l.exercises.map((x) => x.id) } : null;
}

/** The student's next booked plan: items of `from` nobody has started (and not carried work) now teach `to`. */
async function repointNextPlan(tx: Prisma.TransactionClient, centreId: string, studentId: string, now: Date, from: Lesson, to: Lesson): Promise<void> {
  const next = await tx.studentSessionEnrollment.findFirst({
    where: { studentId, session: { centreId, status: "SCHEDULED", startTime: { gt: now } } },
    select: { id: true },
    orderBy: { session: { startTime: "asc" } },
  });
  if (!next) return;
  const items = await tx.sessionPlanItem.findMany({
    where: { enrollmentId: next.id, ageLessonId: from.id, carriedFromId: null, status: "TODO" },
    select: { id: true, kind: true, title: true, exerciseId: true },
  });
  for (const i of items) {
    // The same place in the new lesson's exercise list (a plan made by generateSessionPlans uses the first).
    const at = i.exerciseId ? Math.max(0, from.exerciseIds.indexOf(i.exerciseId)) : 0;
    await tx.sessionPlanItem.update({
      where: { id: i.id },
      data: {
        ageLessonId: to.id,
        title: i.title.startsWith(from.title) ? to.title + i.title.slice(from.title.length) : i.title,
        ...(i.kind === "COMPUTER" && { exerciseId: to.exerciseIds[at] ?? to.exerciseIds[0] ?? null }),
      },
    });
  }
}

/**
 * Applies the outcomes that changed to or from Advance (saving the same wrap-up again changes nothing). Advance: the lesson is
 * completed for this session and, when it is the placement's current lesson, the placement moves to the next one. Changed
 * away from Advance: both are undone. Returns the placements whose lesson count must be refreshed.
 */
export async function applyAdvances(
  tx: Prisma.TransactionClient,
  args: { centreId: string; sessionId: string; now: Date; byId: string; changes: OutcomeChange[] },
): Promise<PlacementForProgress[]> {
  const touched = new Map<string, PlacementForProgress>();
  for (const c of args.changes) {
    const advance = c.after === "ADVANCE";
    if (!c.ageLessonId || advance === (c.before === "ADVANCE")) continue;
    const lesson = await tx.ageAssessmentLesson.findUnique({
      where: { id: c.ageLessonId },
      select: {
        id: true,
        title: true,
        assessmentAgeId: true,
        subject: true,
        lessonNumber: true,
        exercises: { where: { isActive: true }, orderBy: { sequenceOrder: "asc" }, select: { id: true } },
      },
    });
    if (!lesson) continue;
    const placement = await tx.studentAgeAssessment.findFirst({
      where: { studentId: c.studentId, centreId: args.centreId, subject: lesson.subject, currentAgeId: lesson.assessmentAgeId, status: "ACTIVE" },
      select: { id: true, studentId: true, subject: true, readyForPromotion: true, currentAgeId: true, currentLessonNumber: true },
    });
    if (!placement) continue;
    const key = { studentId_placementId_lessonId: { studentId: c.studentId, placementId: placement.id, lessonId: lesson.id } };
    const here: Lesson = { id: lesson.id, title: lesson.title, exerciseIds: lesson.exercises.map((x) => x.id) };

    if (advance) {
      const done = await tx.ageLessonCompletion.findUnique({ where: key, select: { status: true } });
      // A lesson already marked by an assessor keeps its mark.
      if (done?.status !== "MARKED" && done?.status !== "COMPLETED") {
        await tx.ageLessonCompletion.upsert({
          where: key,
          update: { status: "COMPLETED", completedAt: args.now, sessionId: args.sessionId, gradedById: args.byId, gradedAt: args.now },
          create: {
            studentId: c.studentId,
            placementId: placement.id,
            lessonId: lesson.id,
            centreId: args.centreId,
            status: "COMPLETED",
            startedAt: args.now,
            completedAt: args.now,
            sessionId: args.sessionId,
            gradedById: args.byId,
            gradedAt: args.now,
          },
        });
      }
      if (placement.currentLessonNumber === lesson.lessonNumber && lesson.lessonNumber < LAST_LESSON) {
        await tx.studentAgeAssessment.update({ where: { id: placement.id }, data: { currentLessonNumber: lesson.lessonNumber + 1 } });
        const next = await lessonAt(tx, args.centreId, lesson.assessmentAgeId, lesson.subject, lesson.lessonNumber + 1);
        if (next) await repointNextPlan(tx, args.centreId, c.studentId, args.now, here, next);
      }
    } else {
      await tx.ageLessonCompletion.deleteMany({ where: { placementId: placement.id, lessonId: lesson.id, sessionId: args.sessionId, status: "COMPLETED" } });
      if (placement.currentLessonNumber === lesson.lessonNumber + 1) {
        await tx.studentAgeAssessment.update({ where: { id: placement.id }, data: { currentLessonNumber: lesson.lessonNumber } });
        const next = await lessonAt(tx, args.centreId, lesson.assessmentAgeId, lesson.subject, lesson.lessonNumber + 1);
        if (next) await repointNextPlan(tx, args.centreId, c.studentId, args.now, next, here);
      }
    }
    const { currentLessonNumber: _n, ...forProgress } = placement;
    touched.set(placement.id, forProgress);
  }
  return [...touched.values()];
}
