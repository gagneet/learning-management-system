// @featuretrace:gamification — XP helper rules: one write path, idempotent per (student, source, event).
// Layer: test
// Related: lib/gamification-utils.ts, lib/config/gamification.ts
import type { Prisma } from "@prisma/client";
import { awardXP, deductXP, refundXP } from "@/lib/gamification-utils";
import { calculateLevel, XP_AWARDS, homeworkXp, promotionXp } from "@/lib/config/gamification";

jest.mock("@/lib/prisma", () => ({ prisma: { $transaction: jest.fn() } }));

type Profile = { userId: string; xp: number; totalXP: number; level: number };

/** Minimal in-memory transaction client: a ledger with the (userId, source, sourceId) unique key. */
function fakeDb(start?: Partial<Profile>) {
  const ledger: Array<{ userId: string; source: string; sourceId?: string | null; amount: number }> = [];
  let profile: Profile | null = start ? { userId: "s1", xp: 0, totalXP: 0, level: 1, ...start } : null;
  const db = {
    ledger,
    get profile() {
      return profile;
    },
    xPTransaction: {
      createMany: jest.fn(async ({ data }: { data: Array<(typeof ledger)[number]> }) => {
        let count = 0;
        for (const row of data) {
          const dup = row.sourceId != null && ledger.some((l) => l.userId === row.userId && l.source === row.source && l.sourceId === row.sourceId);
          if (!dup) {
            ledger.push(row);
            count++;
          }
        }
        return { count };
      }),
    },
    gamificationProfile: {
      upsert: jest.fn(async ({ create, update }: { create: Profile; update: { xp?: { increment: number }; totalXP: { increment: number } } }) => {
        profile = profile
          ? { ...profile, xp: profile.xp + (update.xp?.increment ?? 0), totalXP: profile.totalXP + update.totalXP.increment }
          : { level: 1, ...create, xp: create.xp ?? 0 };
        return profile;
      }),
      update: jest.fn(async ({ data }: { data: Partial<Profile> }) => {
        profile = { ...(profile as Profile), ...data };
        return profile;
      }),
    },
  };
  return db;
}
const asTx = (db: ReturnType<typeof fakeDb>) => db as unknown as Prisma.TransactionClient;

describe("awardXP", () => {
  it("rejects zero, negative and fractional amounts", async () => {
    const db = fakeDb();
    for (const bad of [0, -5, 2.5, Number.NaN]) {
      await expect(awardXP("s1", bad, "x", "GOAL_COMPLETE", asTx(db), "g1")).rejects.toThrow(RangeError);
    }
    expect(db.ledger).toHaveLength(0);
  });

  it("creates the profile and ledger row on the first award", async () => {
    const db = fakeDb();
    const result = await awardXP("s1", 40, "Goal", "GOAL_COMPLETE", asTx(db), "g1");
    expect(result).toMatchObject({ xp: 40, totalXP: 40, level: 1 });
    expect(db.ledger).toEqual([expect.objectContaining({ userId: "s1", source: "GOAL_COMPLETE", sourceId: "g1", amount: 40 })]);
  });

  it("pays a retried event once and returns null the second time", async () => {
    const db = fakeDb({ xp: 10, totalXP: 10 });
    await awardXP("s1", 30, "Goal", "GOAL_COMPLETE", asTx(db), "g1");
    const retry = await awardXP("s1", 30, "Goal", "GOAL_COMPLETE", asTx(db), "g1");
    expect(retry).toBeNull();
    expect(db.profile).toMatchObject({ xp: 40, totalXP: 40 });
    expect(db.ledger).toHaveLength(1);
  });

  it("does not deduplicate awards with no event id (manual recognition)", async () => {
    const db = fakeDb();
    await awardXP("s1", 5, "Well done", "TUTOR_RECOGNITION", asTx(db));
    await awardXP("s1", 5, "Well done", "TUTOR_RECOGNITION", asTx(db));
    expect(db.ledger).toHaveLength(2);
    expect(db.profile?.xp).toBe(10);
  });

  it("the same event id under a different source is a different event", async () => {
    const db = fakeDb();
    await awardXP("s1", 5, "a", "HOMEWORK_SUBMISSION", asTx(db), "h1");
    expect(await awardXP("s1", 5, "b", "HOMEWORK_ONTIME", asTx(db), "h1")).not.toBeNull();
  });

  it("recomputes the level when crossing a boundary (99 → 100)", async () => {
    const db = fakeDb({ xp: 99, totalXP: 99, level: 1 });
    const result = await awardXP("s1", 1, "x", "GOAL_COMPLETE", asTx(db), "g2");
    expect(result?.level).toBe(2);
    expect(db.profile?.level).toBe(2);
  });
});

describe("deductXP", () => {
  it("rejects a zero cost (would write an empty ledger row)", async () => {
    await expect(deductXP("s1", 0, "x", "AWARD_REDEMPTION", asTx(fakeDb({ xp: 10, totalXP: 10, level: 1 })), "r1")).rejects.toThrow(RangeError);
  });
});

describe("refundXP", () => {
  it("rejects non-positive amounts", async () => {
    await expect(refundXP("s1", 0, "x", "r1", asTx(fakeDb({})))).rejects.toThrow(RangeError);
  });

  it("credits the spendable balance only, once per redemption", async () => {
    const db = fakeDb({ xp: 200, totalXP: 50, level: 3 });
    expect(await refundXP("s1", 100, "Rejected", "r1", asTx(db))).toBe(true);
    expect(await refundXP("s1", 100, "Rejected", "r1", asTx(db))).toBe(false);
    expect(db.profile).toMatchObject({ xp: 200, totalXP: 150, level: 3 });
    expect(db.ledger).toEqual([expect.objectContaining({ source: "AWARD_REFUND", sourceId: "r1", amount: 100 })]);
  });
});

describe("XP amounts live in config", () => {
  it("homework XP by score band", () => {
    expect(homeworkXp(95)).toBe(XP_AWARDS.HOMEWORK_EXCELLENT);
    expect(homeworkXp(90)).toBe(XP_AWARDS.HOMEWORK_EXCELLENT);
    expect(homeworkXp(70)).toBe(XP_AWARDS.HOMEWORK_GOOD);
    expect(homeworkXp(50)).toBe(XP_AWARDS.HOMEWORK_PASS);
    expect(homeworkXp(49.9)).toBe(0);
    expect(homeworkXp(Number.NaN)).toBe(0);
  });

  it("promotion XP: skipping a level earns more than a normal promotion", () => {
    expect(promotionXp("LEVEL_SKIPPED")).toBeGreaterThan(promotionXp("PROMOTED"));
  });

  it("level is derived from lifetime XP", () => {
    expect(calculateLevel(0)).toBe(1);
    expect(calculateLevel(99)).toBe(1);
    expect(calculateLevel(100)).toBe(2);
  });
});
