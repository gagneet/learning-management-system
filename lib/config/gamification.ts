// @featuretrace:gamification — Single source of truth for XP amounts, the badge set (R2-6) and level maths.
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

/** Mastery points as every page shows them: the spendable balance (lifetime `xp` when no balance is stored). */
export function masteryPoints(profile: { xp: number; totalXP: number | null } | null | undefined): number {
  return profile ? (profile.totalXP ?? profile.xp) : 0;
}

/**
 * R2-6: what a badge counts. Effort and mastery only (docs/research/gamification-young-learners.md §4): nothing that
 * compares children, no streak that can be lost. Stored in `BadgeDefinition.criteria`; counted by lib/rewards/badges.ts.
 */
export const BADGE_RULES = ["lessons_mastered", "level_finished", "catchup_on_time", "tried_again", "sessions_attended"] as const;
export type BadgeRule = (typeof BADGE_RULES)[number];
export interface BadgeCriteria {
  type: BadgeRule;
  count: number;
}
export type BadgeFacts = Record<BadgeRule, number>;

/** The badge set (seeded and migrated by name). Badges pay no points: points come only from mastery events. */
export const TUTORING_BADGES: ReadonlyArray<{
  name: string;
  description: string;
  category: "COMPLETION" | "MASTERY" | "SPECIAL";
  tier: "BRONZE";
  xpValue: 0;
  criteria: BadgeCriteria;
}> = [
  { name: "First Steps", description: "Master your first lesson", category: "MASTERY", tier: "BRONZE", xpValue: 0, criteria: { type: "lessons_mastered", count: 1 } },
  { name: "Level Up", description: "Master every lesson in a level", category: "MASTERY", tier: "BRONZE", xpValue: 0, criteria: { type: "level_finished", count: 1 } },
  { name: "Caught Up", description: "Finish a catch-up by its due date", category: "COMPLETION", tier: "BRONZE", xpValue: 0, criteria: { type: "catchup_on_time", count: 1 } },
  { name: "Never Give Up", description: "Master a lesson that needed another go", category: "MASTERY", tier: "BRONZE", xpValue: 0, criteria: { type: "tried_again", count: 1 } },
  { name: "Ten Sessions", description: "Come to 10 sessions", category: "SPECIAL", tier: "BRONZE", xpValue: 0, criteria: { type: "sessions_attended", count: 10 } },
];

/** Our criteria from the stored JSON; null for anything else (the archived course badges). */
export function readBadgeCriteria(v: unknown): BadgeCriteria | null {
  if (v === null || typeof v !== "object" || Array.isArray(v)) return null;
  const { type, count } = v as Record<string, unknown>;
  if (!(BADGE_RULES as readonly unknown[]).includes(type) || typeof count !== "number" || count < 1) return null;
  return { type: type as BadgeRule, count };
}

export function badgeEarned(criteria: BadgeCriteria, facts: BadgeFacts): boolean {
  return facts[criteria.type] >= criteria.count;
}
