// @featuretrace:badges — R2-6: one badge set for the tutoring model, awarded by awardBadgesFor where a lesson is marked,
//                       attendance or a wrap-up is saved, or a catch-up is finished. Kept when moderation later changes a mark.
// Layer: test
// Related: lib/rewards/badges.ts
//          lib/config/gamification.ts
//          lib/student-awards.ts
//          components/student-awards/AwardsView.tsx
import type { Mock } from "vitest";
import { readFileSync } from "node:fs";
import { createElement as h } from "react";
import { renderToStaticMarkup } from "react-dom/server";

vi.mock("@/lib/prisma", () => ({
  prisma: {
    badgeDefinition: { findMany: vi.fn() },
    badgeAward: { findMany: vi.fn(), createMany: vi.fn(), deleteMany: vi.fn() },
    ageLessonCompletion: { findMany: vi.fn() },
    studentAgeAssessment: { count: vi.fn() },
    ageAssessmentHistory: { count: vi.fn() },
    catchUpPackage: { findMany: vi.fn() },
    sessionOutcome: { findMany: vi.fn() },
    attendanceRecord: { count: vi.fn() },
    user: { findUnique: vi.fn() },
    notification: { createMany: vi.fn() },
  },
}));
vi.mock("@/lib/gamification-settings", () => ({ gamificationFor: vi.fn() }));
vi.mock("@/lib/tutoring/mastery-rules-db", () => ({ masteryRulesFor: vi.fn() }));

import { prisma } from "@/lib/prisma";
import { gamificationFor } from "@/lib/gamification-settings";
import { masteryRulesFor } from "@/lib/tutoring/mastery-rules-db";
import { awardBadgesFor } from "@/lib/rewards/badges";
import { TUTORING_BADGES, badgeEarned, masteryPoints, readBadgeCriteria } from "@/lib/config/gamification";
import { badgeTiles } from "@/lib/student-awards";
import AwardsView, { type AwardsViewData } from "@/components/student-awards/AwardsView";

const m = (f: unknown) => f as Mock;
const DEFS = TUTORING_BADGES.map((b, i) => ({ id: `b${i}`, name: b.name, criteria: b.criteria }));
const idOf = (name: string) => DEFS.find((d) => d.name === name)!.id;
const done = (lessonId: string, pct: number | null, status = "MARKED") => ({ lessonId, status, percentageScore: pct, score: null, maxScore: null });

/** A student's records; every count defaults to nothing. */
function setup(o: {
  enabled?: boolean;
  completions?: ReturnType<typeof done>[];
  ready?: number;
  promoted?: number;
  catchUps?: { completedAt: Date | null; dueDate: Date }[];
  repeats?: string[];
  attended?: number;
  held?: string[];
  passMark?: number;
}) {
  m(gamificationFor).mockResolvedValue({ enabled: o.enabled ?? true, prizeShop: false });
  m(masteryRulesFor).mockResolvedValue(new Map([["s1", { passMark: o.passMark ?? 80, timeFactor: 1 }]]));
  m(prisma.badgeDefinition.findMany).mockResolvedValue(DEFS);
  m(prisma.badgeAward.findMany).mockResolvedValue((o.held ?? []).map((badgeId) => ({ badgeId })));
  m(prisma.badgeAward.createMany).mockResolvedValue({ count: 1 });
  m(prisma.ageLessonCompletion.findMany).mockResolvedValue(o.completions ?? []);
  m(prisma.studentAgeAssessment.count).mockResolvedValue(o.ready ?? 0);
  m(prisma.ageAssessmentHistory.count).mockResolvedValue(o.promoted ?? 0);
  m(prisma.catchUpPackage.findMany).mockResolvedValue(o.catchUps ?? []);
  m(prisma.sessionOutcome.findMany).mockResolvedValue((o.repeats ?? []).map((ageLessonId) => ({ ageLessonId })));
  m(prisma.attendanceRecord.count).mockResolvedValue(o.attended ?? 0);
  m(prisma.user.findUnique).mockResolvedValue({ name: "Mia Chen", parentId: "p1" });
  m(prisma.notification.createMany).mockResolvedValue({ count: 2 });
}
const awarded = () => m(prisma.badgeAward.createMany).mock.calls.map((c) => c[0].data[0].badgeId);

beforeEach(() => vi.clearAllMocks());

describe("the badge set", () => {
  it("five badges, each earnable in this product; none compares children, none pays points", () => {
    expect(TUTORING_BADGES.map((b) => b.criteria.type)).toEqual(["lessons_mastered", "level_finished", "catchup_on_time", "tried_again", "sessions_attended"]);
    expect(TUTORING_BADGES[0].name).toBe("First Steps");
    for (const b of TUTORING_BADGES) {
      expect(b.xpValue).toBe(0);
      expect(b.category).not.toMatch(/STREAK|SOCIAL/);
      expect(`${b.name} ${b.description}`).not.toMatch(/course|best|top|rank|streak|classmate|first \d+ users/i);
    }
  });
  it("reads criteria from the stored JSON; course-era criteria are not ours", () => {
    expect(readBadgeCriteria({ type: "sessions_attended", count: 10 })).toEqual({ type: "sessions_attended", count: 10 });
    expect(readBadgeCriteria({ type: "course_completion", count: 1 })).toBeNull();
    expect(readBadgeCriteria(null)).toBeNull();
    expect(badgeEarned({ type: "sessions_attended", count: 10 }, { lessons_mastered: 0, level_finished: 0, catchup_on_time: 0, tried_again: 0, sessions_attended: 9 })).toBe(false);
  });
});

describe("awardBadgesFor", () => {
  it("negative: a lesson marked below the pass mark awards no mastery badge", async () => {
    setup({ completions: [done("l1", 79)] });
    expect(await awardBadgesFor("s1", "c1")).toEqual([]);
    expect(prisma.badgeAward.createMany).not.toHaveBeenCalled();
    expect(prisma.notification.createMany).not.toHaveBeenCalled();
  });

  it("negative: uses the student's own pass mark (WF-3g), not a fixed 80", async () => {
    setup({ completions: [done("l1", 72)], passMark: 70 });
    expect(await awardBadgesFor("s1", "c1")).toEqual(["First Steps"]);
  });

  it("negative: a badge already held is never awarded again", async () => {
    setup({ completions: [done("l1", 90)], held: [idOf("First Steps")] });
    expect(await awardBadgesFor("s1", "c1")).toEqual([]);
    expect(prisma.badgeAward.createMany).not.toHaveBeenCalled();
  });

  it("negative: a concurrent award that lost the race (skipDuplicates → 0) does not notify", async () => {
    setup({ completions: [done("l1", 90)] });
    m(prisma.badgeAward.createMany).mockResolvedValue({ count: 0 });
    expect(await awardBadgesFor("s1", "c1")).toEqual([]);
    expect(prisma.notification.createMany).not.toHaveBeenCalled();
  });

  it("negative: awards switched off for the centre → nothing is read or awarded", async () => {
    setup({ enabled: false, completions: [done("l1", 100)], attended: 50 });
    expect(await awardBadgesFor("s1", "c1")).toEqual([]);
    expect(prisma.badgeDefinition.findMany).not.toHaveBeenCalled();
    expect(prisma.badgeAward.createMany).not.toHaveBeenCalled();
  });

  it("positive: marking the last lesson of a level awards the level badge and tells student and parent once", async () => {
    setup({ completions: [1, 2, 3, 4, 5, 6].map((n) => done(`l${n}`, 90)), ready: 1, held: [idOf("First Steps")] });
    expect(await awardBadgesFor("s1", "c1")).toEqual(["Level Up"]);
    expect(awarded()).toEqual([idOf("Level Up")]);
    const rows = m(prisma.notification.createMany).mock.calls[0][0].data;
    expect(rows.map((r: { userId: string }) => r.userId)).toEqual(["s1", "p1"]);
    expect(rows[0].message).toContain("Level Up");
    expect(rows[1].message).toBe('Mia Chen earned the "Level Up" badge.');
    // Review on #140: the stored data keeps who earned it, for re-rendering.
    expect(rows[1].data).toMatchObject({ badgeName: "Level Up", studentName: "Mia Chen" });

    // Marking again: already held, nobody is told twice.
    vi.clearAllMocks();
    setup({ completions: [1, 2, 3, 4, 5, 6].map((n) => done(`l${n}`, 90)), ready: 1, held: [idOf("First Steps"), idOf("Level Up")] });
    expect(await awardBadgesFor("s1", "c1")).toEqual([]);
    expect(prisma.notification.createMany).not.toHaveBeenCalled();
  });

  it("positive: a promotion already passed also counts as a level finished", async () => {
    setup({ promoted: 1 });
    expect(await awardBadgesFor("s1", "c1")).toEqual(["Level Up"]);
  });

  it("positive: catch-up done by its due date, a lesson mastered after Repeat, ten sessions attended", async () => {
    const due = new Date("2026-12-10T00:00:00Z");
    setup({
      completions: [done("l1", 95), done("l2", null, "COMPLETED")],
      catchUps: [{ completedAt: new Date("2026-12-11T00:00:00Z"), dueDate: due }, { completedAt: new Date("2026-12-09T00:00:00Z"), dueDate: due }],
      repeats: ["l2"],
      attended: 10,
    });
    expect(await awardBadgesFor("s1", "c1")).toEqual(["First Steps", "Caught Up", "Never Give Up", "Ten Sessions"]);
  });

  it("negative: a late catch-up, a Repeat not yet mastered, nine sessions → none of those badges", async () => {
    setup({
      completions: [done("l2", 50)],
      catchUps: [{ completedAt: new Date("2026-12-11T00:00:00Z"), dueDate: new Date("2026-12-10T00:00:00Z") }],
      repeats: ["l2"],
      attended: 9,
    });
    expect(await awardBadgesFor("s1", "c1")).toEqual([]);
  });

  it("edge: a mark re-released lower after moderation keeps the badge (decision 2026-12-09)", async () => {
    setup({ completions: [done("l1", 40)], held: [idOf("First Steps")] });
    expect(await awardBadgesFor("s1", "c1")).toEqual([]);
    expect(prisma.badgeAward.deleteMany).not.toHaveBeenCalled();
  });

  it("edge: a failure never breaks the save that called it", async () => {
    setup({});
    m(prisma.badgeDefinition.findMany).mockRejectedValue(new Error("db down"));
    const err = vi.spyOn(console, "error").mockImplementation(() => {});
    expect(await awardBadgesFor("s1", "c1")).toEqual([]);
    err.mockRestore();
  });

  it("edge: a student without a parent: only the student is told", async () => {
    setup({ completions: [done("l1", 90)] });
    m(prisma.user.findUnique).mockResolvedValue({ name: "Ava", parentId: null });
    await awardBadgesFor("s1", "c1");
    expect(m(prisma.notification.createMany).mock.calls[0][0].data).toHaveLength(1);
  });
});

describe("one number, one name: mastery points", () => {
  it("points are the spendable balance on every page (profile, awards, prizes, tutor view)", () => {
    expect(masteryPoints({ xp: 300, totalXP: 250 })).toBe(250);
    expect(masteryPoints({ xp: 300, totalXP: null })).toBe(300);
    expect(masteryPoints(null)).toBe(0);
  });
});

describe("young band (5–8): badges as pictures with one short line", () => {
  const data = (young: boolean): AwardsViewData => ({
    levels: [], points: 50, certificates: { earned: [], next: [] }, stars: [], prizeShop: false, balance: 50, prizes: [], young,
    badges: badgeTiles(
      DEFS.map((d, i) => ({ id: d.id, name: d.name, description: TUTORING_BADGES[i].description, category: TUTORING_BADGES[i].category, isActive: true, criteria: d.criteria })),
      [{ badgeId: idOf("First Steps"), awardedAt: new Date() }],
    ),
  });
  it("young: name only under the picture; older: name and how to earn it", () => {
    const young = renderToStaticMarkup(h(AwardsView, { data: data(true) }));
    const older = renderToStaticMarkup(h(AwardsView, { data: data(false) }));
    expect(young).toContain("First Steps");
    expect(young).not.toContain(TUTORING_BADGES[0].description);
    expect(older).toContain(TUTORING_BADGES[0].description);
    expect(young).toContain('data-badge="lessons_mastered"');
  });
  it("no XP level anywhere on the awards page", () => {
    const html = renderToStaticMarkup(h(AwardsView, { data: data(false) }));
    expect(html).not.toMatch(/\bXP\b|Level \d+ ·|to next level/);
  });
});

describe("level, points and to-next agree on every page", () => {
  // There is no points-derived level to disagree about (research rule 5): every page shows masteryPoints(), named "Mastery points".
  const files = [
    "app/dashboard/profile/page.tsx",
    "app/dashboard/tutor/students/[studentId]/StudentProfileClient.tsx",
    "app/dashboard/student/gamification/page.tsx",
    "app/dashboard/student/awards/page.tsx",
  ];
  it.each(files)("%s reads points through masteryPoints and prints no stored or derived XP level", (f) => {
    const src = readFileSync(f, "utf8");
    expect(src).toContain("masteryPoints(");
    expect(src).not.toMatch(/gamificationProfile\.level|getXpForNextLevel|calculateLevel|"XP"|XP to next/);
  });
});

describe("the migration and the seed carry the same badge set", () => {
  it("every badge in TUTORING_BADGES is inserted by the migration with its criteria, and the rest are archived", () => {
    const sql = readFileSync("prisma/migrations/20261211110000_r2_6_tutoring_badges/migration.sql", "utf8");
    for (const b of TUTORING_BADGES) {
      expect(sql).toContain(`'${b.name}', '${b.description}', '${b.category}'`);
      expect(sql).toContain(JSON.stringify(b.criteria));
    }
    expect(sql).toMatch(/SET "isActive" = false/);
    expect(sql).not.toMatch(/DELETE FROM/i);
  });
});
