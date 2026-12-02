// @featuretrace:assessment-grid — Heat grid shaping: age gap, band, the band's heat colour and the KPI strip counts.
// Layer: test
// Data flow: tests → lib/assessment-grid.ts (global)
// Related: lib/assessment-grid.ts
//          app/dashboard/tutor/assessment/page.tsx
import { AGE_BANDS, ageBand, ageGap, gridKpis } from "@/lib/assessment-grid";

describe("assessment grid", () => {
  it("age gap is the level age minus the student's age, to one decimal", () => {
    expect(ageGap(9.5, 8, 6)).toBe(-1);
    expect(ageGap(8, 8, 9)).toBe(0.8);
  });
  it("bands the gap the same way as before", () => {
    expect([0.5, 0, -0.6, -1.5, -2.5].map(ageBand)).toEqual(["ABOVE", "ON_LEVEL", "SLIGHTLY_BELOW", "BELOW", "SIGNIFICANTLY_BELOW"]);
  });
  it("every band has a word and a heat colour (cool above, hot far below)", () => {
    expect(AGE_BANDS.map((b) => b.label)).toEqual(["Above", "On Level", "Slightly Below", "Below", "Sig. Below"]);
    for (const b of AGE_BANDS) expect(b.cell).toMatch(/^#/);
  });
  it("KPIs: students, placed in at least one subject, ready to promote and below level (subject placements)", () => {
    const rows = [
      { placements: { MATHEMATICS: { readyForPromotion: true, ageBand: "BELOW" }, ENGLISH: null } },
      { placements: { MATHEMATICS: null, ENGLISH: { readyForPromotion: false, ageBand: "SIGNIFICANTLY_BELOW" } } },
      { placements: { MATHEMATICS: null, ENGLISH: null } },
    ];
    expect(gridKpis(rows, ["MATHEMATICS", "ENGLISH"])).toEqual({ students: 3, placed: 2, ready: 1, below: 2 });
  });
});
