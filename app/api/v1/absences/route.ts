// @featuretrace:parent-absence — POST: a parent reports their child absent from an upcoming session they're enrolled in.
// Centre comes from the session, never the body. Idempotent: a second report changes nothing and tells no one again.
// Layer: router
// Data flow: POST {sessionId, studentId, reason?} → parent owns child → enrolment → future, not cancelled/completed
//            → AttendanceRecord ABSENT ("Reported by parent: …") → ensureCatchUpForAbsence → tutor Notification → audit (centre-scoped)
// Related: lib/absences.ts
//          lib/catchups.ts
//          components/parent/ReportAbsenceButton.tsx
// Table: AttendanceRecord, CatchUpPackage, Notification, AuditEvent
// DELETE (WF-14): the parent takes back their own report before the session starts ("{child} can come after all"):
//            withdrawCheck → record back to unmarked → withdrawCatchUpForAttendance → record removed (if no started catch-up hangs on it)
//            → tutor Notification → audit
// WF-14b: {kind: "LATE", lateMinutes?} or {kind: "ONLINE"} (hybrid with a link) → AttendanceRecord stays PENDING with parentNotice
//            (ONLINE also pre-sets location) → no catch-up → tutor Notification ATTENDANCE_NOTICE → audit; DELETE takes a notice back too
// Tests: tests/api/parent-absences.test.ts, tests/api/parent-absence-withdraw.test.ts, tests/api/parent-absence-notice.test.ts
import { clientIp } from "@/lib/request-ip";
import { NextRequest, NextResponse } from "next/server";
import type { Role } from "@prisma/client";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { createAuditLog } from "@/lib/audit";
import { ensureCatchUpForAbsence, withdrawCatchUpForAttendance } from "@/lib/catchups";
import { withdrawCheck } from "@/lib/parent-session";
import { centreTimezone } from "@/lib/academic/route-helpers";
import { createNotification } from "@/lib/notifications";
import { whenLabel } from "@/lib/parent-overview";
import { absenceNote, canJoinOnline, validateAbsence, type AbsenceKind } from "@/lib/absences";
import { formatInZone } from "@/lib/academic/timezone";

const SESSION_SELECT = { id: true, title: true, status: true, startTime: true, centreId: true, tutorId: true, sessionMode: true, meetingLink: true } as const;

/** The middle of the tutor's message: "…'s parent says they {what} "Maths" on …". */
function noticeWords(kind: Exclude<AbsenceKind, "ABSENT">, lateMinutes: number | null, start: Date, tz: string): string {
  if (kind === "ONLINE") return "will join online instead of in the room for";
  if (!lateMinutes) return "will be late to";
  return `will be about ${lateMinutes} minutes late (arriving about ${formatInZone(new Date(start.getTime() + lateMinutes * 60_000), tz, "time")}) to`;
}

export async function POST(request: NextRequest) {
  const session = await auth();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { user } = session;
  if (user.role !== "PARENT") return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
  if (!body || typeof body !== "object") return NextResponse.json({ error: "Invalid body" }, { status: 400 });
  if ("centreId" in body || "centerId" in body) return NextResponse.json({ error: "centreId cannot be sent" }, { status: 400 });
  const v = validateAbsence(body);
  if (!v.ok) return NextResponse.json({ error: v.error }, { status: 400 });
  const { sessionId, studentId, reason, kind, lateMinutes } = v.value;

  // Only this parent's own child; anyone else's is "not found" (don't reveal it exists).
  const student = await prisma.user.findUnique({ where: { id: studentId }, select: { id: true, name: true, role: true, parentId: true } });
  if (!student || student.role !== "STUDENT" || student.parentId !== user.id) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  const enrolment = await prisma.studentSessionEnrollment.findUnique({
    where: { sessionId_studentId: { sessionId, studentId } },
    select: { session: { select: SESSION_SELECT } },
  });
  if (!enrolment) return NextResponse.json({ error: "Not found" }, { status: 404 });
  const s = enrolment.session;
  if (s.status === "CANCELLED" || s.status === "COMPLETED" || s.startTime.getTime() <= Date.now()) {
    return NextResponse.json({ error: "Only upcoming sessions can be reported." }, { status: 409 });
  }
  if (kind === "ONLINE" && !canJoinOnline(s)) {
    return NextResponse.json({ error: "This session has no online room to join." }, { status: 409 });
  }

  const existing = await prisma.attendanceRecord.findUnique({
    where: { sessionId_studentId: { sessionId, studentId } },
    select: { id: true, status: true, parentNotice: true },
  });

  if (kind !== "ABSENT") {
    // WF-14b: late / joining online. Not a register mark: the status stays PENDING, so no catch-up and no count changes.
    if (existing && existing.status !== "PENDING") {
      return NextResponse.json({ error: "This session already has an absence or a register mark. Take the absence back first." }, { status: 409 });
    }
    const notes = absenceNote(reason);
    // ONLINE pre-sets the place; LATE clears one an earlier ONLINE notice set (a PENDING record has no other source of it).
    const fields = { parentNotice: kind, lateMinutes, notes, location: kind === "ONLINE" ? ("ONLINE" as const) : null };
    const record = await prisma.attendanceRecord.upsert({
      where: { sessionId_studentId: { sessionId, studentId } },
      create: { sessionId, studentId, status: "PENDING", centreId: s.centreId, ...fields },
      update: fields,
      select: { id: true },
    });
    const tz = await centreTimezone(s.centreId);
    await notifyTutor(s, studentId, {
      studentName: student.name,
      what: noticeWords(kind, lateMinutes, s.startTime, tz),
      sessionTitle: s.title,
      sessionDate: whenLabel(s.startTime, tz),
      sessionId: s.id,
      reason,
    });
    await createAuditLog({
      userId: user.id,
      userName: user.name ?? "",
      userRole: user.role as Role,
      action: "UPDATE",
      resourceType: "AttendanceRecord",
      resourceId: record.id,
      beforeState: { status: existing?.status ?? null, parentNotice: existing?.parentNotice ?? null },
      afterState: { status: "PENDING", sessionId, studentId, ...fields },
      centreId: s.centreId,
      ipAddress: clientIp(request),
    });
    return NextResponse.json({ status: "PENDING", notice: kind, attendanceId: record.id, catchUpPackageId: null }, { status: 201 });
  }
  if (existing?.status === "ABSENT") {
    // Already reported: just make sure the catch-up exists (ensureCatchUpForAbsence is idempotent).
    const catchUp = await ensureCatchUpForAbsence(existing.id);
    return NextResponse.json({ status: "ABSENT", alreadyReported: true, attendanceId: existing.id, catchUpPackageId: catchUp?.id ?? null });
  }

  const notes = absenceNote(reason);
  const markedAt = new Date();
  const record = await prisma.attendanceRecord.upsert({
    where: { sessionId_studentId: { sessionId, studentId } },
    create: { sessionId, studentId, status: "ABSENT", notes, markedAt, markedById: user.id, centreId: s.centreId },
    // An earlier late / joining-online notice is replaced by the absence.
    update: { status: "ABSENT", notes, markedAt, markedById: user.id, parentNotice: null, lateMinutes: null, location: null },
    select: { id: true },
  });
  const catchUp = await ensureCatchUpForAbsence(record.id);

  // Tell the session's tutor. The absence is already recorded, so a failed notification must not fail it.
  const n = createNotification("ABSENCE_REPORTED", s.tutorId, {
    studentName: student.name,
    sessionTitle: s.title,
    sessionDate: whenLabel(s.startTime, await centreTimezone(s.centreId)),
    sessionId: s.id,
    reason,
  });
  try {
    await prisma.notification.create({
      data: {
        type: n.type, userId: n.userId, title: n.title, message: n.message, link: n.link, priority: n.priority,
        data: { sessionId: s.id, studentId, attendanceId: record.id },
      },
    });
  } catch (e) {
    console.error("Absence notification failed:", e);
  }

  await createAuditLog({
    userId: user.id,
    userName: user.name ?? "",
    userRole: user.role as Role,
    action: "UPDATE",
    resourceType: "AttendanceRecord",
    resourceId: record.id,
    beforeState: { status: existing?.status ?? null },
    afterState: { status: "ABSENT", notes, sessionId, studentId, catchUpPackageId: catchUp?.id ?? null },
    centreId: s.centreId,
    ipAddress: clientIp(request),
  });

  return NextResponse.json({ status: "ABSENT", alreadyReported: false, attendanceId: record.id, catchUpPackageId: catchUp?.id ?? null }, { status: 201 });
}

/** DELETE {sessionId, studentId}: withdraw this parent's own absence report, until the session starts (then 409). */
export async function DELETE(request: NextRequest) {
  const session = await auth();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { user } = session;
  if (user.role !== "PARENT") return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
  if (!body || typeof body !== "object") return NextResponse.json({ error: "Invalid body" }, { status: 400 });
  if ("centreId" in body || "centerId" in body) return NextResponse.json({ error: "centreId cannot be sent" }, { status: 400 });
  const v = validateAbsence(body);
  if (!v.ok) return NextResponse.json({ error: v.error }, { status: 400 });
  const { sessionId, studentId } = v.value;

  const student = await prisma.user.findUnique({ where: { id: studentId }, select: { id: true, name: true, role: true, parentId: true } });
  if (!student || student.role !== "STUDENT" || student.parentId !== user.id) return NextResponse.json({ error: "Not found" }, { status: 404 });
  const enrolment = await prisma.studentSessionEnrollment.findUnique({
    where: { sessionId_studentId: { sessionId, studentId } },
    select: { session: { select: SESSION_SELECT } },
  });
  if (!enrolment) return NextResponse.json({ error: "Not found" }, { status: 404 });
  const s = enrolment.session;

  const record = await prisma.attendanceRecord.findUnique({
    where: { sessionId_studentId: { sessionId, studentId } },
    select: { id: true, status: true, notes: true, parentNotice: true, lateMinutes: true },
  });
  const check = withdrawCheck(s, record, new Date());
  if (!check.ok) return NextResponse.json({ error: check.error }, { status: check.status });
  const rec = record!;

  if (rec.status === "PENDING" && rec.parentNotice) {
    // WF-14b: a late / joining-online notice. The record was only that (nothing marked yet): remove it.
    await prisma.attendanceRecord.delete({ where: { id: rec.id } });
    const tz = await centreTimezone(s.centreId);
    await notifyTutor(s, studentId, {
      studentName: student.name,
      what: rec.parentNotice === "ONLINE" ? "will come to the room after all for" : "will be on time after all for",
      sessionTitle: s.title,
      sessionDate: whenLabel(s.startTime, tz),
      sessionId: s.id,
    });
    await createAuditLog({
      userId: user.id,
      userName: user.name ?? "",
      userRole: user.role as Role,
      action: "DELETE",
      resourceType: "AttendanceRecord",
      resourceId: rec.id,
      beforeState: { status: rec.status, notes: rec.notes, parentNotice: rec.parentNotice, lateMinutes: rec.lateMinutes },
      afterState: { status: null, sessionId, studentId },
      centreId: s.centreId,
      ipAddress: clientIp(request),
    });
    return NextResponse.json({ withdrawn: true, catchUpWithdrawn: false, recordRemoved: true });
  }

  // Back to "not marked" first, so the catch-up rule sees no absence; then remove the record unless a catch-up the child
  // already started still hangs on it (that work is never thrown away).
  await prisma.attendanceRecord.update({ where: { id: rec.id }, data: { status: "PENDING", notes: null } });
  const withdrawn = await withdrawCatchUpForAttendance(rec.id);
  const recordRemoved = (await prisma.catchUpPackage.count({ where: { attendanceId: rec.id } })) === 0;
  if (recordRemoved) await prisma.attendanceRecord.delete({ where: { id: rec.id } });

  const n = createNotification("ABSENCE_WITHDRAWN", s.tutorId, {
    studentName: student.name,
    sessionTitle: s.title,
    sessionDate: whenLabel(s.startTime, await centreTimezone(s.centreId)),
    sessionId: s.id,
  });
  try {
    await prisma.notification.create({
      data: { type: n.type, userId: n.userId, title: n.title, message: n.message, link: n.link, priority: n.priority, data: { sessionId: s.id, studentId } },
    });
  } catch (e) {
    console.error("Absence withdrawal notification failed:", e);
  }

  await createAuditLog({
    userId: user.id,
    userName: user.name ?? "",
    userRole: user.role as Role,
    action: "DELETE",
    resourceType: "AttendanceRecord",
    resourceId: rec.id,
    beforeState: { status: rec.status, notes: rec.notes },
    afterState: { status: recordRemoved ? null : "PENDING", sessionId, studentId, catchUpPackageWithdrawn: withdrawn?.id ?? null },
    centreId: s.centreId,
    ipAddress: clientIp(request),
  });

  return NextResponse.json({ withdrawn: true, catchUpWithdrawn: withdrawn !== null, recordRemoved });
}

/** Tell the session's tutor about a late / joining-online notice. The notice is already saved, so a failed notification must not fail it. */
async function notifyTutor(s: { id: string; tutorId: string }, studentId: string, data: Record<string, string | null>): Promise<void> {
  const n = createNotification("ATTENDANCE_NOTICE", s.tutorId, data);
  try {
    await prisma.notification.create({
      data: { type: n.type, userId: n.userId, title: n.title, message: n.message, link: n.link, priority: n.priority, data: { sessionId: s.id, studentId } },
    });
  } catch (e) {
    console.error("Attendance notice notification failed:", e);
  }
}
