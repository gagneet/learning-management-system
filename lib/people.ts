// @featuretrace:people — R2-5a: the rules for adding and editing a family member (pure): fields, school year, who can sign in.
// Layer: domain
// Data flow: request body → personFields → { data } | { error } → POST /api/v1/families, …/students, PATCH /api/v1/people/[id] (centre-scoped)
// Related: lib/people-db.ts, app/api/v1/families/route.ts, app/api/v1/families/[id]/students/route.ts, app/api/v1/people/[id]/route.ts
// Tests: tests/api/people.test.ts
import type { Role } from "@prisma/client";

/** R2-5a manages families only; staff are R2-5b. */
export const FAMILY_ROLES = ["PARENT", "STUDENT"] as const satisfies readonly Role[];
export type FamilyRole = (typeof FAMILY_ROLES)[number];
/** Who adds, edits and deactivates families (own centre; SUPER_ADMIN in their session's centre). */
export const FAMILY_MANAGERS: readonly Role[] = ["SUPER_ADMIN", "CENTER_ADMIN", "CENTER_SUPERVISOR"];
/** Foundation (0) to Year 12. */
export const SCHOOL_YEAR_MAX = 12;

export interface PersonData {
  name?: string;
  email?: string;
  phone?: string | null;
  dateOfBirth?: Date;
  foundationYear?: number | null;
}

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE = /^\+?[0-9 ()-]{6,20}$/;
const DATE = /^\d{4}-\d{2}-\d{2}$/;

/**
 * Validates the fields staff may set on a parent or student. `todayKey` is the centre's "YYYY-MM-DD".
 * On create, name and email (and a student's date of birth) are required; on edit only the fields sent change.
 * The school year is stored as the calendar year the child was in Foundation (see schoolYearOf).
 */
export function personFields(body: Record<string, unknown>, role: FamilyRole | "STAFF", todayKey: string, create: boolean): { data: PersonData } | { error: string } {
  const data: PersonData = {};
  if (create || "name" in body) {
    const name = typeof body.name === "string" ? body.name.trim().replace(/\s+/g, " ") : "";
    if (!name) return { error: "Write their name." };
    if (name.length > 120) return { error: "That name is too long." };
    data.name = name;
  }
  if (create || "email" in body) {
    const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
    if (!EMAIL.test(email) || email.length > 200) return { error: "That email address isn't valid." };
    data.email = email;
  }
  if ("phone" in body) {
    const phone = typeof body.phone === "string" ? body.phone.trim() : "";
    if (phone && !PHONE.test(phone)) return { error: "That phone number isn't valid." };
    data.phone = phone || null;
  }
  if (role === "STUDENT") {
    if (create || "dateOfBirth" in body) {
      const raw = typeof body.dateOfBirth === "string" ? body.dateOfBirth : "";
      if (!raw) return { error: "Add their date of birth." };
      const d = new Date(`${raw}T00:00:00Z`);
      if (!DATE.test(raw) || Number.isNaN(d.getTime()) || d.toISOString().slice(0, 10) !== raw) return { error: "That date isn't valid." };
      if (raw > todayKey) return { error: "The date of birth can't be in the future." };
      // A plausible learner: born within the last 100 years (a typo like 0201 or 1018 is caught here).
      if (Number(raw.slice(0, 4)) < Number(todayKey.slice(0, 4)) - 100) return { error: "Check the year of birth." };
      data.dateOfBirth = d;
    }
    if ("schoolYear" in body) {
      const y = body.schoolYear;
      if (y === null || y === "") data.foundationYear = null;
      else if (typeof y !== "number" || !Number.isInteger(y) || y < 0 || y > SCHOOL_YEAR_MAX) return { error: "Pick a school year from Foundation to Year 12." };
      else data.foundationYear = Number(todayKey.slice(0, 4)) - y;
    }
  }
  return { data };
}

/** This calendar year's school year (0 = Foundation) from the stored Foundation year; null when not recorded. */
export function schoolYearOf(foundationYear: number | null, calendarYear: number): number | null {
  return foundationYear === null ? null : calendarYear - foundationYear;
}

/** "Foundation", "Year 3". */
export const schoolYearWord = (y: number): string => (y <= 0 ? "Foundation" : `Year ${y}`);

/** A deactivated account cannot sign in (checked at sign-in and on every token refresh in lib/auth.ts). */
export function signInBlocked(user: { deactivatedAt: Date | null }): boolean {
  return user.deactivatedAt !== null;
}

/** OPS-11: the password was set from a link after this session signed in (`signedInAt`, ms; missing on older tokens), so it ends. */
export function passwordChangedSince(user: { passwordChangedAt: Date | null }, signedInAt: unknown): boolean {
  return user.passwordChangedAt !== null && user.passwordChangedAt.getTime() > (typeof signedInAt === "number" ? signedInAt : 0);
}
