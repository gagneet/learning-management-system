// @featuretrace:tutoring-levels — Level labels per audience (TC-2).
// Layer: test
// Data flow: lib/tutoring/levels.ts pure rules (global)
// Related: lib/tutoring/levels.ts
//          app/dashboard/parent/assessment/ParentAssessmentClient.tsx
import { audienceForRole, levelLabel, yearLevelRange } from "@/lib/tutoring/levels";

const age = (displayLabel: string, australianYear: string | null) => ({ displayLabel, australianYear });

describe("TC-2 level labels", () => {
  it("shows parents and students only the Australian Year level", () => {
    expect(levelLabel(age("8.3", "Year 3"), "FAMILY")).toBe("Year 3");
    expect(levelLabel(age("5.4", "Foundation"), "FAMILY")).toBe("Foundation");
  });

  it("never falls back to the assessment age for families", () => {
    expect(levelLabel(age("8.3", null), "FAMILY")).toBe("Year level pending");
  });

  it("shows staff the assessment age alongside the Year level", () => {
    expect(levelLabel(age("8.3", "Year 3"), "STAFF")).toBe("8.3 · Year 3");
    expect(levelLabel(age("8.3", null), "STAFF")).toBe("8.3");
  });

  it("maps roles to audiences", () => {
    expect(audienceForRole("PARENT")).toBe("FAMILY");
    expect(audienceForRole("STUDENT")).toBe("FAMILY");
    for (const r of ["TEACHER", "CENTER_SUPERVISOR", "CENTER_ADMIN", "SUPER_ADMIN", "FINANCE_ADMIN"]) {
      expect(audienceForRole(r)).toBe("STAFF");
    }
  });

  it("summarises several subjects as a Year-level range for families", () => {
    expect(yearLevelRange(["Year 3", "Year 2", "Year 3"])).toBe("Year 2–3");
    expect(yearLevelRange(["Year 1", "Foundation"])).toBe("Foundation–Year 1");
    expect(yearLevelRange(["Year 4"])).toBe("Year 4");
    expect(yearLevelRange([null, "Year 5"])).toBe("Year 5");
    expect(yearLevelRange([])).toBe("—");
    expect(yearLevelRange([null])).toBe("Year level pending");
  });
});
