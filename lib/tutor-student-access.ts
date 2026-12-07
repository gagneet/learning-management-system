// @featuretrace:tutor-students — Server check: is this one of the tutor's students (the same list as My Students)?
// Layer: service
// Data flow: tutorId + centreId + studentId → prisma.user.count(tutorStudentWhere ∧ id) (centre-scoped)
// Related: lib/tutor-students.ts (tutorStudentWhere)
//          app/dashboard/tutor/students/[studentId]/page.tsx
// Tests: tests/api/tutor-student-access.test.ts
import { prisma } from "@/lib/prisma";
import { tutorStudentWhere } from "@/lib/tutor-students";

/** True when the student is in one of the tutor's courses or booked into one of their sessions, in their centre. */
export async function isTutorsStudent(tutorId: string, centreId: string, studentId: string): Promise<boolean> {
  return (await prisma.user.count({ where: { AND: [tutorStudentWhere(tutorId, centreId), { id: studentId }] } })) > 0;
}
