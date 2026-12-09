// @featuretrace:people — R2-5b: what a staff member still holds (upcoming sessions, claimed marking), handing it over, and the
// last-centre-admin guard, so deactivating or demoting someone never strands a session, a mark or a centre.
// Layer: service
// Data flow: user id + centre → prisma.session / workMark / user (centre-scoped) → PATCH /api/v1/people/[id], POST …/handover
// Related: lib/staff.ts, lib/tutoring/booking-conflicts.ts (findConflicts)
// Tests: tests/api/staff.test.ts
import type { Prisma } from "@prisma/client";
import { findConflicts } from "@/lib/tutoring/booking-conflicts";

type Db = Pick<Prisma.TransactionClient, "session" | "workMark" | "user">;

/** Sessions still to run (scheduled, or live now) as tutor. */
const upcomingWhere = (userId: string, centreId: string, now: Date): Prisma.SessionWhereInput => ({
  tutorId: userId,
  centreId,
  OR: [{ status: "SCHEDULED", startTime: { gt: now } }, { status: "LIVE" }],
});
/** Marking opened (claimed) but not released. */
const heldMarksWhere = (userId: string, centreId: string): Prisma.WorkMarkWhereInput => ({ markerId: userId, centreId, status: "DRAFT" });

export async function heldWork(db: Db, userId: string, centreId: string, now: Date): Promise<{ sessions: number; marking: number }> {
  const [sessions, marking] = await Promise.all([db.session.count({ where: upcomingWhere(userId, centreId, now) }), db.workMark.count({ where: heldMarksWhere(userId, centreId) })]);
  return { sessions, marking };
}

/** True when `userId` is the only active centre admin of the centre (so they can't be deactivated or moved down). */
export async function isLastCentreAdmin(db: Db, centreId: string): Promise<boolean> {
  const active = await db.user.count({ where: { centerId: centreId, role: "CENTER_ADMIN", deactivatedAt: null } });
  return active <= 1;
}

export interface HandoverResult {
  moved: { sessions: number; marking: number };
  /** Sessions left with the original tutor because the colleague is busy then. */
  skipped: { id: string; title: string; startTime: string }[];
}

/** Moves upcoming sessions to `sessionsTo` (skipping any that clash with the colleague's own) and claimed marking to `markingTo`. */
export async function handOver(
  db: Db,
  { fromId, centreId, sessionsTo, markingTo, now }: { fromId: string; centreId: string; sessionsTo?: string; markingTo?: string; now: Date },
): Promise<HandoverResult> {
  const out: HandoverResult = { moved: { sessions: 0, marking: 0 }, skipped: [] };
  if (sessionsTo) {
    const sessions = await db.session.findMany({
      where: upcomingWhere(fromId, centreId, now),
      select: { id: true, title: true, startTime: true, endTime: true, duration: true },
      orderBy: { startTime: "asc" },
    });
    for (const s of sessions) {
      const end = s.endTime ?? new Date(s.startTime.getTime() + (s.duration ?? 60) * 60_000);
      // Only the tutor changes: the room and students already hold this slot.
      const c = await findConflicts(db, centreId, { start: s.startTime, end, tutorId: sessionsTo, excludeSessionId: s.id });
      if (c.tutor.length) {
        out.skipped.push({ id: s.id, title: s.title, startTime: s.startTime.toISOString() });
        continue;
      }
      await db.session.update({ where: { id: s.id }, data: { tutorId: sessionsTo } });
      out.moved.sessions += 1;
    }
  }
  if (markingTo) {
    out.moved.marking = (await db.workMark.updateMany({ where: heldMarksWhere(fromId, centreId), data: { markerId: markingTo } })).count;
  }
  return out;
}
