/**
 * Gamification Utility Functions
 * Provides reusable XP and badge management functions
 */

import { prisma } from "@/lib/prisma";
import { Prisma, XPSource } from "@prisma/client";
import { calculateLevel } from "@/lib/config/gamification";

export type { XPSource };

type Db = Prisma.TransactionClient;

/** Thrown by deductXP when the balance is too low; aborts the surrounding transaction. */
export class InsufficientXPError extends Error {
  constructor() {
    super("INSUFFICIENT_XP");
  }
}

/**
 * Awards XP: `xp` (lifetime, drives level) and `totalXP` (spendable balance) both grow.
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
  const run = async (db: Db) => {
    await db.xPTransaction.create({ data: { userId, amount, description, source, sourceId } });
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

/**
 * Gets user's current XP balance
 * @param userId User ID
 * @returns Current XP total or null if profile doesn't exist
 */
export async function getUserXP(userId: string): Promise<number | null> {
  const profile = await prisma.gamificationProfile.findUnique({
    where: { userId },
    select: { totalXP: true },
  });

  return profile?.totalXP ?? null;
}

/**
 * Checks if user has enough XP for a transaction
 * @param userId User ID
 * @param requiredXP Amount of XP required
 * @returns true if user has enough XP, false otherwise
 */
export async function hasEnoughXP(
  userId: string,
  requiredXP: number
): Promise<boolean> {
  const currentXP = await getUserXP(userId);
  return currentXP !== null && currentXP >= requiredXP;
}

/**
 * Gets a student with their gamification profile
 * Commonly used pattern across API routes
 */
export async function getStudentWithGamification(studentId: string) {
  return await prisma.user.findUnique({
    where: { id: studentId },
    select: {
      id: true,
      name: true,
      email: true,
      centerId: true,
      gamificationProfile: {
        select: {
          totalXP: true,
          level: true,
          streak: true,
        },
      },
    },
  });
}
