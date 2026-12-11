// @featuretrace:session-end — WF-3a: a tutor ends the session for one student, or for all; the enrolment keeps when and by whom.
// @featuretrace:session-reopen — WF-3c: the one rule for reopening (window, wrap-up saved) and which students a session reopen brings back.
// @featuretrace:session-ended-edits — AUD-security-5: the rules for adding/removing a student and a tutor's time/title edits once a session has ended.
// Layer: service
// Data flow: end route / session PUT (COMPLETED) / expiry job → StudentSessionEnrollment.endedAt, endedById; student routes ask studentCanWork (centre-scoped)
// Related: app/api/academic/sessions/[sessionId]/students/[studentId]/end/route.ts
//          app/api/academic/sessions/[sessionId]/route.ts
//          lib/tutoring/session-expiry.ts
//          components/tutoring/TutorConsole.tsx
//          app/api/academic/sessions/[sessionId]/reopen/route.ts
//          lib/help-requests-db.ts (NOT-10: open help closed through moveHelpRequests, which settles the tutor's notice)
// Tests: tests/api/session-end.test.ts, tests/api/session-reopen.test.ts, tests/api/session-ended-edits.test.ts
import type { Prisma, SessionStatus } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { OPEN_HELP_STATUSES } from "@/lib/help-requests";
import { moveHelpRequests } from "@/lib/help-requests-db";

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
    await moveHelpRequests(tx, { sessionId: e.sessionId, studentId: e.studentId, status: { in: [...OPEN_HELP_STATUSES] } }, { status: "CANCELLED", resolvedAt: now });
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
  await moveHelpRequests(db, { sessionId: { in: sessionIds }, status: { in: [...OPEN_HELP_STATUSES] } }, { status: "CANCELLED", resolvedAt: now });
}

export type ReopenCheck = { ok: true; until: Date | null } | { ok: false; error: string };

/**
 * WF-3c: may an ended part be reopened now? `minutes` is the tutor's reopen window (`closeSettingsFor().reopenMinutes`);
 * null = a centre leader, no time limit. Never once the wrap-up is saved. `until` null = no limit.
 */
export function reopenCheck(endedAt: Date | null, wrapUpAt: Date | null, minutes: number | null, now: Date): ReopenCheck {
  if (!endedAt) return { ok: false, error: "The session has not ended" };
  if (wrapUpAt) return { ok: false, error: "The wrap-up is saved, so it can't be reopened" };
  if (minutes === null) return { ok: true, until: null };
  const until = new Date(endedAt.getTime() + minutes * 60_000);
  return until > now ? { ok: true, until } : { ok: false, error: `The ${minutes}-minute reopen window has passed. Ask a supervisor.` };
}

/**
 * WF-3c: reopening a session brings back the students ended at its end (the latest `endedAt`: "End session for all" or the
 * expiry job), not those ended earlier one by one, and not those already wrapped up.
 */
export function sessionReopenTargets(enrolments: { id: string; endedAt: Date | null; wrapUpAt: Date | null }[]): { latest: Date | null; ids: string[] } {
  const latest = enrolments.reduce<Date | null>((max, e) => (e.endedAt && (!max || e.endedAt > max) ? e.endedAt : max), null);
  const ids = enrolments.filter((e) => latest && e.endedAt?.getTime() === latest.getTime() && !e.wrapUpAt).map((e) => e.id);
  return { latest, ids };
}

/** AUD-security-5 (B-L9): a student joins only a session that has not ended. Why not, or null when they may. */
export function enrolmentAddBlock(status: SessionStatus): string | null {
  if (status === "COMPLETED") return "This session has ended, so students can't be added to it.";
  if (status === "CANCELLED") return "This session was cancelled, so students can't be added to it.";
  return null;
}

/** What removal looks at: the enrolment's end, wrap-up, report and the rows that would cascade with it. */
export type RemovableEnrolment = {
  endedAt: Date | null;
  wrapUpAt: Date | null;
  report: { id: string } | null;
  _count: Record<string, number>;
};

/**
 * AUD-security-5 (B-M2): removing a student deletes the enrolment and everything that cascades from it, so it only undoes a
 * booking made by mistake: the session is still Scheduled, this student's part never ended or was wrapped up, and no work
 * (outcomes, notes, papers, attempts, help, homework, presence, activity, report) is recorded. Why not, or null when it may.
 */
export function enrolmentRemoveBlock(status: SessionStatus, e: RemovableEnrolment): string | null {
  if (status === "CANCELLED") return "This session was cancelled, so its students stay on the record.";
  if (status === "COMPLETED" || e.endedAt || e.wrapUpAt) return "This session has ended for this student, so they stay on the record.";
  if (status !== "SCHEDULED") return "The session has started. End the session for this student instead.";
  if (e.report || Object.values(e._count).some((n) => n > 0)) {
    return "This student already has work recorded in this session, so they can't be removed.";
  }
  return null;
}

/**
 * AUD-security-5 (B-M4): once a session is Completed or Cancelled its tutor can't move it or rename it (that would move
 * their own wrap-up deadline and change the family's report). A centre leader can still correct it; the session PUT audits
 * the before and after. A value sent unchanged is not a change. Why not, or null when it may.
 */
export function endedSessionEditBlock(
  role: string,
  s: { status: SessionStatus; title: string; startTime: Date; endTime: Date | null },
  next: { title?: string; startTime?: Date; endTime?: Date },
): string | null {
  if (role !== "TEACHER" || (s.status !== "COMPLETED" && s.status !== "CANCELLED")) return null;
  const changed =
    (next.title !== undefined && next.title !== s.title) ||
    (next.startTime !== undefined && next.startTime.getTime() !== s.startTime.getTime()) ||
    (next.endTime !== undefined && next.endTime.getTime() !== s.endTime?.getTime());
  return changed ? "The session has ended, so its times and title can't be changed. Ask a supervisor." : null;
}
