// @featuretrace:session-expiry — Closes LIVE sessions whose time is up (end + grace), so the day moves on: Home's Up next, the sidebar's
//                                "Live session", students' live links and help requests all read status LIVE.
// Layer: service
// Data flow: proxy.ts (closeExpiredThrottled, before any page or API route; once a minute per process) + scripts/closeExpiredSessions.ts (cron)
//            → Session LIVE → COMPLETED → ensureCatchUpsForSessions (absences marked while LIVE) (centre-scoped)
// Related: lib/tutoring/my-day.ts (sessionEnd)
//          lib/help-requests-db.ts (NOT-10: moveHelpRequests)
//          proxy.ts
//          scripts/closeExpiredSessions.ts
// Tests: tests/api/session-expiry.test.ts
import type { SessionStatus } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { sessionEnd } from "@/lib/tutoring/my-day";
import { OPEN_HELP_STATUSES } from "@/lib/help-requests";
import { endOpenEnrolments } from "@/lib/tutoring/session-end";
import { moveHelpRequests } from "@/lib/help-requests-db";
import { ensureCatchUpsForSessions } from "@/lib/catchups";

export { sessionEnd };

/** Minutes a session may run over its end before it is closed for the tutor. */
export const SESSION_GRACE_MIN = 15;

type Timed = { status: SessionStatus; startTime: Date; endTime: Date | null; duration: number | null };

/** A LIVE session whose end (endTime, or start + duration, or start + 60 min) plus the grace has passed. */
export function isExpired(s: Timed, now: Date): boolean {
  return s.status === "LIVE" && sessionEnd(s).getTime() + SESSION_GRACE_MIN * 60_000 <= now.getTime();
}

/**
 * Marks expired LIVE sessions COMPLETED (in one centre, or every centre when none is given) and returns their ids.
 * The update re-checks LIVE, so a tutor's own End or Cancel in between wins. Not audited: no person made the change,
 * like the other scheduled jobs (scripts/updateOverdueCatchups.ts).
 */
export async function closeExpiredSessions(now: Date = new Date(), centreId?: string): Promise<string[]> {
  const live = await prisma.session.findMany({
    where: { status: "LIVE", ...(centreId && { centreId }), startTime: { lt: now } },
    select: { id: true, status: true, startTime: true, endTime: true, duration: true },
  });
  const ids = live.filter((s) => isExpired(s, now)).map((s) => s.id);
  if (ids.length) {
    // WF-3a: the students still open end with the session, in the same transaction.
    await prisma.$transaction(async (tx) => {
      await tx.session.updateMany({ where: { id: { in: ids }, status: "LIVE" }, data: { status: "COMPLETED" } });
      await endOpenEnrolments(tx, ids, now, null);
    });
    // WF-6: absences marked while these ran get their catch-ups now (not audited, like the other scheduled jobs).
    await ensureCatchUpsForSessions(ids);
  }
  return ids;
}

/**
 * WF-5: a help request is a call for the tutor during a session. Once that session is Completed or Cancelled, or its
 * time (plus the grace) has passed without it ever running, nobody can answer it, so it is closed (CANCELLED,
 * resolvedAt = now) instead of sitting in the tutor's and supervisor's counts as "waiting 9 h". Returns how many were closed.
 * The update re-checks that each is still open, so a tutor's own Helped in between wins. Not audited (scheduled job).
 */
export async function closeHelpForEndedSessions(now: Date = new Date(), centreId?: string): Promise<number> {
  const open = await prisma.helpRequest.findMany({
    where: { status: { in: [...OPEN_HELP_STATUSES] }, ...(centreId && { centreId }), session: { status: { not: "LIVE" }, startTime: { lt: now } } },
    select: { id: true, session: { select: { status: true, startTime: true, endTime: true, duration: true } } },
  });
  const over = (s: Timed): boolean =>
    s.status === "COMPLETED" || s.status === "CANCELLED" || sessionEnd(s).getTime() + SESSION_GRACE_MIN * 60_000 <= now.getTime();
  const ids = open.filter((h) => over(h.session)).map((h) => h.id);
  if (ids.length === 0) return 0;
  // NOT-10: moveHelpRequests settles the tutor's HELP_REQUEST notices in the same transaction.
  const closed = await prisma.$transaction((tx) =>
    moveHelpRequests(tx, { id: { in: ids }, status: { in: [...OPEN_HELP_STATUSES] } }, { status: "CANCELLED", resolvedAt: now }),
  );
  return closed.length;
}

let lastRun = 0;
/** For proxy.ts: close expired sessions, then the help requests left on ended ones (every centre), at most once a minute per server process. Never throws. */
export async function closeExpiredThrottled(now: Date = new Date()): Promise<void> {
  if (now.getTime() - lastRun < 60_000) return;
  lastRun = now.getTime();
  try {
    await closeExpiredSessions(now);
    await closeHelpForEndedSessions(now);
  } catch (e) {
    console.error("closeExpiredSessions failed:", e);
  }
}
