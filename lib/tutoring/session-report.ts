// @featuretrace:session-report — WF-3f: what a family is told about one session, in plain words, built from the wrap-up.
// Layer: domain
// Data flow: wrap-up (register, lessons, outcomes, stars, family note) → ReportBody (client-safe; no database)
// Related: lib/tutoring/session-report-db.ts
//          app/api/academic/sessions/[sessionId]/wrap-up/route.ts
//          components/tutoring/SessionReportView.tsx
// Tests: tests/api/session-report.test.ts
import type { AttendanceStatus, SessionOutcomeKind } from "@prisma/client";

export interface ReportLesson {
  title: string;
  done: number;
  total: number;
  score: number | null;
  /** The plain-words outcome ("Moves on to the next lesson next time."). */
  next: string;
}
export interface ReportBody {
  attended: boolean;
  /** "Attended", "Arrived late", "Absent"… */
  attendance: string;
  lessons: ReportLesson[];
  /** Tutor stars given in the session, as their labels. */
  stars: string[];
}

export const ATTENDANCE_WORD: Record<AttendanceStatus, string> = {
  PRESENT: "Attended",
  LATE: "Arrived late",
  ABSENT: "Absent",
  EXCUSED: "Absent (excused)",
  CANCELLED: "Session cancelled",
  PENDING: "Not marked",
};

export const NEXT_TIME: Record<SessionOutcomeKind, string> = {
  ADVANCE: "Moves on to the next lesson next time.",
  REPEAT: "Goes over this lesson again next time.",
  CONTINUE: "Finishes this work next time.",
  NOT_ASSESSED: "No change to the plan.",
};

const ATTENDED: AttendanceStatus[] = ["PRESENT", "LATE"];

/**
 * The family's view of one student's wrap-up. An absent student's report says only that (no lessons, no stars).
 * The Repeat reason stays with the staff; the tutor's family note says what the family should hear.
 */
export function buildReportBody(args: {
  attendance: AttendanceStatus | null;
  lessons: { ageLessonId: string | null; title: string; done: number; total: number; score: number | null }[];
  outcomes: { ageLessonId: string | null; outcome: SessionOutcomeKind }[];
  stars: string[];
}): ReportBody {
  const attended = args.attendance !== null && ATTENDED.includes(args.attendance);
  return {
    attended,
    attendance: ATTENDANCE_WORD[args.attendance ?? "PENDING"],
    lessons: attended
      ? args.lessons.map((l) => ({
          title: l.title,
          done: l.done,
          total: l.total,
          score: l.score,
          next: NEXT_TIME[args.outcomes.find((o) => o.ageLessonId === l.ageLessonId)?.outcome ?? "NOT_ASSESSED"],
        }))
      : [],
    stars: attended ? args.stars : [],
  };
}

/** Reads a stored body defensively (it is JSON): anything malformed reads as an empty report. */
export function readReportBody(value: unknown): ReportBody {
  const v = (value && typeof value === "object" ? value : {}) as Partial<ReportBody>;
  return {
    attended: v.attended === true,
    attendance: typeof v.attendance === "string" ? v.attendance : ATTENDANCE_WORD.PENDING,
    lessons: Array.isArray(v.lessons) ? v.lessons : [],
    stars: Array.isArray(v.stars) ? v.stars.filter((s): s is string => typeof s === "string") : [],
  };
}

/** Centre setting (Centre Settings → Ending sessions): hold reports for review before families see them. Default on. */
export function readReviewReports(centreSettings: unknown): boolean {
  const s = centreSettings && typeof centreSettings === "object" ? (centreSettings as Record<string, unknown>) : {};
  return s.reviewSessionReports !== false;
}

export function parseReviewReportsInput(input: unknown): { ok: true; value: boolean } | { ok: false; error: string } {
  const v = input && typeof input === "object" ? (input as Record<string, unknown>).reviewSessionReports : undefined;
  return typeof v === "boolean" ? { ok: true, value: v } : { ok: false, error: "reviewSessionReports must be true or false" };
}

export const REPORT_NOTE_MAX = 2000;
