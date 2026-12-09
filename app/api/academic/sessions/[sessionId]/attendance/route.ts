import { clientIp } from "@/lib/request-ip";
/**
 * Session Attendance API - Bulk attendance marking
 *
 * POST /api/sessions/[sessionId]/attendance - Mark attendance for multiple students
 *
 * This endpoint allows teachers to mark attendance for all students in a session.
 * When a student is marked as ABSENT, it automatically generates a CatchUpPackage, except while the session is LIVE:
 * then the catch-up is made when the session ends (WF-6: the student may still arrive).
 * The live console's one-tap presence posts here too, with `location` (IN_ROOM / ONLINE) for a present student.
 */

import { awardBadgesFor } from "@/lib/rewards/badges";
import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { hasPermission, Permissions } from "@/lib/rbac";
import { validateCentreAccess } from "@/lib/tenancy";
import { auditCreate, auditDelete } from "@/lib/audit";
import { AttendanceLocation, AttendanceStatus, Role } from "@prisma/client";
import { ensureCatchUpForAbsence, withdrawCatchUpForAttendance } from "@/lib/catchups";

const ATTENDANCE_STATUSES = Object.values(AttendanceStatus);
const LOCATIONS = Object.values(AttendanceLocation);
/** Away or excused: no place to record. */
const NOT_THERE: ReadonlySet<AttendanceStatus> = new Set<AttendanceStatus>(["ABSENT", "EXCUSED", "CANCELLED"]);

/**
 * POST /api/sessions/[sessionId]/attendance
 * Mark attendance for students in bulk
 *
 * Body:
 * - attendance: Array<{ studentId: string, status: AttendanceStatus, notes?: string, location?: "IN_ROOM" | "ONLINE" }>
 */
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ sessionId: string }> }
) {
  try {
    const session = await auth();
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    // Check permissions - Teacher, Supervisor, or Admin
    if (!hasPermission(session, Permissions.ATTENDANCE_MARK)) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const { sessionId } = await params;
    const body = await request.json();

    // Validate attendance array
    if (!Array.isArray(body.attendance) || body.attendance.length === 0) {
      return NextResponse.json(
        { error: "attendance must be a non-empty array" },
        { status: 400 }
      );
    }

    const liveSession = await prisma.session.findUnique({
      where: { id: sessionId },
      select: {
        centreId: true,
        tutorId: true,
        status: true,
        studentEnrollments: { select: { studentId: true } },
      },
    });

    if (!liveSession) {
      return NextResponse.json({ error: "Session not found" }, { status: 404 });
    }

    validateCentreAccess(session, liveSession.centreId);
    if (session.user.role === "TEACHER" && liveSession.tutorId !== session.user.id) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const enrolled = new Set(liveSession.studentEnrollments.map((e) => e.studentId));
    const invalid = body.attendance.filter(
      (r: { studentId?: string; status?: string; location?: unknown }) =>
        !r.studentId ||
        !enrolled.has(r.studentId) ||
        !ATTENDANCE_STATUSES.includes(r.status as AttendanceStatus) ||
        (r.location != null && !LOCATIONS.includes(r.location as AttendanceLocation))
    );
    if (invalid.length > 0) {
      return NextResponse.json(
        { error: "Each record needs a studentId enrolled in this session, a valid status and, if given, a valid location", invalid },
        { status: 400 }
      );
    }

    const ip = clientIp(request);
    const actorName = session.user.name || session.user.email || "Unknown";
    const results = [];
    const catchUpPackages = [];
    const catchUpsWithdrawn: string[] = [];
    let catchUpsAtEnd = 0;

    for (const record of body.attendance as { studentId: string; status: AttendanceStatus; notes?: string; location?: AttendanceLocation | null }[]) {
      // Away or excused has no place; a present student without one keeps what was recorded (undefined = unchanged).
      const location = NOT_THERE.has(record.status) ? null : record.location ?? undefined;
      const attendanceRecord = await prisma.attendanceRecord.upsert({
        where: { sessionId_studentId: { sessionId, studentId: record.studentId } },
        update: {
          status: record.status,
          location,
          notes: record.notes,
          markedAt: new Date(),
          markedById: session.user.id,
        },
        create: {
          sessionId,
          studentId: record.studentId,
          status: record.status,
          location,
          notes: record.notes,
          markedAt: new Date(),
          markedById: session.user.id,
          centreId: liveSession.centreId,
        },
        include: { student: { select: { id: true, name: true, email: true } } },
      });
      results.push(attendanceRecord);

      // WF-6: while the session is LIVE the student may still arrive; the catch-up is made when it ends.
      if (record.status === "ABSENT" && liveSession.status === "LIVE") catchUpsAtEnd += 1;
      else if (record.status === "ABSENT") {
        const catchUp = await ensureCatchUpForAbsence(attendanceRecord.id);
        if (catchUp) {
          catchUpPackages.push(catchUp);
          await auditCreate(
            session.user.id,
            actorName,
            session.user.role as Role,
            "CatchUpPackage",
            catchUp.id,
            { studentId: catchUp.studentId, sessionId, status: catchUp.status, dueDate: catchUp.dueDate },
            liveSession.centreId,
            ip
          );
        }
      }

      // WF-6: marked away, then arrived. Present or Late withdraws the untouched catch-up made for the absence.
      if (record.status === "PRESENT" || record.status === "LATE") {
        const withdrawn = await withdrawCatchUpForAttendance(attendanceRecord.id);
        if (withdrawn) {
          catchUpsWithdrawn.push(withdrawn.id);
          await auditDelete(
            session.user.id,
            actorName,
            session.user.role as Role,
            "CatchUpPackage",
            withdrawn.id,
            { studentId: withdrawn.studentId, sessionId, status: withdrawn.status },
            liveSession.centreId,
            ip
          );
        }
      }

      await auditCreate(
        session.user.id,
        actorName,
        session.user.role as Role,
        "AttendanceRecord",
        attendanceRecord.id,
        { sessionId, studentId: record.studentId, status: record.status, location: location ?? null, notes: record.notes },
        liveSession.centreId,
        ip
      );
      // R2-6: a session attended can earn the sessions badge.
      if (record.status === "PRESENT" || record.status === "LATE") await awardBadgesFor(record.studentId, liveSession.centreId);
    }

    return NextResponse.json({
      success: true,
      attendance: results,
      catchUpPackages: catchUpPackages,
      catchUpsWithdrawn,
      catchUpsAtEnd,
      message: `Marked attendance for ${results.length} student(s). Generated ${catchUpPackages.length} catch-up package(s).`,
    });
  } catch (error: unknown) {
    console.error("Error marking attendance:", error);
    const message = error instanceof Error ? error.message : "";
    if (message === "UNAUTHORIZED" || message === "FORBIDDEN") {
      return NextResponse.json(
        { error: message },
        { status: message === "UNAUTHORIZED" ? 401 : 403 }
      );
    }
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
