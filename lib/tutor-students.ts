// @featuretrace:tutor-students — My Students rows: school year (recorded, else from date of birth), average level gap across subjects, flags as words.
// Layer: domain
// Data flow: tutorStudentWhere (course enrolments + sessions, centre-scoped) → User (dob) + StudentAgeAssessment (current levels) + help / homework / catch-ups / attendance counts → table row
// Related: app/dashboard/tutor/students/page.tsx
//          lib/supervisor-analytics.ts (the same level-gap maths as the centre analytics)
//          components/tutoring/LevelGapBar.tsx
// Tests: tests/api/tutor-students.test.ts

import { subjectLabel } from "@/lib/subjects";
import { levelProgress } from "@/lib/academic/promotion-readiness";
import type { Prisma } from "@prisma/client";
import { OPEN_HELP_STATUSES } from "@/lib/help-requests";
import { expectedSchoolYear } from "@/lib/academic/school-terms";

/**
 * The tutor's students: enrolled in one of the tutor's courses, or booked into a session the tutor runs
 * (tutoring students often have no course enrolment). Home (My Day) and My Students both use this, so they agree.
 */
export function tutorStudentWhere(tutorId: string, centreId: string): Prisma.UserWhereInput {
  return {
    role: "STUDENT",
    centerId: centreId,
    OR: [
      { enrollments: { some: { course: { teacherId: tutorId } } } },
      { studentSessionEnrollments: { some: { session: { tutorId, status: { not: "CANCELLED" } } } } },
    ],
  };
}

/** The inverse of tutorStudentWhere: the student's own tutors (they teach a course the student is in, or run a session they are booked into). */
export function studentTutorWhere(studentId: string, centreId: string): Prisma.UserWhereInput {
  return {
    role: "TEACHER",
    centerId: centreId,
    OR: [
      { taughtCourses: { some: { enrollments: { some: { userId: studentId } } } } },
      { tutorSessions: { some: { status: { not: "CANCELLED" }, studentEnrollments: { some: { studentId } } } } },
    ],
  };
}

// The same maths as lib/supervisor-analytics.ts (chronoAge, levelGap), kept here because that module
// imports the database helpers and this one is also used by client components.
const YEAR_MS = 365.25 * 86_400_000;
/** Age in years as a decimal. */
export const chronoAge = (dob: Date, now: Date): number => (now.getTime() - dob.getTime()) / YEAR_MS;
const levelGap = (age: number, ageYear: number, ageMonth: number) => Math.round((ageYear + ageMonth / 12 - age) * 10) / 10;

/** "Foundation", "Year 5": the recorded school year, else from date of birth with the cut-off (R2-4: same all year). */
export function schoolYearLabel(dob: Date | null, foundationYear: number | null | undefined, calendarYear: number): string | null {
  const y = expectedSchoolYear(dob, foundationYear, calendarYear);
  return y === null ? null : y === 0 ? "Foundation" : `Year ${y}`;
}

/** Mean of (level − age) in years across the student's subjects; null without a birthday or a placement. */
export function averageGap(dob: Date | null, levels: { ageYear: number; ageMonth: number }[], now: Date): number | null {
  if (!dob || levels.length === 0) return null;
  const age = chronoAge(dob, now);
  return Math.round((levels.reduce((a, l) => a + levelGap(age, l.ageYear, l.ageMonth), 0) / levels.length) * 10) / 10;
}

export type FlagTone = "help" | "warn" | "info" | "good";
export interface StudentFlag {
  key: string;
  label: string;
  tone: FlagTone;
}

/** What needs the tutor's eye, most urgent first. Always words, so colour is never the only signal. */
export function studentFlags(s: { openHelp: number; overdueHomework: number; openCatchUps: number; readyToPromote: boolean; absentLast: boolean }): StudentFlag[] {
  const out: StudentFlag[] = [];
  if (s.openHelp > 0) out.push({ key: "help", label: "Asking for help", tone: "help" });
  if (s.overdueHomework > 0) out.push({ key: "homework", label: `${s.overdueHomework} homework overdue`, tone: "warn" });
  if (s.absentLast) out.push({ key: "absent", label: "Absent last session", tone: "warn" });
  if (s.openCatchUps > 0) out.push({ key: "catchup", label: `${s.openCatchUps} catch-up${s.openCatchUps === 1 ? "" : "s"} open`, tone: "info" });
  if (s.readyToPromote) out.push({ key: "promote", label: "Ready to promote", tone: "good" });
  return out;
}

/** Red or amber flags: what Home counts as "Need attention" (promotion and catch-ups are news, not worries). */
export const needsAttention = (flags: StudentFlag[]): boolean => flags.some((f) => f.tone === "help" || f.tone === "warn");

/** How far back "Absent last session" looks: older registers don't count (AUD-performance-4, P-M6). */
export const ABSENCE_WINDOW_DAYS = 56;

/** The counts behind studentFlags, as a User select, so My Students and Home read the same thing. */
export const flagCountsSelect = (tutorId: string, now: Date) =>
  ({
    // Absence is about this tutor's own sessions, not another tutor's. Prisma applies `take` per student in memory,
    // so the window keeps the rows read to the last 8 weeks instead of the whole history.
    attendanceRecords: {
      where: { session: { tutorId, startTime: { gte: new Date(now.getTime() - ABSENCE_WINDOW_DAYS * 86_400_000) } } },
      orderBy: { session: { startTime: "desc" } },
      take: 1,
      select: { status: true },
    },
    _count: {
      select: {
        studentHelpRequests: { where: { status: { in: [...OPEN_HELP_STATUSES] } } },
        studentHomework: { where: { dueDate: { lt: now }, status: { in: ["NOT_STARTED", "IN_PROGRESS"] } } },
        catchUpPackages: { where: { status: { in: ["PENDING", "IN_PROGRESS", "OVERDUE"] } } },
      },
    },
  }) satisfies Prisma.UserSelect;

interface FlagCounts {
  attendanceRecords: { status: string }[];
  _count: { studentHelpRequests: number; studentHomework: number; catchUpPackages: number };
}

/** studentFlags from a row read with flagCountsSelect. */
export const flagsFor = (s: FlagCounts, readyToPromote: boolean): StudentFlag[] =>
  studentFlags({
    openHelp: s._count.studentHelpRequests,
    overdueHomework: s._count.studentHomework,
    openCatchUps: s._count.catchUpPackages,
    readyToPromote,
    absentLast: s.attendanceRecords[0]?.status === "ABSENT",
  });

/** MATHEMATICS → Maths, ENGLISH → English (lib/subjects.ts). */
export const subjectShort = subjectLabel;

export interface LevelCard {
  subject: string;
  /** "9.3". */
  level: string;
  /** "Year 4" (the curriculum year of that level), when known. */
  levelYear: string | null;
  done: number;
  total: number;
  gap: number | null;
  ready: boolean;
  status: string;
}

/** One card per placed subject, in subject order, with lessons done and level minus age. */
export function levelCards(
  placements: { subject: string; lessonsCompleted: number; lessonsRequired: number; readyForPromotion: boolean; status: string; currentAge: { displayLabel: string; australianYear: string | null; ageYear: number; ageMonth: number } }[],
  dob: Date | null,
  now: Date,
): LevelCard[] {
  return [...placements]
    .sort((a, b) => a.subject.localeCompare(b.subject))
    .map((p) => {
      // R2-1: out of the lessons the level has; ready on the same rule as the student and parent see.
      const lp = levelProgress(p.lessonsCompleted, p.lessonsRequired, p.readyForPromotion || p.status === "PROMOTION_PENDING");
      return {
        subject: subjectShort(p.subject),
        level: p.currentAge.displayLabel,
        levelYear: p.currentAge.australianYear,
        done: lp.mastered,
        total: lp.required,
        gap: averageGap(dob, [p.currentAge], now),
        ready: lp.ready,
        status: p.status,
      };
    });
}

/** The assessment page's words for level vs age (same cut-offs as before the redesign). */
export function levelBand(gap: number | null): string | null {
  if (gap === null) return null;
  if (gap >= 0.5) return "Above level";
  if (gap >= -0.5) return "On level";
  if (gap >= -1) return "Slightly below";
  if (gap >= -2) return "Below level";
  return "Well below";
}
