// @featuretrace:rewards — Phase 6 rewards: XP only for mastery, tutor stars with a reason, a cooperative group goal, a weekly run with repair.
// Layer: test
// Related: lib/config/gamification.ts
//          lib/rewards/stars.ts
//          lib/rewards/weekly-run.ts
//          lib/rewards/group-goal.ts
//          app/api/v1/tutor-stars/route.ts
//          docs/research/gamification-young-learners.md §4
import { XP_AWARDS, MASTERY_THRESHOLD, homeworkXp, lessonMasteryXp, promotionXp } from "@/lib/config/gamification";
import { STAR_REASONS, validateStar } from "@/lib/rewards/stars";
import { weeklyRun, weekStart, type WeekAttendance } from "@/lib/rewards/weekly-run";
import { groupGoalProgress } from "@/lib/rewards/group-goal";

describe("XP only for mastery events (rule 1, 3)", () => {
  it("the published amounts: +50 lesson mastered, +150 goal reached, +200 promotion passed, stars ≤ one lesson", () => {
    expect(XP_AWARDS.LESSON_MASTERED).toBe(50);
    expect(XP_AWARDS.GOAL_REACHED).toBe(150);
    expect(XP_AWARDS.PROMOTION_PASSED).toBe(200);
    expect(XP_AWARDS.TUTOR_STAR).toBeLessThanOrEqual(XP_AWARDS.LESSON_MASTERED);
    expect(MASTERY_THRESHOLD).toBe(80);
  });
  it("a lesson or homework set pays only when mastered (≥ 80 %), never by score band", () => {
    expect(lessonMasteryXp(80)).toBe(50);
    expect(lessonMasteryXp(100)).toBe(50);
    expect(lessonMasteryXp(79.9)).toBe(0);
    expect(homeworkXp(95)).toBe(50);
    expect(homeworkXp(70)).toBe(0);
    expect(homeworkXp(Number.NaN)).toBe(0);
  });
  it("passing a promotion test pays the same however it was passed", () => {
    expect(promotionXp("PROMOTED")).toBe(200);
    expect(promotionXp("LEVEL_SKIPPED")).toBe(200);
  });
});

describe("tutor stars (rules 4, 7, 13)", () => {
  it("reasons are about effort and strategy, never ability", () => {
    expect(STAR_REASONS.map((r) => r.label)).toEqual(["Kept trying", "Great strategy", "Checked own work", "Helped the group"]);
    for (const r of STAR_REASONS) expect(r.label).not.toMatch(/smart|clever|genius|best/i);
  });
  it("validates a star: a known reason, an optional short note", () => {
    expect(validateStar({ studentId: "s1", reason: "KEPT_TRYING" })).toEqual({ ok: true, value: { studentId: "s1", reason: "KEPT_TRYING", note: null, sessionId: null } });
    expect(validateStar({ studentId: "s1", reason: "GREAT_STRATEGY", note: "  Drew a bar model first. ", sessionId: "x" })).toMatchObject({ ok: true, value: { note: "Drew a bar model first.", sessionId: "x" } });
    expect(validateStar({ studentId: "s1", reason: "SO_SMART" }).ok).toBe(false);
    expect(validateStar({ reason: "KEPT_TRYING" }).ok).toBe(false);
    expect(validateStar({ studentId: "s1", reason: "KEPT_TRYING", note: "x".repeat(301) }).ok).toBe(false);
  });
});

describe("weekly run with repair (rule 17)", () => {
  const w = (attended: number, absent = 0, repaired = 0): WeekAttendance => ({ attended, absent, repaired });
  it("a week with a session attended counts; an absence fixed by a catch-up counts as Fixed", () => {
    const run = weeklyRun([w(1), w(0, 1, 1), w(2), w(1)]);
    expect(run.weeks).toEqual(["kept", "fixed", "kept", "kept"]);
    expect(run.length).toBe(4);
  });
  it("an unrepaired absence breaks the run, but a week with nothing scheduled only pauses it", () => {
    expect(weeklyRun([w(1), w(0, 1, 0), w(1), w(0), w(1)])).toEqual({ weeks: ["kept", "missed", "kept", "paused", "kept"], length: 2 });
  });
  it("the current week with nothing yet doesn't count against you", () => {
    expect(weeklyRun([w(1), w(1), w(0)])).toEqual({ weeks: ["kept", "kept", "paused"], length: 2 });
  });
  it("weeks start on Monday", () => {
    expect(weekStart(new Date("2026-12-02T10:00:00Z")).toISOString()).toBe("2026-11-30T00:00:00.000Z");
    expect(weekStart(new Date("2026-11-30T00:00:00Z")).toISOString()).toBe("2026-11-30T00:00:00.000Z");
    expect(weekStart(new Date("2026-12-06T23:59:00Z")).toISOString()).toBe("2026-11-30T00:00:00.000Z");
  });
});

describe("group goal (rule 14)", () => {
  it("everyone's mastery counts toward one shared number; nobody is ranked", () => {
    const p = groupGoalProgress({ target: 12, masteredByStudent: { a: 3, b: 0, c: 5 } });
    expect(p).toEqual({ done: 8, target: 12, pct: 67, reached: false });
    expect(p).not.toHaveProperty("leader");
    expect(groupGoalProgress({ target: 4, masteredByStudent: { a: 3, b: 2 } })).toMatchObject({ done: 5, pct: 100, reached: true });
  });
});
