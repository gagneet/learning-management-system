// @featuretrace:booking-conflicts — WF-10: nobody is booked into two sessions at once. A tutor or room overlap blocks; a
//                                   student overlap warns and needs a tick (allowOverlap).
// Layer: domain
// Data flow: session create / move / add-a-student routes → findConflicts (one centre-scoped query) → conflictsWith (pure)
//            → conflictRefusal (409 body); the planner uses overlaps() on each student's sessions (centre-scoped)
// Related: lib/tutoring/my-day.ts (sessionEnd)
//          app/api/academic/sessions/manage/route.ts
//          app/api/academic/sessions/[sessionId]/route.ts
//          app/api/academic/sessions/[sessionId]/students/route.ts
//          app/api/academic/classes/[id]/schedule/route.ts (bookingsFor + conflictsWithAny, WF-10b)
//          app/api/academic/sessions/[sessionId]/mode/route.ts (room only, WF-10b)
//          components/tutoring/PlanSessionForm.tsx
//          prisma/seed-demo-term.ts, prisma/seed-one-off-sessions.ts (WF-10c)
// Tests: tests/api/booking-conflicts.test.ts, tests/api/booking-conflicts-schedule.test.ts
//
// Client-safe: no Prisma value import (the planner imports overlaps()).
import type { Prisma, SessionMode, SessionStatus } from "@prisma/client";
import { formatInZone } from "@/lib/academic/timezone";
import { sessionEnd } from "@/lib/tutoring/my-day";

/** A session as the check sees it. No end time → start + duration, else start + 60 min. */
export interface Booking {
  id: string;
  title: string;
  status: SessionStatus;
  startTime: Date;
  endTime: Date | null;
  duration?: number | null;
  tutorId: string;
  sessionMode: SessionMode;
  physicalLocation: string | null;
  /** Only the students being checked need to be here. */
  students: { id: string; name: string }[];
}

/** The time being booked, and who and where. */
export interface BookingSlot {
  start: Date;
  end: Date;
  tutorId?: string | null;
  /** Null for an online session. */
  room?: string | null;
  studentIds?: string[];
  /** The session being edited, so it does not clash with itself. */
  excludeSessionId?: string;
}

export interface Clash {
  sessionId: string;
  title: string;
  start: Date;
  end: Date;
}
export interface RoomClash extends Clash {
  room: string;
}
export interface StudentClash extends Clash {
  studentId: string;
  studentName: string;
}
export interface Conflicts {
  tutor: Clash[];
  room: RoomClash[];
  students: StudentClash[];
}

/** Half-open intervals: one session ending at 4:00 and the next starting at 4:00 do not overlap. */
export function overlaps(aStart: Date, aEnd: Date, bStart: Date, bEnd: Date): boolean {
  return aStart < bEnd && bStart < aEnd;
}

const roomKey = (room: string | null | undefined): string | null => room?.trim().toLowerCase() || null;
const roomOf = (b: Pick<Booking, "sessionMode" | "physicalLocation">): string | null =>
  b.sessionMode === "ONLINE" ? null : roomKey(b.physicalLocation);

/** Every booking that overlaps the slot, by tutor, room and student. Cancelled sessions never conflict. */
export function conflictsWith(slot: BookingSlot, bookings: Booking[]): Conflicts {
  const out: Conflicts = { tutor: [], room: [], students: [] };
  const room = roomKey(slot.room);
  const ids = new Set(slot.studentIds ?? []);
  for (const b of bookings) {
    if (b.status === "CANCELLED" || b.id === slot.excludeSessionId) continue;
    const end = sessionEnd(b);
    if (!overlaps(slot.start, slot.end, b.startTime, end)) continue;
    const clash: Clash = { sessionId: b.id, title: b.title, start: b.startTime, end };
    if (slot.tutorId && b.tutorId === slot.tutorId) out.tutor.push(clash);
    if (room && roomOf(b) === room) out.room.push({ ...clash, room: b.physicalLocation?.trim() ?? room });
    for (const s of b.students) if (ids.has(s.id)) out.students.push({ ...clash, studentId: s.id, studentName: s.name });
  }
  return out;
}

/** Every clash of several slots (a whole class schedule) against one list of bookings, each clash once. */
export function conflictsWithAny(slots: BookingSlot[], bookings: Booking[]): Conflicts {
  const out: Conflicts = { tutor: [], room: [], students: [] };
  const seen = new Set<string>();
  const once = (key: string): boolean => !seen.has(key) && Boolean(seen.add(key));
  for (const slot of slots) {
    const c = conflictsWith(slot, bookings);
    out.tutor.push(...c.tutor.filter((x) => once(`t:${x.sessionId}`)));
    out.room.push(...c.room.filter((x) => once(`r:${x.sessionId}`)));
    out.students.push(...c.students.filter((x) => once(`s:${x.sessionId}:${x.studentId}`)));
  }
  return out;
}

/** Every pair of bookings in a timetable that shares a tutor, a room or a student and overlaps (seed check). */
export function clashingPairs(bookings: Booking[]): [string, string][] {
  const live = bookings.filter((b) => b.status !== "CANCELLED").sort((a, b) => a.startTime.getTime() - b.startTime.getTime());
  const out: [string, string][] = [];
  // ponytail: O(n²) over a seed-sized list; a sweep line if this ever checks a whole centre's history.
  live.forEach((a, i) => {
    for (const b of live.slice(i + 1)) {
      if (b.startTime >= sessionEnd(a)) break;
      const c = conflictsWith(
        { start: a.startTime, end: sessionEnd(a), tutorId: a.tutorId, room: roomOf(a), studentIds: a.students.map((s) => s.id) },
        [b],
      );
      if (c.tutor.length + c.room.length + c.students.length > 0) out.push([a.id, b.id]);
    }
  });
  return out;
}

const when = (c: Clash, timeZone: string): string =>
  `${formatInZone(c.start, timeZone, "dayDateTime")}–${formatInZone(c.end, timeZone, "time")}`;

export interface ConflictRefusal {
  error: string;
  /** Tutor and room clashes: the booking cannot go ahead. */
  blocking: string[];
  /** Student clashes: allowed with a tick (allowOverlap). */
  warnings: string[];
  canOverride: boolean;
  conflicts: Conflicts;
}

/** The 409 body for these conflicts, or null when the booking may go ahead. */
export function conflictRefusal(c: Conflicts, timeZone: string, allowOverlap: boolean): ConflictRefusal | null {
  const blocking = [
    ...c.tutor.map((x) => `The tutor is already teaching “${x.title}” ${when(x, timeZone)}.`),
    ...c.room.map((x) => `${x.room} is already booked for “${x.title}” ${when(x, timeZone)}.`),
  ];
  const warnings = c.students.map((x) => `${x.studentName} is also in “${x.title}” ${when(x, timeZone)}.`);
  if (blocking.length) return { error: blocking.join(" "), blocking, warnings, canOverride: false, conflicts: c };
  if (warnings.length && !allowOverlap) return { error: warnings.join(" "), blocking, warnings, canOverride: true, conflicts: c };
  return null;
}

/** Student clash messages to keep with a booking that went ahead with allowOverlap. */
export const acceptedWarnings = (c: Conflicts, timeZone: string): string[] =>
  conflictRefusal({ ...c, tutor: [], room: [] }, timeZone, false)?.warnings ?? [];

/**
 * The planner's "book anyway" tick: shown while a picked student is busy at the chosen time, or when the server warned about
 * this exact booking (`warnedKey` = the booking key it warned for). A server warning is forgotten once the key changes.
 */
export function overrideTick(busyNames: string[], warnedKey: string | null, currentKey: string): string | null {
  if (busyNames.length === 0 && warnedKey !== currentKey) return null;
  return `Book them anyway: ${busyNames.length ? busyNames.join(", ") : "a student"} will be in two sessions at once.`;
}

const DAY_MS = 24 * 60 * 60_000;
type Db = { session: Pick<Prisma.TransactionClient["session"], "findMany"> };

/**
 * The centre's sessions that might clash with the slot: one query (same centre, not Cancelled, not the session being edited,
 * sharing its tutor, room or a student). Sessions are assumed shorter than a day, so only those starting in the day before
 * the slot are read. A slot may span a whole schedule (first start → last end); check each occurrence with conflictsWithAny.
 */
export async function bookingsFor(db: Db, centreId: string, slot: BookingSlot): Promise<Booking[]> {
  const ids = slot.studentIds ?? [];
  const room = slot.room?.trim() || null;
  const who: Prisma.SessionWhereInput[] = [
    ...(slot.tutorId ? [{ tutorId: slot.tutorId }] : []),
    ...(room ? [{ physicalLocation: { equals: room, mode: "insensitive" as const } }] : []),
    ...(ids.length ? [{ studentEnrollments: { some: { studentId: { in: ids } } } }] : []),
  ];
  if (who.length === 0) return [];
  const rows = await db.session.findMany({
    where: {
      centreId,
      status: { not: "CANCELLED" },
      ...(slot.excludeSessionId && { id: { not: slot.excludeSessionId } }),
      startTime: { lt: slot.end, gt: new Date(slot.start.getTime() - DAY_MS) },
      OR: who,
    },
    select: {
      id: true,
      title: true,
      status: true,
      startTime: true,
      endTime: true,
      duration: true,
      tutorId: true,
      sessionMode: true,
      physicalLocation: true,
      studentEnrollments: { where: { studentId: { in: ids } }, select: { student: { select: { id: true, name: true } } } },
    },
  });
  return rows.map(({ studentEnrollments, ...b }) => ({ ...b, students: studentEnrollments.map((e) => e.student) }));
}

/** The centre's sessions that clash with the slot (bookingsFor, then the pure check). */
export async function findConflicts(db: Db, centreId: string, slot: BookingSlot): Promise<Conflicts> {
  return conflictsWith(slot, await bookingsFor(db, centreId, slot));
}
