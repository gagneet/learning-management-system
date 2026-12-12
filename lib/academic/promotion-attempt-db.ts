// @featuretrace:level-test-integrity — One promotion path for every Level Test: online (graded on submit) or paper (decided when the mark is released).
// Layer: domain
// Data flow: graded attempt → applyPromotion (placement row lock, next level, history, XP) → notify ASSESSMENT_PROMOTED; released paper mark → settlePaperAttempt (centre-scoped)
// Related: lib/academic/promotion-attempt.ts
//          app/api/v1/promotion-tests/[id]/attempts/route.ts
//          lib/marking/load.ts
// Tests: tests/api/level-test-integrity.test.ts
//        tests/api/paper-level-test.test.ts
import type { Prisma, TuitionSubject } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { awardXP } from "@/lib/gamification-utils";
import { XP_AWARDS } from "@/lib/config/gamification";
import { notify } from "@/lib/notifications-db";
import { outcomeFor, type GradedOutcome } from "./promotion-attempt";

type Age = { id: string; ageYear: number; ageMonth: number; displayLabel: string };

/** The active level `monthsAhead` months after this one (months run 1–12 within a year), or null at the top. */
export async function findNextAssessmentAge(current: { ageYear: number; ageMonth: number }, monthsAhead: number): Promise<Age | null> {
  const months = current.ageMonth - 1 + monthsAhead;
  return prisma.assessmentAge.findFirst({
    where: { ageYear: current.ageYear + Math.floor(months / 12), ageMonth: (months % 12) + 1, isActive: true },
    select: { id: true, ageYear: true, ageMonth: true, displayLabel: true },
  });
}

/** The level a passed attempt moves to (two months for a level skip), or null for a fail or at the top. */
export const nextAgeFor = (outcome: GradedOutcome, current: { ageYear: number; ageMonth: number }): Promise<Age | null> =>
  outcome === "FAILED" ? Promise.resolve(null) : findNextAssessmentAge(current, outcome === "LEVEL_SKIPPED" ? 2 : 1);

export interface Promotion {
  attemptId: string;
  studentId: string;
  placementId: string;
  subject: TuitionSubject;
  centreId: string;
  from: { id: string; displayLabel: string };
  to: { id: string; displayLabel: string };
  outcome: "PROMOTED" | "LEVEL_SKIPPED";
  score: number;
  percentageScore: number;
  changedById: string;
  /** Who placed the student on the new level; the marking queue leaves the tutor's name in place. */
  placedById?: string;
  reason: string;
}

/**
 * Move the placement up, inside the caller's transaction: only while it is still ready at the tested level (a row lock,
 * so a concurrent submit or release finds it already moved). Writes the history row and pays XP once per attempt.
 * False = the placement has moved or is no longer ready; nothing written.
 */
export async function applyPromotion(tx: Prisma.TransactionClient, p: Promotion): Promise<boolean> {
  const now = new Date();
  const advanced = await tx.studentAgeAssessment.updateMany({
    where: { id: p.placementId, readyForPromotion: true, currentAgeId: p.from.id },
    data: {
      currentAgeId: p.to.id, currentLessonNumber: 1, lessonsCompleted: 0, readyForPromotion: false, status: "ACTIVE", placedAt: now,
      ...(p.placedById && { placedById: p.placedById }),
    },
  });
  if (advanced.count !== 1) return false;
  await tx.ageAssessmentHistory.create({
    data: {
      studentId: p.studentId, placementId: p.placementId, subject: p.subject, fromAgeId: p.from.id, toAgeId: p.to.id,
      changeType: p.outcome, reason: `${p.reason} Score: ${p.percentageScore}%`, testScore: p.score, changedById: p.changedById, centreId: p.centreId,
    },
  });
  await awardXP(
    p.studentId,
    XP_AWARDS.PROMOTION_PASSED, // the same however it was passed: no reward for speed
    p.outcome === "LEVEL_SKIPPED" ? `Level skipped! Promoted from ${p.from.displayLabel} to ${p.to.displayLabel}` : `Promoted from ${p.from.displayLabel} to ${p.to.displayLabel}`,
    "PROMOTION_PASSED",
    tx,
    p.attemptId,
  );
  return true;
}

/** Tell the student they moved up. Never fails the caller. */
export async function notifyPromoted(studentId: string, subject: string, from: string, to: string): Promise<void> {
  try {
    await notify("ASSESSMENT_PROMOTED", studentId, { subject, fromLevel: from, toLevel: to });
  } catch {
    /* non-critical */
  }
}

class AlreadyDecided extends Error {}

/**
 * AUD-logic-2: releasing the mark of a Level Test waiting for marking decides it. The mark (rubric total of max, or the
 * tutor's paper score) becomes the attempt's score on the test's own marks and its percentage; the test's pass mark sets
 * the outcome; a pass promotes through `applyPromotion`, the same path as an online test. If the student has moved level
 * since, the result is recorded and nobody moves. Null = not this centre's, or already decided (nothing written).
 */
export async function settlePaperAttempt(input: {
  attemptId: string;
  centreId: string;
  markerId: string;
  total: number;
  max: number;
  feedback: string;
}): Promise<{ outcome: GradedOutcome; percentageScore: number; promotedToAgeId: string | null } | null> {
  const a = await prisma.agePromotionAttempt.findFirst({
    where: { id: input.attemptId, centreId: input.centreId, gradedAt: null },
    select: {
      id: true, studentId: true, placementId: true, centreId: true,
      promotionTest: { select: { totalMarks: true, passingScore: true, excellenceScore: true, assessmentAgeId: true } },
      placement: { select: { subject: true, currentAgeId: true, currentAge: { select: { id: true, ageYear: true, ageMonth: true, displayLabel: true } } } },
    },
  });
  if (!a || input.max <= 0 || input.total < 0 || input.total > input.max) return null;
  const test = a.promotionTest;
  const percentageScore = Math.round((input.total / input.max) * 1000) / 10;
  const score = input.max === test.totalMarks ? input.total : Math.round((percentageScore / 100) * test.totalMarks * 10) / 10;
  const outcome = outcomeFor(percentageScore, test);
  const from = a.placement.currentAge;
  const to = a.placement.currentAgeId === test.assessmentAgeId ? await nextAgeFor(outcome, from) : null;

  let promotedToAgeId: string | null;
  try {
    promotedToAgeId = await prisma.$transaction(async (tx) => {
      const moved = !!to && outcome !== "FAILED" && await applyPromotion(tx, {
        attemptId: a.id, studentId: a.studentId, placementId: a.placementId, subject: a.placement.subject, centreId: a.centreId,
        from, to, outcome, score, percentageScore, changedById: input.markerId, reason: "Level Test marked.",
      });
      const movedTo = moved && to ? to.id : null;
      const claimed = await tx.agePromotionAttempt.updateMany({
        where: { id: a.id, gradedAt: null },
        data: { score, percentageScore, outcome, promotedToAgeId: movedTo, feedback: input.feedback, gradedById: input.markerId, gradedAt: new Date() },
      });
      // Another release got here first: roll back the promotion above.
      if (claimed.count !== 1) throw new AlreadyDecided();
      return movedTo;
    });
  } catch (e) {
    if (e instanceof AlreadyDecided) return null;
    throw e;
  }
  if (promotedToAgeId && to) await notifyPromoted(a.studentId, a.placement.subject, from.displayLabel, to.displayLabel);
  return { outcome, percentageScore, promotedToAgeId };
}
