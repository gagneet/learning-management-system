// @featuretrace:tutor-students — Server check: is this one of the tutor's students (the same list as My Students)?
// @featuretrace:tutor-student-scope — AUD-logic-3: which students a staff member may read. Tutors read the whole centre
// unless the centre turns on "Tutors see only their own students"; leaders, the assessor and super admin are never narrowed.
// Layer: service
// Data flow: tutorId + centreId + studentId → prisma.user.count(tutorStudentWhere ∧ id);
//            Center.settings.tutorsSeeOwnStudentsOnly → studentReadWhere / canReadStudent (centre-scoped)
// Related: lib/tutor-students.ts (tutorStudentWhere)
//          app/api/academic/centre-settings/tutor-student-scope/route.ts, components/TutorStudentScopeForm.tsx
//          app/dashboard/tutor/students/[studentId]/page.tsx
// Tests: tests/api/tutor-student-access.test.ts, tests/api/tutor-student-scope.test.ts, tests/api/student-read-owner.test.ts
import type { Prisma } from "@prisma/client";
import type { Session } from "next-auth";
import { prisma } from "@/lib/prisma";
import { tutorStudentWhere } from "@/lib/tutor-students";

/** True when the student is in one of the tutor's courses or booked into one of their sessions, in their centre. */
export async function isTutorsStudent(tutorId: string, centreId: string, studentId: string): Promise<boolean> {
  return (await prisma.user.count({ where: { AND: [tutorStudentWhere(tutorId, centreId), { id: studentId }] } })) > 0;
}

const asRecord = (v: unknown): Record<string, unknown> | null =>
  v !== null && typeof v === "object" && !Array.isArray(v) ? (v as Record<string, unknown>) : null;

/** Off unless the centre set it to exactly true (owner, 2026-12-11: tutors see every student by default). */
export function readTutorsOwnOnly(centreSettings: unknown): boolean {
  return asRecord(centreSettings)?.tutorsSeeOwnStudentsOnly === true;
}

export function parseTutorsOwnOnlyInput(input: unknown): { ok: true; value: boolean } | { ok: false; error: string } {
  const v = asRecord(input)?.tutorsSeeOwnStudentsOnly;
  return typeof v === "boolean" ? { ok: true, value: v } : { ok: false, error: "tutorsSeeOwnStudentsOnly must be true or false" };
}

/** The centre switch for one centre (no centre: off). */
export async function tutorsOwnOnlyFor(centreId: string | null | undefined): Promise<boolean> {
  if (!centreId) return false;
  const centre = await prisma.center.findUnique({ where: { id: centreId }, select: { settings: true } });
  return readTutorsOwnOnly(centre?.settings ?? null);
}

type Reader = Pick<Session["user"], "id" | "role" | "centerId">;
const NOBODY: Prisma.UserWhereInput = { id: { in: [] } };

/**
 * The students a user may read, as a User filter: super admin every student; a tutor their own students while the
 * centre has the switch on; every other staff role the whole centre; a student themselves; a parent their children
 * (families in their own centre). The one owner of "may this user read this student" (AUD-simplify-7): routes call
 * this or canReadStudent, never a hand-written role/centre/parent check.
 */
export async function studentReadWhere(user: Reader): Promise<Prisma.UserWhereInput> {
  if (user.role === "SUPER_ADMIN") return { role: "STUDENT" };
  if (!user.centerId) return NOBODY;
  // AUD-simplify-7: families are held to their centre too, as every hand-written copy did.
  if (user.role === "STUDENT") return { role: "STUDENT", id: user.id, centerId: user.centerId };
  if (user.role === "PARENT") return { role: "STUDENT", parentId: user.id, centerId: user.centerId };
  if (user.role === "TEACHER" && (await tutorsOwnOnlyFor(user.centerId))) return tutorStudentWhere(user.id, user.centerId);
  return { role: "STUDENT", centerId: user.centerId };
}

/** studentReadWhere for one student. False = answer 404 (as for another centre), so ids can't be probed. */
export async function canReadStudent(user: Reader, studentId: string): Promise<boolean> {
  return (await prisma.user.count({ where: { AND: [await studentReadWhere(user), { id: studentId }] } })) > 0;
}

/**
 * canReadStudent for a record that keeps its own centre (a help request, a placement): staff of that centre keep reading
 * it after the student moves centre (UX-3), unless they are a tutor and the centre keeps tutors to their own students;
 * students and parents only through canReadStudent. False = 404.
 */
export async function canReadStudentRecord(user: Reader, record: { centreId: string; studentId: string }): Promise<boolean> {
  if (user.role === "SUPER_ADMIN") return true;
  if (!user.centerId || record.centreId !== user.centerId) return false;
  if (user.role === "STUDENT" || user.role === "PARENT") return canReadStudent(user, record.studentId);
  // studentReadWhere's tutor branch, without reading the switch twice.
  if (user.role === "TEACHER" && (await tutorsOwnOnlyFor(user.centerId))) return isTutorsStudent(user.id, user.centerId, record.studentId);
  return true;
}
