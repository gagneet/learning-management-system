// @featuretrace:badges — R2-13 #8: seeded mastery points equal the sum of the student's seeded point events.
// Layer: test
// Related: prisma/seed-rewards.ts
vi.mock("@/lib/prisma", () => ({ prisma: {} }));
import { profileFromEvents } from "../../prisma/seed-rewards";
import { calculateLevel } from "@/lib/config/gamification";

describe("profileFromEvents", () => {
  it("lifetime = earnings, balance = earnings less spending, level kept in step", () => {
    const p = profileFromEvents([
      { amount: 50, source: "LESSON_MASTERED" },
      { amount: 50, source: "LESSON_MASTERED" },
      { amount: 200, source: "PROMOTION_PASSED" },
      { amount: -50, source: "AWARD_REDEMPTION" },
    ]);
    expect(p).toEqual({ xp: 300, totalXP: 250, level: calculateLevel(300) });
  });
  it("a refund returns spending to the balance without counting as earned", () => {
    expect(profileFromEvents([{ amount: 100, source: "GOAL_COMPLETE" }, { amount: -40, source: "AWARD_REDEMPTION" }, { amount: 40, source: "AWARD_REFUND" }])).toMatchObject({ xp: 100, totalXP: 100 });
  });
  it("no events, no points", () => {
    expect(profileFromEvents([])).toEqual({ xp: 0, totalXP: 0, level: 1 });
  });
});
