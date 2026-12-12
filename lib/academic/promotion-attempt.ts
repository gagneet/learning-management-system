// @featuretrace:level-test-integrity — Level Test attempts: one at a time, a cooldown after a fail, and no per-question right/wrong for students or parents.
// Layer: domain
// Data flow: prior attempts of the placement at its level → retryBlock (409 or null); stored attempt → publicAttempt for non-staff (centre-scoped)
// Related: app/api/v1/promotion-tests/[id]/attempts/route.ts
//          app/api/v1/student-placements/[id]/route.ts
// Tests: tests/api/level-test-integrity.test.ts
import type { PromotionOutcome } from "@prisma/client";

/**
 * Hours before a student may sit the Level Test again after a fail. One day stops a retry in the same session
 * (re-entering answers until one passes) but leaves the next session free, even for a student who comes daily.
 * The time between is for going over what they missed.
 */
export const PROMOTION_RETRY_COOLDOWN_HOURS = 24;

const HOUR = 3_600_000;

export interface PriorAttempt {
  outcome: PromotionOutcome;
  gradedAt: Date | null;
  submittedAt: Date | null;
}

/** Why a new Level Test attempt can't be recorded yet for this placement and level, or null when it can. */
export function retryBlock(prior: PriorAttempt[], now: Date): { status: 409; error: string } | null {
  if (prior.some((a) => a.outcome === "PENDING" && a.gradedAt === null)) {
    return { status: 409, error: "This student has a Level Test waiting to be marked. Mark it before recording another." };
  }
  const lastFail = Math.max(
    ...prior.filter((a) => a.outcome === "FAILED").map((a) => (a.gradedAt ?? a.submittedAt)?.getTime() ?? 0),
    0,
  );
  const hoursLeft = Math.ceil((lastFail + PROMOTION_RETRY_COOLDOWN_HOURS * HOUR - now.getTime()) / HOUR);
  if (lastFail > 0 && hoursLeft > 0) {
    return {
      status: 409,
      error: `This student didn't pass the Level Test recently. They can sit it again in ${hoursLeft} hour${hoursLeft === 1 ? "" : "s"}.`,
    };
  }
  return null;
}

/** An attempt as a student or parent may see it: each answer given, never whether it was right or the marks. */
export function publicAttempt<T extends { answers: unknown }>(attempt: T): T {
  if (!Array.isArray(attempt.answers)) return attempt;
  return {
    ...attempt,
    answers: (attempt.answers as Record<string, unknown>[]).map((a) => ({ questionId: a.questionId, answer: a.answer })),
  };
}

export type GradedOutcome = Extract<PromotionOutcome, "PROMOTED" | "LEVEL_SKIPPED" | "FAILED">;

/** The result of a marked Level Test from its percentage: the excellence mark skips a level, the pass mark promotes. */
export function outcomeFor(percentage: number, test: { passingScore: number; excellenceScore: number }): GradedOutcome {
  return percentage >= test.excellenceScore ? "LEVEL_SKIPPED" : percentage >= test.passingScore ? "PROMOTED" : "FAILED";
}
