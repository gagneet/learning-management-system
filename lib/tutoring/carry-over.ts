// @featuretrace:carry-over — WF-3d: work not finished in a session (outcome Continue) starts the student's next booked plan.
// Layer: service
// Data flow: wrap-up save (carryAfterWrapUp) / session plans generated (generateSessionPlans) → SessionPlanItem copies with
//            carriedFromId, first in the next SCHEDULED session's plan (centre-scoped)
// Related: app/api/academic/sessions/[sessionId]/wrap-up/route.ts
//          lib/tutoring/session-plan.ts
//          components/tutoring/PlanEditor.tsx
// Table: SessionPlanItem
// Tests: tests/api/carry-over.test.ts
import type { PlanItemStatus, Prisma } from "@prisma/client";

const UNFINISHED: PlanItemStatus[] = ["TODO", "IN_PROGRESS"];

/**
 * Items waiting to be carried for one student: unfinished, in a Completed session, and not already carried into a session
 * that is still on (a carried copy in a Cancelled session leaves the item waiting). The outcome check (Continue for the
 * item's lesson) is done by `carryOverInto`, since Prisma cannot compare two columns.
 */
export function waitingWhere(centreId: string, studentId: string): Prisma.SessionPlanItemWhereInput {
  return {
    centreId,
    status: { in: UNFINISHED },
    enrollment: { studentId, session: { status: "COMPLETED" } },
    carriedTo: { none: { enrollment: { session: { status: { not: "CANCELLED" } } } } },
  };
}

/** Renumbers an enrolment's plan in its current order, times back to back from `base` (as moving an item does). */
async function repack(tx: Prisma.TransactionClient, enrollmentId: string, base: number): Promise<void> {
  const items = await tx.sessionPlanItem.findMany({ where: { enrollmentId }, select: { id: true, plannedMinutes: true }, orderBy: { order: "asc" } });
  let start = base;
  for (const [n, i] of items.entries()) {
    await tx.sessionPlanItem.update({ where: { id: i.id }, data: { order: n + 1, startMinute: start } });
    start += i.plannedMinutes;
  }
}

/** Copies the student's waiting Continue work to the start of this enrolment's plan. Returns how many items were carried. */
export async function carryOverInto(
  tx: Prisma.TransactionClient,
  args: { centreId: string; studentId: string; enrollmentId: string },
): Promise<number> {
  const waiting = await tx.sessionPlanItem.findMany({
    where: { ...waitingWhere(args.centreId, args.studentId), enrollmentId: { not: args.enrollmentId } },
    select: {
      id: true,
      kind: true,
      title: true,
      plannedMinutes: true,
      exerciseId: true,
      ageLessonId: true,
      enrollment: { select: { outcomes: { where: { outcome: "CONTINUE" }, select: { ageLessonId: true } } } },
    },
    orderBy: [{ enrollment: { session: { startTime: "asc" } } }, { order: "asc" }],
  });
  const carry = waiting.filter((i) => i.enrollment.outcomes.some((o) => o.ageLessonId === i.ageLessonId));
  if (carry.length === 0) return 0;

  const first = await tx.sessionPlanItem.findFirst({ where: { enrollmentId: args.enrollmentId }, select: { startMinute: true }, orderBy: { order: "asc" } });
  await tx.sessionPlanItem.createMany({
    // Negative orders sort before the plan; repack then numbers everything 1..n.
    data: carry.map((i, n) => ({
      enrollmentId: args.enrollmentId,
      centreId: args.centreId,
      order: n - carry.length,
      kind: i.kind,
      title: i.title,
      startMinute: 0,
      plannedMinutes: i.plannedMinutes,
      exerciseId: i.exerciseId,
      ageLessonId: i.ageLessonId,
      carriedFromId: i.id,
    })),
  });
  await repack(tx, args.enrollmentId, first?.startMinute ?? 0);
  return carry.length;
}

/**
 * After a wrap-up is saved: copies carried earlier from these enrolments that nobody has started (in a session not yet over,
 * Scheduled or Live) are taken back (the outcome
 * may have changed), then each student's Continue work goes to their next booked session, if there is one yet. With none,
 * the work waits and `generateSessionPlans` picks it up when the next session is planned.
 */
export async function carryAfterWrapUp(
  tx: Prisma.TransactionClient,
  args: { centreId: string; now: Date; students: { enrollmentId: string; studentId: string }[] },
): Promise<void> {
  const sources = args.students.map((s) => s.enrollmentId);
  const earlier = await tx.sessionPlanItem.findMany({
    where: { carriedFrom: { enrollmentId: { in: sources } }, status: "TODO", enrollment: { session: { status: { in: ["SCHEDULED", "LIVE"] } } } },
    select: { id: true, enrollmentId: true, startMinute: true },
  });
  if (earlier.length) {
    await tx.sessionPlanItem.deleteMany({ where: { id: { in: earlier.map((i) => i.id) } } });
    for (const target of new Set(earlier.map((i) => i.enrollmentId))) {
      await repack(tx, target, Math.min(...earlier.filter((i) => i.enrollmentId === target).map((i) => i.startMinute)));
    }
  }

  for (const s of args.students) {
    const next = await tx.studentSessionEnrollment.findFirst({
      where: { studentId: s.studentId, session: { centreId: args.centreId, status: "SCHEDULED", startTime: { gt: args.now } } },
      select: { id: true },
      orderBy: { session: { startTime: "asc" } },
    });
    if (next) await carryOverInto(tx, { centreId: args.centreId, studentId: s.studentId, enrollmentId: next.id });
  }
}
