// @featuretrace:p7-admin — Profile rules: students under 15 write no free text about themselves (bio); age comes from the date of birth.
// Layer: domain
// Data flow: User.dateOfBirth → ageInYears → studentMayWriteFreeText → profile form (fields shown) + PATCH /api/users/me (enforced)
// Related: app/dashboard/profile/ProfileForm.tsx, app/api/users/me/route.ts
// Tests: tests/api/p7-admin-pages.test.ts, tests/api/users-me-avatar.test.ts

export const FREE_TEXT_MIN_AGE = 15;

/** Whole years on `now` (null when the date of birth isn't known). */
export function ageInYears(dob: Date | null | undefined, now: Date = new Date()): number | null {
  if (!dob) return null;
  let age = now.getUTCFullYear() - dob.getUTCFullYear();
  const m = now.getUTCMonth() - dob.getUTCMonth();
  if (m < 0 || (m === 0 && now.getUTCDate() < dob.getUTCDate())) age -= 1;
  return age;
}

/** Staff and parents always may; a student only from 15 (an unknown age counts as under 15). */
export function studentMayWriteFreeText(role: string, dob: Date | null | undefined, now: Date = new Date()): boolean {
  if (role !== "STUDENT") return true;
  const age = ageInYears(dob, now);
  return age !== null && age >= FREE_TEXT_MIN_AGE;
}
