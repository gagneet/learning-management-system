// @featuretrace:young-band — D4 base band for student UI: "young" (5–8) gets bigger targets and one-tap help.
// Layer: domain
// Data flow (centre-scoped): User.dateOfBirth (server only) + centre zone → ageInYears (lib/profile-rules.ts) → studentBand → data-band on the student layout
// Related: app/dashboard/student/layout.tsx, app/globals.css
// ponytail: date of birth only — D4 prefers Year level, then DOB by the state's school-entry rule; add when Year level exists.
import { ageInYears } from "@/lib/profile-rules";

export type StudentBand = "young" | "standard";

/** Young = under 9 on `now` in the centre's zone. Missing, invalid or future DOB → standard (never guess a child is younger). */
export function studentBand(dob: Date | null | undefined, now: Date, timeZone: string): StudentBand {
  const age = ageInYears(dob, now, timeZone);
  return age !== null && age < 9 ? "young" : "standard";
}

// @featuretrace:app-shell — Age tier picks the student shell: icon rail (5–8), top tabs (9–13), dark sidebar (14+).
// Layer: domain
export type StudentTier = "tier1" | "tier2" | "tier3";

/** 5–8 → tier1, 9–13 → tier2, 14+ → tier3, in the centre's zone. Missing, invalid or future DOB → tier3 (never guess a child is younger). */
export function studentTier(dob: Date | null | undefined, now: Date, timeZone: string): StudentTier {
  const age = ageInYears(dob, now, timeZone);
  if (age === null) return "tier3";
  return age < 9 ? "tier1" : age < 14 ? "tier2" : "tier3";
}
