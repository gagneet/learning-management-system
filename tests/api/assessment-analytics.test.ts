// @featuretrace:assessment-analytics — Progress vs level grouped by subject or tutor (placement level), for template G charts.
// Layer: test
// Related: lib/supervisor/assessment-analytics.ts
import { progressByGroup } from "@/lib/supervisor/assessment-analytics";

describe("progressByGroup", () => {
  it("buckets each placement's gap under its group, biggest group first", () => {
    const rows = progressByGroup([
      { group: "Numeracy", gap: -2.5 },
      { group: "Numeracy", gap: 0.2 },
      { group: "Numeracy", gap: 1.4 },
      { group: "Reading", gap: -1.2 },
    ]);
    expect(rows.map((r) => r.label)).toEqual(["Numeracy", "Reading"]);
    expect(rows[0]).toMatchObject({ n: 3, values: { behind2: 1, behind1: 0, within: 1, ahead: 1 } });
    expect(rows[1].values.behind1).toBe(1);
  });

  it("caps the number of groups and ignores placements without a gap", () => {
    const rows = progressByGroup([{ group: "A", gap: 0 }, { group: "B", gap: 0 }, { group: "B", gap: 0 }, { group: "C", gap: null }], 1);
    expect(rows.map((r) => r.label)).toEqual(["B"]);
  });
});

describe("weeklyCounts", () => {
  it("counts dates into rolling weeks ending now, oldest first, ignoring older and future dates", async () => {
    const { weeklyCounts } = await import("@/lib/supervisor/assessment-analytics");
    const now = new Date("2026-12-02T12:00:00Z");
    const d = (days: number) => new Date(now.getTime() - days * 86_400_000);
    const out = weeklyCounts([d(0.5), d(1), d(8), d(20), d(40), new Date(now.getTime() + 86_400_000)], now, 4);
    expect(out).toEqual([0, 1, 1, 2]);
  });
});

describe("studentGap / gapCounts", () => {
  it("averages a student's placement gaps (optionally one subject); null without a date of birth or placements", async () => {
    const { studentGap, gapCounts } = await import("@/lib/supervisor/assessment-analytics");
    const now = new Date("2026-12-02T00:00:00Z");
    const dob = new Date("2016-12-02T00:00:00Z"); // 10
    const placements = [
      { subject: "MATHEMATICS", currentAge: { ageYear: 8, ageMonth: 0 } },
      { subject: "READING", currentAge: { ageYear: 11, ageMonth: 0 } },
    ];
    expect(studentGap(dob, placements, now, "Australia/Sydney")).toBeCloseTo(-0.5, 1);
    expect(studentGap(dob, placements, now, "Australia/Sydney", "MATHEMATICS")).toBeCloseTo(-2, 1);
    expect(studentGap(null, placements, now, "Australia/Sydney")).toBeNull();
    expect(studentGap(dob, placements, now, "Australia/Sydney", "WRITING")).toBeNull();
    expect(gapCounts([-2.5, -1.5, 0, 1.2, null])).toEqual({ behind2: 1, behind1: 1, within: 1, ahead: 1 });
  });
});
