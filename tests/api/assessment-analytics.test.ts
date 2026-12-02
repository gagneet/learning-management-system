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
