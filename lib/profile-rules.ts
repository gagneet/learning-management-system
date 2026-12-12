// @featuretrace:p7-admin — Profile rules: students under 15 write no free text about themselves (bio); age comes from the date of birth.
// Also the one owner of ages (AUD-simplify-5): ageInYears, decimalAge, ageOneDecimal — every age in the app comes from here.
// Layer: domain
// Data flow (centre-scoped): User.dateOfBirth + centre zone (centreTimezone) → ageInYears → studentMayWriteFreeText → profile form (fields shown) + PATCH /api/users/me (enforced)
// Related: app/dashboard/profile/ProfileForm.tsx, app/api/users/me/route.ts
// Tests: tests/api/age.test.ts, tests/api/p7-admin-pages.test.ts, tests/api/users-me-avatar.test.ts

import { zonedParts } from "@/lib/academic/timezone";

export const FREE_TEXT_MIN_AGE = 15;

/**
 * AUD-simplify-5: the one age rule. A date of birth is a calendar date stored at UTC midnight, so its UTC parts are the
 * day; "today" is the calendar day of `now` in the centre's zone (centreTimezone()). A year is complete on the exact
 * birthday; a 29 Feb birthday is reached on 1 Mar in a common year. Missing, invalid or future date → null.
 */
function ageParts(dob: Date | null | undefined, now: Date, timeZone: string): { years: number; fraction: number } | null {
  if (!dob || Number.isNaN(dob.getTime())) return null;
  const t = zonedParts(now, timeZone);
  const today = Date.UTC(t.year, t.month, t.day);
  const birthday = (year: number) => Date.UTC(year, dob.getUTCMonth(), dob.getUTCDate()); // 29 Feb rolls to 1 Mar
  const born = dob.getUTCFullYear();
  if (today < birthday(born)) return null;
  const years = t.year - born - (today < birthday(t.year) ? 1 : 0);
  const last = birthday(born + years);
  return { years, fraction: (today - last) / (birthday(born + years + 1) - last) };
}

/** Whole years on `now` in the centre's zone (null when the date of birth isn't known, is invalid or is in the future). */
export function ageInYears(dob: Date | null | undefined, now: Date, timeZone: string): number | null {
  return ageParts(dob, now, timeZone)?.years ?? null;
}

/** Age in years with the part of the year since the last birthday (for level gaps); its whole part is ageInYears. */
export function decimalAge(dob: Date | null | undefined, now: Date, timeZone: string): number | null {
  const a = ageParts(dob, now, timeZone);
  return a ? a.years + a.fraction : null;
}

/** decimalAge to one decimal place for display, rounded down so it never shows a birthday early (9.9, not 10.0). */
export function ageOneDecimal(dob: Date | null | undefined, now: Date, timeZone: string): number | null {
  const a = decimalAge(dob, now, timeZone);
  return a === null ? null : Math.floor(a * 10) / 10;
}

/** Staff and parents always may; a student only from 15 (an unknown age counts as under 15). */
export function studentMayWriteFreeText(role: string, dob: Date | null | undefined, now: Date, timeZone: string): boolean {
  if (role !== "STUDENT") return true;
  const age = ageInYears(dob, now, timeZone);
  return age !== null && age >= FREE_TEXT_MIN_AGE;
}
