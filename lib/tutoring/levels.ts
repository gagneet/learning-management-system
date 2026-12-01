// @featuretrace:tutoring-levels — Owner of level labels: Year level for families, assessment age + Year level for staff.
// Layer: domain
// Data flow: AssessmentAge {displayLabel, australianYear} + session role → levelLabel (global)
// Related: app/dashboard/parent/assessment/ParentAssessmentClient.tsx
//          app/dashboard/parent/assessment/page.tsx
// Table: AssessmentAge
// Tests: tests/api/tutoring-levels.test.ts

/** FAMILY = parents and students (Year levels only); STAFF = tutors and management (assessment age too). */
export type LevelAudience = "FAMILY" | "STAFF";

export interface LevelSource {
  displayLabel: string;
  australianYear: string | null;
}

export const YEAR_LEVEL_PENDING = "Year level pending";

export function audienceForRole(role: string): LevelAudience {
  return role === "PARENT" || role === "STUDENT" ? "FAMILY" : "STAFF";
}

/** The only place a level is turned into text. Families never see the assessment age. */
export function levelLabel(age: LevelSource, audience: LevelAudience): string {
  if (audience === "FAMILY") return age.australianYear ?? YEAR_LEVEL_PENDING;
  return age.australianYear ? `${age.displayLabel} · ${age.australianYear}` : age.displayLabel;
}

/** Ordinal of an Australian Year label: Foundation = 0, "Year 7" = 7; unknown → null. */
function yearOrdinal(label: string): number | null {
  if (label === "Foundation") return 0;
  const m = /^Year (\d{1,2})$/.exec(label);
  return m ? Number(m[1]) : null;
}

const yearName = (n: number): string => (n === 0 ? "Foundation" : `Year ${n}`);

/** Family summary across subjects, e.g. "Year 2–3". Never exposes an assessment age. */
export function yearLevelRange(labels: ReadonlyArray<string | null>): string {
  if (labels.length === 0) return "—";
  const ords = labels.map((l) => (l ? yearOrdinal(l) : null)).filter((n): n is number => n !== null);
  if (ords.length === 0) return YEAR_LEVEL_PENDING;
  const lo = Math.min(...ords);
  const hi = Math.max(...ords);
  if (lo === hi) return yearName(lo);
  return lo === 0 ? `Foundation–${yearName(hi)}` : `Year ${lo}–${hi}`;
}
