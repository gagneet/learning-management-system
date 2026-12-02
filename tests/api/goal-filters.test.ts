// @featuretrace:student-goals — The goals list's ?isAchieved filter only accepts "true" or "false" (review on #91).
// Layer: test
// Related: lib/goal-filters.ts, app/api/v1/student-goals/route.ts
import { achievedFilter } from "@/lib/goal-filters";

describe("achievedFilter", () => {
  it("positive: true / false filter", () => {
    expect(achievedFilter("true")).toBe(true);
    expect(achievedFilter("false")).toBe(false);
  });
  it("negative: absent or unrecognised values don't filter (instead of silently meaning false)", () => {
    for (const v of [null, "", "yes", "1", "TRUE"]) expect(achievedFilter(v)).toBeUndefined();
  });
});
