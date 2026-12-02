// @featuretrace:rewards — Pay "lesson mastered" XP once per level lesson, only at or above the mastery threshold, only when rewards are on.
// Layer: domain
// Data flow: lesson-completions route (MARKED) / assessor release (lib/marking/load.ts) → payLessonMastery → awardXP(LESSON_MASTERED, sourceId = completion id)
// Related: lib/config/gamification.ts
//          lib/gamification-utils.ts
//          lib/gamification-settings.ts
import { awardXP } from "@/lib/gamification-utils";
import { lessonMasteryXp } from "@/lib/config/gamification";
import { gamificationFor } from "@/lib/gamification-settings";

export async function payLessonMastery(input: { studentId: string; centreId: string; completionId: string; percentage: number | null; title: string }): Promise<number> {
  const xp = lessonMasteryXp(input.percentage ?? Number.NaN);
  if (xp === 0) return 0;
  if (!(await gamificationFor(input.centreId)).enabled) return 0;
  const paid = await awardXP(input.studentId, xp, `Lesson mastered: ${input.title}`, "LESSON_MASTERED", undefined, input.completionId);
  return paid ? xp : 0;
}
