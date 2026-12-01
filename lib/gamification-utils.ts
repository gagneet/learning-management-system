// @featuretrace:gamification — The single XP write path (award, spend, refund).
// Layer: service
// Related: lib/config/gamification.ts, app/api/gamification/award-xp/route.ts

import { prisma } from "@/lib/prisma";
import { Prisma, XPSource, BadgeCategory } from "@prisma/client";
import { calculateLevel } from "@/lib/config/gamification";

export type { XPSource };

type Db = Prisma.TransactionClient;

/** Thrown by deductXP when the balance is too low; aborts the surrounding transaction. */
export class InsufficientXPError extends Error {
  constructor() {
    super("INSUFFICIENT_XP");
  }
}

function assertPositiveInt(amount: number) {
  if (!Number.isInteger(amount) || amount <= 0) throw new RangeError(`XP amount must be a positive integer, got ${amount}`);
}

/**
 * The only way XP is earned: `xp` (lifetime, drives level) and `totalXP` (spendable balance) both grow.
 * Idempotent per (userId, source, sourceId): a retried event returns null and changes nothing.
 * Awards without a sourceId (manual recognition) are never deduplicated.
 * Pass `tx` to run inside a caller's transaction.
 */
export async function awardXP(
  userId: string,
  amount: number,
  description: string,
  source: XPSource,
  tx?: Db,
  sourceId?: string
) {
  assertPositiveInt(amount);
  const run = async (db: Db) => {
    // ON CONFLICT DO NOTHING: a duplicate never aborts the caller's transaction.
    const { count } = await db.xPTransaction.createMany({
      data: [{ userId, amount, description, source, sourceId }],
      skipDuplicates: true,
    });
    if (count === 0) return null;
    const profile = await db.gamificationProfile.upsert({
      where: { userId },
      create: { userId, xp: amount, totalXP: amount, lastActivityAt: new Date() },
      update: { xp: { increment: amount }, totalXP: { increment: amount }, lastActivityAt: new Date() },
    });
    const level = calculateLevel(profile.xp);
    if (level !== profile.level) {
      await db.gamificationProfile.update({ where: { userId }, data: { level } });
    }
    return { ...profile, level };
  };
  return tx ? run(tx) : prisma.$transaction(run);
}

/**
 * Returns spent XP to the spendable balance (a rejected redemption). Lifetime xp/level are untouched.
 * Idempotent per redemption: returns false if this redemption was already refunded.
 */
export async function refundXP(userId: string, amount: number, description: string, redemptionId: string, tx?: Db) {
  assertPositiveInt(amount);
  const run = async (db: Db) => {
    const { count } = await db.xPTransaction.createMany({
      data: [{ userId, amount, description, source: "AWARD_REFUND", sourceId: redemptionId }],
      skipDuplicates: true,
    });
    if (count === 0) return false;
    await db.gamificationProfile.upsert({
      where: { userId },
      create: { userId, totalXP: amount },
      update: { totalXP: { increment: amount } },
    });
    return true;
  };
  return tx ? run(tx) : prisma.$transaction(run);
}

/**
 * Spends XP from the spendable balance (totalXP) only; lifetime xp/level are untouched.
 * Throws InsufficientXPError when the balance is too low (atomic guard).
 */
export async function deductXP(
  userId: string,
  amount: number,
  description: string,
  source: XPSource,
  tx?: Db,
  sourceId?: string
) {
  const cost = Math.abs(amount);
  assertPositiveInt(cost);
  const run = async (db: Db) => {
    const { count } = await db.gamificationProfile.updateMany({
      where: { userId, totalXP: { gte: cost } },
      data: { totalXP: { decrement: cost } },
    });
    if (count !== 1) throw new InsufficientXPError();
    await db.xPTransaction.create({ data: { userId, amount: -cost, description, source, sourceId } });
  };
  return tx ? run(tx) : prisma.$transaction(run);
}

/** A badge as shown to students, parents and tutors (catalogue definition + when it was awarded). */
export type BadgeView = {
  id: string;
  name: string;
  description: string;
  category: BadgeCategory;
  iconUrl: string | null;
  earnedAt: Date;
};

/** Prisma args for reading a student's badges, newest first; map the rows with toBadgeView. */
export const badgeAwardArgs = {
  include: { badge: true },
  orderBy: { awardedAt: "desc" },
} satisfies Prisma.BadgeAwardFindManyArgs;

export function toBadgeView(award: Prisma.BadgeAwardGetPayload<{ include: { badge: true } }>): BadgeView {
  const { badge } = award;
  return { id: award.id, name: badge.name, description: badge.description, category: badge.category, iconUrl: badge.iconUrl, earnedAt: award.awardedAt };
}
