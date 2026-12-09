// @featuretrace:parent-sessions — R2-10: one word per tuition subject on every screen ("Maths" for students, parents and staff).
// Layer: config
// Data flow: SUBJECT_LABEL → parent overview / levels, student home, tutor screens, planner (global)
// Related: lib/parent-overview.ts (subjectName), lib/student-home.ts, lib/tutoring/my-day.ts, lib/tutor-students.ts
// Tests: tests/api/parent-polish.test.ts
import type { TuitionSubject } from "@prisma/client";

export const SUBJECT_LABEL: Record<TuitionSubject, string> = {
  ENGLISH: "English",
  MATHEMATICS: "Maths",
  SCIENCE: "Science",
  STEM: "STEM",
  READING: "Reading",
  WRITING: "Writing",
};

/** The subject's word; an unknown value reads as "Value" instead of "VALUE". */
export const subjectLabel = (s: string): string =>
  (SUBJECT_LABEL as Record<string, string>)[s] ?? s.charAt(0) + s.slice(1).toLowerCase().replace(/_/g, " ");
