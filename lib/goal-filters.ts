// @featuretrace:student-goals — Parse the goals list's ?isAchieved filter: only "true" / "false" filter; anything else lists all.
// Layer: shared
// Related: app/api/v1/student-goals/route.ts
// Tests: tests/api/goal-filters.test.ts
export function achievedFilter(param: string | null): boolean | undefined {
  return param === "true" ? true : param === "false" ? false : undefined;
}
