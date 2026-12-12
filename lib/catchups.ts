// @featuretrace:catchups — Catch-up packages: one per absence, made here only; withdrawn here when the student turns out to have attended.
// Layer: service
// Data flow: attendance routes (not while LIVE) / session end (ensureCatchUpsForSessions) / nightly job → ensureCatchUpForAbsence | withdrawCatchUpForAttendance → CatchUpPackage (centre-scoped: tenant from the attendance record)
// Related: app/api/academic/attendance/bulk/route.ts
//          app/api/academic/sessions/[sessionId]/attendance/route.ts
//          scripts/generateCatchups.ts
//          lib/tutoring/session-expiry.ts
//          app/api/academic/sessions/[sessionId]/route.ts
// Tests: tests/api/catchups-withdraw.test.ts, tests/api/attendance-bulk-catchups.test.ts, tests/api/session-attendance-withdraw.test.ts
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";

const HOUR_MS = 60 * 60 * 1000;
export const CATCHUP_DUE_DAYS = 7;
export const CATCHUP_SLA_HOURS = 48;

/**
 * Single source of truth for catch-up packages.
 *
 * Idempotently creates the catch-up package for an ABSENT attendance record.
 * Tenant, due date and resources are derived from the attendance record and its
 * session, never from the caller, so every entry point (attendance APIs, nightly
 * backfill job) produces identical packages.
 *
 * Returns the created package, or null when the record is missing, not ABSENT,
 * or already has a package.
 */
export async function ensureCatchUpForAbsence(attendanceId: string) {
  const record = await prisma.attendanceRecord.findUnique({
    where: { id: attendanceId },
    include: {
      catchUpPackage: { select: { id: true } },
      session: {
        select: {
          title: true,
          startTime: true,
          studentEnrollments: {
            select: {
              studentId: true,
              lesson: { select: { contents: { select: { id: true, title: true, type: true, url: true } } } },
            },
          },
        },
      },
    },
  });

  if (!record || record.status !== "ABSENT" || record.catchUpPackage) return null;

  const { session } = record;
  const enrollment = session.studentEnrollments.find((e) => e.studentId === record.studentId);
  const missedAt = session.startTime.getTime();

  let created;
  try {
    created = await prisma.catchUpPackage.create({
      data: {
        studentId: record.studentId,
        sessionId: record.sessionId,
        attendanceId: record.id,
        centreId: record.centreId,
        status: "PENDING",
        dueDate: new Date(missedAt + CATCHUP_DUE_DAYS * 24 * HOUR_MS),
        slaDueAt: new Date(missedAt + CATCHUP_SLA_HOURS * HOUR_MS),
        resources: enrollment?.lesson?.contents ?? [],
        notes: `Missed session "${session.title}" on ${session.startTime.toISOString().slice(0, 10)}. Review the materials and complete the catch-up work.`,
      },
    });
  } catch (error) {
    // attendanceId is unique: a concurrent request already created it.
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") return null;
    throw error;
  }
  // AUD-security-9 (B-L10): a Present/Late correction that landed between the read above and the create found no
  // package to withdraw. Re-check now (the correction writes its status before it withdraws, so one of us sees the other).
  if (await withdrawCatchUpForAttendance(record.id)) return null;
  return created;
}

/**
 * WF-6: the register was corrected from Absent to Present or Late (the student arrived after being marked away).
 * The catch-up made for that absence is withdrawn, but only while it is untouched (PENDING): work a student has
 * started or finished is never removed. Returns the withdrawn package (for the audit log), or null when there was
 * nothing to withdraw. Excused keeps its catch-up: the student still missed the session.
 */
export async function withdrawCatchUpForAttendance(attendanceId: string) {
  const record = await prisma.attendanceRecord.findUnique({
    where: { id: attendanceId },
    select: { status: true, catchUpPackage: { select: { id: true, status: true, studentId: true, sessionId: true } } },
  });
  const pkg = record?.catchUpPackage;
  // PENDING (not marked): the parent took back their absence report before the session (WF-14).
  if (!record || !pkg || !["PRESENT", "LATE", "PENDING"].includes(record.status) || pkg.status !== "PENDING") return null;
  // Conditional on PENDING, so a student who opens it at the same moment keeps it.
  const { count } = await prisma.catchUpPackage.deleteMany({ where: { id: pkg.id, status: "PENDING" } });
  return count === 1 ? pkg : null;
}

/**
 * WF-6: an absence marked while the session is LIVE gets no catch-up at the moment of marking (the student may still
 * arrive); this makes them when the session ends (End for all, the expiry job). Absences already holding one, or
 * corrected to Present or Late in between, are skipped. Returns the packages made (for the caller's audit log).
 */
export async function ensureCatchUpsForSessions(sessionIds: string[]) {
  if (sessionIds.length === 0) return [];
  const absent = await prisma.attendanceRecord.findMany({
    where: { sessionId: { in: sessionIds }, status: "ABSENT", catchUpPackage: null },
    select: { id: true },
  });
  const made = [];
  for (const { id } of absent) {
    const pkg = await ensureCatchUpForAbsence(id);
    if (pkg) made.push(pkg);
  }
  return made;
}
