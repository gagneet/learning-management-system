// @featuretrace:help-request — NOT-10: the one way a help request is raised or moves on, so the tutor's bell follows the request.
// @featuretrace:notifications — NOT-10: raising notifies the session tutor; leaving Waiting settles that notice for everyone told.
// Layer: service
// Data flow: POST /api/academic/help-requests, prisma/seed-demo-extras.ts → raiseHelpRequest → HelpRequest + recordWork + notify (tutor)
//            PATCH …/[id], endForStudent, endOpenEnrolments, closeHelpForEndedSessions → moveHelpRequests → HelpRequest + settleNotifications (centre-scoped)
// Related: lib/help-requests.ts (states and transitions, client-safe)
//          lib/notifications-db.ts (notify, settleNotifications)
//          lib/tutoring/session-end.ts, lib/tutoring/session-expiry.ts
// Table: HelpRequest, ActivityLog, Notification
// Tests: tests/api/notifications-settle.test.ts, tests/api/help-requests.test.ts
import type { HelpRequestPriority, HelpRequestStatus, Prisma } from "@prisma/client";
import type { prisma } from "@/lib/prisma";
import { recordWork } from "@/lib/tutoring/work-record";
import { notify, settleNotifications } from "@/lib/notifications-db";

type Db = Prisma.TransactionClient | typeof prisma;

export interface RaiseHelp {
  studentId: string;
  enrollmentId: string;
  centreId: string;
  priority: HelpRequestPriority;
  message?: string | null;
  exerciseId?: string;
  /** Seed only: when it was asked (default now). */
  createdAt?: Date;
}

const RAISED_INCLUDE = {
  student: { select: { id: true, name: true, email: true } },
  enrollment: { select: { id: true, session: { select: { id: true, title: true, startTime: true } } } },
} satisfies Prisma.HelpRequestInclude;

/**
 * A student asks for help: the request (PENDING), its work-record event and the session tutor's HELP_REQUEST notice.
 * Callers check the rules first (live session, not ended, none open); a second open request still fails on the partial
 * unique index (Prisma P2002). The notice never fails the request (notify logs and returns 0).
 */
export async function raiseHelpRequest(db: Db, input: RaiseHelp, session: { id: string; title: string; tutorId: string }) {
  const helpRequest = await db.helpRequest.create({
    data: { ...input, sessionId: session.id, status: "PENDING" },
    include: RAISED_INCLUDE,
  });
  await recordWork(db, { enrollmentId: input.enrollmentId, type: "HELP_REQUESTED", activityId: helpRequest.id, details: { priority: input.priority } });
  await notify("HELP_REQUEST", session.tutorId, {
    studentName: helpRequest.student.name,
    sessionTitle: session.title,
    helpRequestId: helpRequest.id,
  }, { helpRequestId: helpRequest.id, sessionId: session.id });
  return helpRequest;
}

/** What a move may change; `status` is a plain value so the settle rule can read it. */
export type HelpMove = Omit<Prisma.HelpRequestUncheckedUpdateManyInput, "status"> & { status?: HelpRequestStatus };

/**
 * Every change to existing help requests goes through here (staff steps and replies, a student's cancel, a session ended
 * for one student or for all, the expiry job). Once a request leaves Waiting its HELP_REQUEST notices are read for
 * everyone told, so the bell never asks for help nobody needs. Pass a transaction client to keep the two together.
 * Returns the ids changed.
 */
export async function moveHelpRequests(db: Db, where: Prisma.HelpRequestWhereInput, data: HelpMove): Promise<string[]> {
  const ids = (await db.helpRequest.updateManyAndReturn({ where, data, select: { id: true } })).map((h) => h.id);
  if (data.status && data.status !== "PENDING") await settleNotifications("HELP_REQUEST", "helpRequestId", ids, db);
  return ids;
}
