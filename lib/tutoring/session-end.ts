// @featuretrace:session-end — WF-3a: a tutor ends the session for one student, or for all; the enrolment keeps when and by whom.
// Layer: service
// Data flow: end route / session PUT (COMPLETED) / expiry job → StudentSessionEnrollment.endedAt, endedById; student routes ask studentCanWork (centre-scoped)
// Related: app/api/academic/sessions/[sessionId]/students/[studentId]/end/route.ts
//          app/api/academic/sessions/[sessionId]/route.ts
//          lib/tutoring/session-expiry.ts
//          components/tutoring/TutorConsole.tsx
// Tests: tests/api/session-end.test.ts
import type { Prisma, SessionStatus } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { OPEN_HELP_STATUSES } from "@/lib/help-requests";

/** What a student is told when their part of the session is over (plan items, help, photos). */
export const ENDED_FOR_STUDENT = "Your tutor has finished this session for you.";

/** The one rule for "can this student still work in this session": it is live and their part has not been ended. */
export function studentCanWork(session: { status: SessionStatus }, endedAt: Date | null | undefined): boolean {
  return session.status === "LIVE" && !endedAt;
}

/**
 * Ends one student's part of a live session: `endedAt`/`endedById` set once (conditional on still open, so of two ends at
 * the same moment one wins), and their open help request closed, since nobody will answer it now. Returns the time, or
 * null when the enrolment had already ended.
 */
export async function endForStudent(
  e: { id: string; sessionId: string; studentId: string },
  byId: string,
  now: Date = new Date(),
): Promise<Date | null> {
  // One transaction: an ended student never keeps a help request nobody will answer.
  return prisma.$transaction(async (tx) => {
    const { count } = await tx.studentSessionEnrollment.updateMany({ where: { id: e.id, endedAt: null }, data: { endedAt: now, endedById: byId } });
    if (count !== 1) return null;
    await tx.helpRequest.updateMany({
      where: { sessionId: e.sessionId, studentId: e.studentId, status: { in: [...OPEN_HELP_STATUSES] } },
      data: { status: "CANCELLED", resolvedAt: now },
    });
    return now;
  });
}

/**
 * "End session for all" and the expiry job: every enrolment of these sessions still open ends now, and their open help
 * requests close. One ended earlier keeps its own time and who ended it. `byId` null = the scheduled job. Pass the
 * transaction that completes the sessions, so the session and its students end together.
 */
export async function endOpenEnrolments(db: Prisma.TransactionClient, sessionIds: string[], now: Date, byId: string | null): Promise<void> {
  if (sessionIds.length === 0) return;
  await db.studentSessionEnrollment.updateMany({
    where: { sessionId: { in: sessionIds }, endedAt: null },
    data: { endedAt: now, endedById: byId },
  });
  await db.helpRequest.updateMany({
    where: { sessionId: { in: sessionIds }, status: { in: [...OPEN_HELP_STATUSES] } },
    data: { status: "CANCELLED", resolvedAt: now },
  });
}
