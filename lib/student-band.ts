// @featuretrace:young-band — D4 base band for student UI: "young" (5–8) gets bigger targets and one-tap help.
// Layer: shared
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
