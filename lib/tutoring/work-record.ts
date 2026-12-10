// @featuretrace:tutoring-work-record — The one writer of the student work record (append-only ActivityLog).
// @featuretrace:lesson-plans — LP-3: LESSON_OPENED and LESSON_TRY_DONE note the student's online lesson on the plan item.
// Layer: service
// Data flow: exercise/help/note/paper/plan routes → recordWork → ActivityLog (centre-scoped)
// Related: app/api/v1/exercises/[id]/start/route.ts
//          app/api/v1/exercises/[id]/submit/route.ts
//          app/api/academic/help-requests/route.ts
//          app/api/v1/tutor-notes/route.ts
// Table: ActivityLog
// Tests: tests/api/tutoring-work-record.test.ts
import type { Prisma } from "@prisma/client";
import type { prisma } from "@/lib/prisma";

/** Everything a student does in a session, online or on paper, and what the tutor adds to it. */
export const WORK_EVENTS = [
  "EXERCISE_START",
  "EXERCISE_SUBMIT",
  "PAPER_UPLOAD",
  "PAPER_MARKED",
  "TUTOR_NOTE",
  "HELP_REQUESTED",
  "PLAN_ACTIVITY_STARTED",
  "PLAN_ACTIVITY_COMPLETED",
  "TUTOR_VISIT",
  // LP-3: the student opened a level lesson from a plan item, and finished its Try one question.
  "LESSON_OPENED",
  "LESSON_TRY_DONE",
] as const;
export type WorkEvent = (typeof WORK_EVENTS)[number];

export interface WorkInput {
  enrollmentId: string;
  type: WorkEvent;
  /** Id of the thing the event is about (exercise, help request, note, upload, plan item). */
  activityId?: string;
  details?: Prisma.InputJsonObject;
  /** Browser-generated UUID; a retried event with the same id is recorded once. */
  clientEventId?: string;
}

type Db = Prisma.TransactionClient | typeof prisma;

/**
 * Append one event to the work record. Student and centre are read from the enrolment, so a caller
 * can never file work under another student or centre. Rows are never updated (DB trigger).
 */
export async function recordWork(db: Db, input: WorkInput): Promise<{ recorded: boolean }> {
  if (!(WORK_EVENTS as readonly string[]).includes(input.type)) {
    throw new Error(`Unknown work event type: ${String(input.type)}`);
  }
  const enrolment = await db.studentSessionEnrollment.findUnique({
    where: { id: input.enrollmentId },
    select: { studentId: true, centreId: true },
  });
  if (!enrolment) throw new Error(`Work record: enrolment ${input.enrollmentId} not found`);

  const { count } = await db.activityLog.createMany({
    data: [
      {
        enrollmentId: input.enrollmentId,
        studentId: enrolment.studentId,
        centreId: enrolment.centreId,
        activityType: input.type,
        activityId: input.activityId ?? null,
        details: input.details,
        clientEventId: input.clientEventId ?? null,
      },
    ],
    skipDuplicates: true,
  });
  return { recorded: count === 1 };
}
