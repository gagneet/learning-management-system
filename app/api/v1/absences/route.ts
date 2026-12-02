// @featuretrace:parent-absence — POST: a parent reports their child absent from an upcoming session they're enrolled in.
// Centre comes from the session, never the body. Idempotent: a second report changes nothing and tells no one again.
// Layer: router
// Data flow: POST {sessionId, studentId, reason?} → parent owns child → enrolment → future, not cancelled/completed
//            → AttendanceRecord ABSENT ("Reported by parent: …") → ensureCatchUpForAbsence → tutor Notification → audit (centre-scoped)
// Related: lib/absences.ts
//          lib/catchups.ts
//          components/parent/ReportAbsenceButton.tsx
// Table: AttendanceRecord, CatchUpPackage, Notification, AuditEvent
// Tests: tests/api/parent-absences.test.ts
import { clientIp } from "@/lib/request-ip";
import { NextRequest, NextResponse } from "next/server";
import type { Role } from "@prisma/client";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { createAuditLog } from "@/lib/audit";
import { ensureCatchUpForAbsence } from "@/lib/catchups";
import { centreTimezone } from "@/lib/academic/route-helpers";
import { createNotification } from "@/lib/notifications";
import { whenLabel } from "@/lib/parent-overview";
import { absenceNote, validateAbsence } from "@/lib/absences";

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
  const { sessionId, studentId, reason } = v.value;

  // Only this parent's own child; anyone else's is "not found" (don't reveal it exists).
  const student = await prisma.user.findUnique({ where: { id: studentId }, select: { id: true, name: true, role: true, parentId: true } });
  if (!student || student.role !== "STUDENT" || student.parentId !== user.id) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  const enrolment = await prisma.studentSessionEnrollment.findUnique({
    where: { sessionId_studentId: { sessionId, studentId } },
    select: { session: { select: { id: true, title: true, status: true, startTime: true, centreId: true, tutorId: true } } },
  });
  if (!enrolment) return NextResponse.json({ error: "Not found" }, { status: 404 });
  const s = enrolment.session;
  if (s.status === "CANCELLED" || s.status === "COMPLETED" || s.startTime.getTime() <= Date.now()) {
    return NextResponse.json({ error: "Only upcoming sessions can be reported." }, { status: 409 });
  }

  const existing = await prisma.attendanceRecord.findUnique({
    where: { sessionId_studentId: { sessionId, studentId } },
    select: { id: true, status: true },
  });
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
    update: { status: "ABSENT", notes, markedAt, markedById: user.id },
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
