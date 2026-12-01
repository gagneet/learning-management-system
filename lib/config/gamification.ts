// @featuretrace:gamification — Single source of truth for XP amounts and level maths.
// Layer: config
// Related: lib/gamification-utils.ts

export const GAMIFICATION_CONFIG = {
  XP_PER_LEVEL: 100,
} as const;

/** Every XP amount the system pays. Routes never hard-code an amount. */
export const XP_AWARDS = {
  HOMEWORK_EXCELLENT: 100, // ≥ 90%
  HOMEWORK_GOOD: 60, // ≥ 70%
  HOMEWORK_PASS: 30, // ≥ 50%
  PROMOTION_PASSED: 50,
  PROMOTION_LEVEL_SKIPPED: 100,
} as const;

export function homeworkXp(percentage: number): number {
  if (!Number.isFinite(percentage)) return 0;
  if (percentage >= 90) return XP_AWARDS.HOMEWORK_EXCELLENT;
  if (percentage >= 70) return XP_AWARDS.HOMEWORK_GOOD;
  if (percentage >= 50) return XP_AWARDS.HOMEWORK_PASS;
  return 0;
}

export function promotionXp(outcome: "PROMOTED" | "LEVEL_SKIPPED"): number {
  return outcome === "LEVEL_SKIPPED" ? XP_AWARDS.PROMOTION_LEVEL_SKIPPED : XP_AWARDS.PROMOTION_PASSED;
}

export function calculateLevel(xp: number): number {
  return Math.floor(xp / GAMIFICATION_CONFIG.XP_PER_LEVEL) + 1;
}

export function getXpForNextLevel(currentXp: number): number {
  return calculateLevel(currentXp) * GAMIFICATION_CONFIG.XP_PER_LEVEL - currentXp;
}
