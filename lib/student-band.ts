// @featuretrace:young-band — D4 base band for student UI: "young" (5–8) gets bigger targets and one-tap help.
// Layer: domain
// Data flow: User.dateOfBirth (server only) → studentBand → data-band on the student layout
// Related: app/dashboard/student/layout.tsx, app/globals.css
// ponytail: date of birth only — D4 prefers Year level, then DOB by the state's school-entry rule; add when Year level exists.
export type StudentBand = "young" | "standard";

/** Young = under 9 on `now`. Missing, invalid or future DOB → standard (never guess a child is younger). */
export function studentBand(dob: Date | null | undefined, now: Date = new Date()): StudentBand {
  if (!dob || Number.isNaN(dob.getTime()) || dob > now) return "standard";
  const ninth = new Date(Date.UTC(dob.getUTCFullYear() + 9, dob.getUTCMonth(), dob.getUTCDate()));
  return now < ninth ? "young" : "standard";
}

// @featuretrace:app-shell — Age tier picks the student shell: icon rail (5–8), top tabs (9–13), dark sidebar (14+).
// Layer: domain
export type StudentTier = "tier1" | "tier2" | "tier3";

/** Whole years on `now` (UTC). */
function ageOn(dob: Date, now: Date): number {
  let years = now.getUTCFullYear() - dob.getUTCFullYear();
  const m = now.getUTCMonth() - dob.getUTCMonth();
  if (m < 0 || (m === 0 && now.getUTCDate() < dob.getUTCDate())) years -= 1;
  return years;
}

/** 5–8 → tier1, 9–13 → tier2, 14+ → tier3. Missing, invalid or future DOB → tier3 (never guess a child is younger). */
export function studentTier(dob: Date | null | undefined, now: Date = new Date()): StudentTier {
  if (!dob || Number.isNaN(dob.getTime()) || dob > now) return "tier3";
  if (studentBand(dob, now) === "young") return "tier1";
  return ageOn(dob, now) < 14 ? "tier2" : "tier3";
}
