// @featuretrace:promotion-readiness — After a level lesson is marked: recount the level's mastered lessons and flag readiness for promotion.
// Layer: domain
// Data flow: lesson-completions route / assessor release (lib/marking/load.ts) / wrap-up Advance → refreshLessonProgress
//            → levelLessonNumbers + masteryRulesFor → StudentAgeAssessment (+ notify the placing tutor) (centre-scoped)
// Related: app/api/v1/student-placements/[id]/lesson-completions/route.ts
//          lib/marking/load.ts
//          lib/academic/promotion-readiness.ts
//          lib/academic/promotion-readiness-db.ts
// Tests: tests/api/lesson-progress.test.ts
import type { Prisma, TuitionSubject } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { NOTIFICATION_TEMPLATES } from "@/lib/notifications";
import { levelProgress, masteredLessonNumbers } from "@/lib/academic/promotion-readiness";
import { levelKey, levelLessonNumbers } from "@/lib/academic/promotion-readiness-db";
import { masteryRulesFor } from "@/lib/tutoring/mastery-rules-db";
import { DEFAULT_RULES } from "@/lib/tutoring/mastery-rules";

export interface PlacementForProgress {
  id: string;
  studentId: string;
  centreId: string;
  subject: TuitionSubject;
  readyForPromotion: boolean;
  currentAgeId: string;
}

/** Returns true when this marking made the student ready for promotion. */
export async function refreshLessonProgress(placement: PlacementForProgress): Promise<boolean> {
  const placementId = placement.id;
  const [completed, levels, rules] = await Promise.all([
    prisma.ageLessonCompletion.findMany({
      where: {
        placementId,
        status: { in: ["MARKED", "COMPLETED"] },
        // Only the current level counts: completions from before a promotion stay as history.
        lesson: { assessmentAgeId: placement.currentAgeId },
      },
      select: { status: true, percentageScore: true, score: true, maxScore: true, lesson: { select: { lessonNumber: true } } },
    }),
    levelLessonNumbers([placement]),
    masteryRulesFor(placement.centreId, [placement.studentId]),
  ]);
  // R2-1: every lesson the level has, each at or above the student's pass mark (WF-3g).
  const passMark = (rules.get(placement.studentId) ?? DEFAULT_RULES).passMark;
  const level = levels.get(levelKey(placement)) ?? new Set<number>();
  const mastered = masteredLessonNumbers(completed.map((c) => ({ ...c, lessonNumber: c.lesson.lessonNumber })), passMark, level).size;
  const progress = levelProgress(mastered, level.size);

  // A placement already flagged stays ready (its tutor has been told); only a new readiness is written.
  const becameReady = progress.ready && !placement.readyForPromotion;
  const placementUpdateData: Prisma.StudentAgeAssessmentUncheckedUpdateInput = {
    lessonsCompleted: progress.mastered,
    ...(becameReady && { readyForPromotion: true, status: "PROMOTION_PENDING" }),
  };

  await prisma.studentAgeAssessment.update({
    where: { id: placementId },
    data: placementUpdateData,
  });

  // ── Notify the placing teacher when student becomes ready for promotion ──
  if (becameReady) {
    const [updatedPlacement, studentUser] = await Promise.all([
      prisma.studentAgeAssessment.findUnique({
        where: { id: placementId },
        select: { placedById: true, currentAge: { select: { displayLabel: true, australianYear: true } } },
      }),
      prisma.user.findUnique({ where: { id: placement.studentId }, select: { name: true } }),
    ]);
    if (updatedPlacement?.placedById) {
      const tmpl = NOTIFICATION_TEMPLATES["ASSESSMENT_READY_FOR_PROMOTION"];
      const notifData = {
        studentName: studentUser?.name ?? "Student",
        studentId: placement.studentId,
        subject: placement.subject,
        levelLabel: updatedPlacement.currentAge?.australianYear ?? updatedPlacement.currentAge?.displayLabel ?? placement.subject,
      };
      await prisma.notification
        .create({
          data: {
            type: "ASSESSMENT_READY_FOR_PROMOTION",
            userId: updatedPlacement.placedById,
            title: tmpl.title,
            message: tmpl.getMessage(notifData),
            link: tmpl.getLink?.(notifData) ?? null,
            priority: tmpl.priority,
            read: false,
            data: notifData,
          },
        })
        .catch(() => {
          /* non-critical — swallow notification errors */
        });
    }
  }
  return becameReady;
}
