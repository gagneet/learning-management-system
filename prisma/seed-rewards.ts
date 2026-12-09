// @featuretrace:badges — R2-6 / R2-13 #8: seeded mastery points are the sum of the student's seeded point events, and
//                       badges are awarded by the same function the product uses. Runs last, after every seeded record.
// Layer: seed
// Data flow: seeded AgeLessonCompletion · StudentGoal · AgePromotionAttempt · TutorStar · AwardRedemption
//            → XPTransaction (same source + sourceId as the live routes) → GamificationProfile = sums → awardBadgesFor (centre-scoped)
// Related: lib/config/gamification.ts, lib/gamification-utils.ts, lib/rewards/badges.ts
// Tests: tests/api/badges.test.ts
import type { Prisma } from '@prisma/client';
import type { prisma as Client } from '../lib/prisma';
import { XP_AWARDS, calculateLevel, lessonMasteryXp } from '../lib/config/gamification';
import { awardBadgesFor } from '../lib/rewards/badges';

type Db = typeof Client;
type Event = Prisma.XPTransactionCreateManyInput;

/** Lifetime points = every earning; balance = earnings less what was spent (the AWARD_REDEMPTION rows are negative). */
export function profileFromEvents(events: Pick<Event, 'amount' | 'source'>[]): { xp: number; totalXP: number; level: number } {
  const xp = events.filter((e) => e.amount > 0 && e.source !== 'AWARD_REFUND').reduce((s, e) => s + e.amount, 0);
  const totalXP = events.reduce((s, e) => s + e.amount, 0);
  return { xp, totalXP, level: calculateLevel(xp) };
}

export async function seedPointsAndBadges(db: Db): Promise<{ students: number; events: number; badges: number }> {
  const [lessons, goals, promotions, stars, redemptions] = await Promise.all([
    db.ageLessonCompletion.findMany({ where: { status: 'MARKED' }, select: { id: true, studentId: true, percentageScore: true, gradedAt: true, lesson: { select: { title: true } } } }),
    db.studentGoal.findMany({ where: { isAchieved: true }, select: { id: true, studentId: true, goalText: true, achievedAt: true } }),
    db.agePromotionAttempt.findMany({ where: { outcome: { in: ['PROMOTED', 'LEVEL_SKIPPED'] } }, select: { id: true, studentId: true, gradedAt: true } }),
    db.tutorStar.findMany({ select: { id: true, studentId: true, createdAt: true } }),
    db.awardRedemption.findMany({ where: { status: { not: 'REJECTED' } }, select: { id: true, studentId: true, xpSpent: true, redeemedAt: true, award: { select: { name: true } } } }),
  ]);
  const events: Event[] = [
    ...lessons
      .filter((c) => lessonMasteryXp(c.percentageScore ?? Number.NaN) > 0)
      .map((c) => ({ userId: c.studentId, amount: XP_AWARDS.LESSON_MASTERED, source: 'LESSON_MASTERED' as const, sourceId: c.id, description: `Lesson mastered: ${c.lesson.title}`, createdAt: c.gradedAt ?? undefined })),
    ...goals.map((g) => ({ userId: g.studentId, amount: XP_AWARDS.GOAL_REACHED, source: 'GOAL_COMPLETE' as const, sourceId: g.id, description: `Goal achieved: ${g.goalText}`, createdAt: g.achievedAt ?? undefined })),
    ...promotions.map((p) => ({ userId: p.studentId, amount: XP_AWARDS.PROMOTION_PASSED, source: 'PROMOTION_PASSED' as const, sourceId: p.id, description: 'Promotion test passed', createdAt: p.gradedAt ?? undefined })),
    ...stars.map((s) => ({ userId: s.studentId, amount: XP_AWARDS.TUTOR_STAR, source: 'TUTOR_RECOGNITION' as const, sourceId: s.id, description: 'Tutor star', createdAt: s.createdAt })),
    ...redemptions.map((r) => ({ userId: r.studentId, amount: -r.xpSpent, source: 'AWARD_REDEMPTION' as const, sourceId: r.id, description: `Redeemed award: ${r.award.name}`, createdAt: r.redeemedAt })),
  ];
  await db.xPTransaction.createMany({ data: events, skipDuplicates: true });

  // Points are read back from the ledger, so a re-run (skipDuplicates) still leaves profile = sum of events.
  const students = await db.user.findMany({ where: { role: 'STUDENT' }, select: { id: true, centerId: true } });
  let badges = 0;
  for (const s of students) {
    const ledger = await db.xPTransaction.findMany({ where: { userId: s.id }, select: { amount: true, source: true } });
    const profile = profileFromEvents(ledger);
    if (profile.totalXP < 0) throw new Error(`Seeded redemptions exceed the points earned for student ${s.id}`);
    await db.gamificationProfile.upsert({ where: { userId: s.id }, update: profile, create: { userId: s.id, ...profile } });
    if (s.centerId) badges += (await awardBadgesFor(s.id, s.centerId)).length;
  }
  return { students: students.length, events: events.length, badges };
}
