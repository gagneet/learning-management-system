// @featuretrace:gamification — Single source of truth for XP amounts and level maths.
// Layer: config
// Related: lib/gamification-utils.ts

export const GAMIFICATION_CONFIG = {
  XP_PER_LEVEL: 100,
} as const;

/**
 * Every XP amount the system pays. Routes never hard-code an amount.
 * Mastery only (docs/research/gamification-young-learners.md §4 rules 1–4): no score bands per attempt,
 * no logins or time on site; each event pays once (XPTransaction unique on userId+source+sourceId).
 * The awards page shows these same numbers to students.
 */
export const XP_AWARDS = {
  LESSON_MASTERED: 50, // a level lesson or homework set completed to the mastery threshold
  GOAL_REACHED: 150, // any goal achieved, whatever its category
  PROMOTION_PASSED: 200, // promotion test passed (skipping a level pays the same: no extra for speed)
  TUTOR_STAR: 50, // recognition never pays more than one lesson mastered
} as const;

/** % needed to count as mastered (research E9). */
export const MASTERY_THRESHOLD = 80;

const mastered = (percentage: number) => Number.isFinite(percentage) && percentage >= MASTERY_THRESHOLD;

/** A level lesson marked at or above the mastery threshold. */
export function lessonMasteryXp(percentage: number): number {
  return mastered(percentage) ? XP_AWARDS.LESSON_MASTERED : 0;
}

/** A homework set completed to standard pays like a lesson mastered; below standard pays nothing. */
export function homeworkXp(percentage: number): number {
  return mastered(percentage) ? XP_AWARDS.LESSON_MASTERED : 0;
}

export function promotionXp(_outcome: "PROMOTED" | "LEVEL_SKIPPED"): number {
  return XP_AWARDS.PROMOTION_PASSED;
}

export function calculateLevel(xp: number): number {
  return Math.floor(xp / GAMIFICATION_CONFIG.XP_PER_LEVEL) + 1;
}

export function getXpForNextLevel(currentXp: number): number {
  return calculateLevel(currentXp) * GAMIFICATION_CONFIG.XP_PER_LEVEL - currentXp;
}
