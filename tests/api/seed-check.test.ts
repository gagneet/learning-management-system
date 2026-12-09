// @featuretrace:demo-seed — R2-13: the pure checks behind `npm run seed:check`, on fixtures (never a database).
// Layer: test
// Data flow: fixtures → scripts/seed-check.ts checks → problems (global)
// Related: scripts/seed-check.ts, prisma/seed-demo-term.ts, prisma/seed-skill-tutors.ts, lib/tutoring/plan.ts
import {
  classLevelProblems, databaseName, invoiceMonthProblems, levelTestProblems, parentProblems, planProblems, refusal, yearNumber, yearRange,
} from "@/scripts/seed-check";
import { TIMETABLE, monthName, termName, joinDate } from "@/prisma/seed-demo-term";
import { SKILL_TIMETABLE } from "@/prisma/seed-skill-tutors";
import { ENGLISH_LIVE, LIVE_ROOM } from "@/prisma/seed-demo-extras";
import { oneOffSessions } from "@/prisma/seed-one-off-sessions";

const TZ = "Australia/Sydney";

describe("refuses production", () => {
  it("negative: lms_production is refused unless SEED_CHECK_ALLOW_PROD=1; no URL is refused", () => {
    const url = "postgresql://u:p@localhost:5432/lms_production?schema=public";
    expect(databaseName(url)).toBe("lms_production");
    expect(refusal({ DATABASE_URL: url })).toMatch(/lms_production/);
    expect(refusal({ DATABASE_URL: url, SEED_CHECK_ALLOW_PROD: "true" })).toMatch(/lms_production/);
    expect(refusal({ DATABASE_URL: url, SEED_CHECK_ALLOW_PROD: "1" })).toBeNull();
    expect(refusal({})).toMatch(/not set/);
  });
  it("positive: a test database runs", () => {
    expect(refusal({ DATABASE_URL: "postgresql://u@localhost/lms_test" })).toBeNull();
  });
});

describe("every student has their own parent", () => {
  it("negative: no parent, a non-parent or another centre's parent", () => {
    const p = parentProblems([
      { name: "Mia Chen", centerId: "c1", parent: null },
      { name: "Leo", centerId: "c1", parent: { role: "TEACHER", centerId: "c1" } },
      { name: "Ava", centerId: "c1", parent: { role: "PARENT", centerId: "c2" } },
      { name: "Ok", centerId: "c1", parent: { role: "PARENT", centerId: "c1" } },
    ]);
    expect(p.map((x) => x.detail)).toEqual([
      "Mia Chen has no parent account in their centre", "Leo has no parent account in their centre", "Ava has no parent account in their centre",
    ]);
  });
});

describe("class levels", () => {
  it("reads year ranges and levels", () => {
    expect(yearRange("Maths & English — Years 5–7")).toEqual([5, 7]);
    expect(yearRange("English — Foundation to Year 2 (Room 6)")).toEqual([0, 2]);
    expect(yearRange("Mathematics — Years 6 to 10")).toEqual([6, 10]);
    expect(yearRange("Wed 4 pm Maths & English (hybrid)")).toBeNull();
    expect(yearNumber("Foundation")).toBe(0);
    expect(yearNumber("Year 10")).toBe(10);
    expect(yearNumber(null)).toBeNull();
  });
  it("negative: a Year 2 student in 'Years 5–7' (the review's case)", () => {
    expect(classLevelProblems([{ name: "Maths & English — Years 5–7", members: [{ name: "Sam", levels: [2] }, { name: "Kim", levels: [2, 6] }] }]))
      .toEqual([{ check: "class level", detail: '"Maths & English — Years 5–7" has Sam at Year 2' }]);
  });
  it("positive/edge: classes named by time pass; unplaced members pass", () => {
    expect(classLevelProblems([{ name: "Tue 4 pm English", members: [{ name: "Sam", levels: [0] }] }])).toEqual([]);
    expect(classLevelProblems([{ name: "Years 3–5", members: [{ name: "New", levels: [] }] }])).toEqual([]);
  });
  it("positive: the seed's weekly groups are named by time, and the rooms with a range hold that range", () => {
    for (const s of [...TIMETABLE, ...SKILL_TIMETABLE]) expect(yearRange(s.title), s.title).toBeNull();
    expect(yearRange(LIVE_ROOM.title)).toBeNull();
    expect(yearRange(ENGLISH_LIVE.title)).toEqual([0, 2]); // Ruby (F), Noah (F), Aisha (Year 2): see seed-skill-tutors
  });
});

describe("invoice months", () => {
  it("negative: 'February 2026' on a November invoice; positive: the invoice's own month, or no month", () => {
    const issueDate = new Date("2026-11-01T09:00:00+11:00");
    expect(invoiceMonthProblems([{ invoiceNumber: "INV-1", issueDate, timeZone: TZ, lines: ["Monthly Unlimited Access - February 2026"] }]))
      .toEqual([{ check: "invoice month", detail: 'INV-1 (November 2026): "Monthly Unlimited Access - February 2026"' }]);
    expect(invoiceMonthProblems([{ invoiceNumber: "INV-2", issueDate, timeZone: TZ, lines: [`Tutoring — ${monthName(issueDate, TZ)}`, "Course materials"] }])).toEqual([]);
  });
  it("edge: the month is read in the centre's zone (1 Nov in Sydney is 31 Oct UTC)", () => {
    const issueDate = new Date("2026-10-31T22:00:00Z");
    expect(monthName(issueDate, TZ)).toBe("November 2026");
    expect(invoiceMonthProblems([{ invoiceNumber: "INV-3", issueDate, timeZone: TZ, lines: ["Fees — November 2026"] }])).toEqual([]);
  });
});

describe("level tests", () => {
  it("negative: a level and subject with lessons but no test, reported once", () => {
    const lessons = [{ ageId: "a8", label: "8.01", subject: "ENGLISH" }, { ageId: "a8", label: "8.01", subject: "ENGLISH" }, { ageId: "a8", label: "8.01", subject: "MATHEMATICS" }];
    expect(levelTestProblems(lessons, [{ ageId: "a8", subject: "MATHEMATICS" }])).toEqual([{ check: "level test", detail: "ENGLISH at 8.01 has no Level Test" }]);
    expect(levelTestProblems(lessons, [{ ageId: "a8", subject: "MATHEMATICS" }, { ageId: "a8", subject: "ENGLISH" }])).toEqual([]);
  });
});

describe("plan minutes", () => {
  it("negative: 14 / 7 / 69, and a 60-minute plan in a 90-minute session; positive: 15 / 5 / 70", () => {
    expect(planProblems([
      { session: "S", minutes: 90, student: "A", items: [14, 7, 69] },
      { session: "S", minutes: 90, student: "B", items: [20, 20, 20] },
      { session: "S", minutes: 90, student: "C", items: [15, 5, 70] },
      { session: "S", minutes: 90, student: "D", items: [] },
    ]).map((p) => p.detail)).toEqual(['"S" (90 min), A: 14 / 7 / 69', '"S" (90 min), B: 20 / 20 / 20']);
  });
});

describe("the seed's own names and dates (R2-13)", () => {
  it("southern-hemisphere terms", () => {
    expect(termName(new Date("2026-12-09T00:00:00Z"), TZ)).toBe("Term 4 2026");
    expect(termName(new Date("2026-03-01T00:00:00Z"), TZ)).toBe("Term 1 2026");
    expect(termName(new Date("2026-08-01T00:00:00Z"), TZ)).toBe("Term 3 2026");
  });
  it("one-off sessions have tutoring titles, not course names", () => {
    const titles = Object.values(oneOffSessions(new Date("2026-12-09T03:00:00Z"), TZ)).map((s) => s.data.title);
    for (const t of titles) expect(t, t).not.toMatch(/Programming|HTML|CSS|Variables|Algebra/);
  });
  it("join dates: before the term for placed students (some last year), just before placement for the intake", () => {
    const now = new Date("2026-12-09T00:00:00Z");
    const placed = new Date(now.getTime() - 182 * 86_400_000);
    const dates = Array.from({ length: 12 }, (_, i) => joinDate(now, placed, i));
    expect(dates.every((d) => d <= placed)).toBe(true);
    expect(new Set(dates.map((d) => d.toISOString().slice(0, 10))).size).toBeGreaterThan(8);
    expect(dates.some((d) => d.getUTCFullYear() === 2025)).toBe(true);
    const intake = new Date(now.getTime() - 20 * 86_400_000);
    expect(joinDate(now, intake, 3)).toEqual(new Date(intake.getTime() - 2 * 86_400_000));
  });
});
