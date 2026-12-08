// @featuretrace:promotion-readiness — One-off after the R2-1 deploy (safe to re-run): recount every open placement on the new rule.
// Layer: script
// Data flow: deploy → recountLessonProgress() → each ACTIVE / PROMOTION_PENDING placement → refreshLessonProgress (global: every centre)
// Related: lib/academic/lesson-progress.ts
// Tests: tests/api/recount-lesson-progress.test.ts
/**
 * Counts stored before R2-1 included lessons marked below the pass mark and counted to 25. This recounts them: every lesson
 * of the level, each at the student's pass mark. A placement that becomes ready is flagged and its tutor told; nothing is
 * un-flagged. Run once after deploying R2-1: `npm run job:recountLessonProgress`.
 */
import "dotenv/config";
import { prisma } from "../lib/prisma";
import { refreshLessonProgress } from "../lib/academic/lesson-progress";

export async function recountLessonProgress() {
  const placements = await prisma.studentAgeAssessment.findMany({
    where: { status: { in: ["ACTIVE", "PROMOTION_PENDING"] } },
    select: { id: true, studentId: true, centreId: true, subject: true, readyForPromotion: true, currentAgeId: true },
  });
  let ready = 0;
  for (const p of placements) if (await refreshLessonProgress(p)) ready += 1;
  console.log(`Placements recounted: ${placements.length}; newly ready for the level test: ${ready}`);
  return { recounted: placements.length, ready };
}

if (import.meta.url === `file://${process.argv[1]}`) {
  recountLessonProgress()
    .catch((e) => {
      console.error(e);
      process.exitCode = 1;
    })
    .finally(() => prisma.$disconnect());
}
