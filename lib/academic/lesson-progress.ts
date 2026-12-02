// @featuretrace:assessor-queue — After a level lesson is marked: recount the level's lessons and flag readiness for promotion.
// Layer: domain
// Data flow: lesson-completions route / assessor release (lib/marking/load.ts) → refreshLessonProgress → StudentAgeAssessment (+ notify the placing tutor)
// Related: app/api/v1/student-placements/[id]/lesson-completions/route.ts
//          lib/marking/load.ts
// (moved unchanged from the lesson-completions route so the assessor queue shares it)
import { prisma } from "@/lib/prisma";
import { NOTIFICATION_TEMPLATES } from "@/lib/notifications";

export interface PlacementForProgress {
  id: string;
  studentId: string;
  subject: string;
  readyForPromotion: boolean;
  currentAgeId: string;
}

/** Returns true when this marking made the student ready for promotion. */
export async function refreshLessonProgress(placement: PlacementForProgress): Promise<boolean> {
  const placementId = placement.id;
  // Count completed/marked lessons for this placement
  const completed = await prisma.ageLessonCompletion.findMany({
    where: {
      placementId,
      status: { in: ["MARKED", "COMPLETED"] },
      // Only the current level counts: completions from before a promotion stay as history.
      lesson: { assessmentAgeId: placement.currentAgeId },
    },
    select: { lesson: { select: { lessonNumber: true } } },
  });
  // Distinct lesson numbers: a platform lesson and the centre lesson that later
  // superseded it are the same step and must not count twice.
  const completedCount = new Set(completed.map((c) => c.lesson.lessonNumber)).size;

  const placementUpdateData: Record<string, unknown> = {
    lessonsCompleted: completedCount,
  };

  const becameReady = completedCount >= 25 && !placement.readyForPromotion;
  if (becameReady) {
    placementUpdateData.readyForPromotion = true;
    placementUpdateData.status = "PROMOTION_PENDING";
  }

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
