/**
 * Attendance API - Bulk mark attendance and generate catch-up packages
 * 
 * POST /api/attendance - Bulk mark attendance for a session
 * GET /api/attendance - List attendance records with filters
 */

import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { hasPermission, Permissions } from "@/lib/rbac";
import { getCentreIdForQuery } from "@/lib/tenancy";
import { auditCreate } from "@/lib/audit";
import { AttendanceStatus, Role } from "@prisma/client";
import { ensureCatchUpForAbsence } from "@/lib/catchups";

const ATTENDANCE_STATUSES = Object.values(AttendanceStatus);

/**
 * POST /api/attendance
 * Bulk mark attendance for multiple students in a session
 * Auto-generates catch-up packages for ABSENT students
 * 
 * Body:
 * - sessionId: string (required)
 * - records: Array<{studentId: string, status: "PRESENT" | "ABSENT" | "LATE"}>
 */
export async function POST(request: NextRequest) {
  try {
    const session = await auth();
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    // Check permissions
    if (!hasPermission(session, Permissions.ATTENDANCE_MARK)) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const body = await request.json();

    // Validate required fields
    if (!body.sessionId || !Array.isArray(body.records) || body.records.length === 0) {
      return NextResponse.json(
        { error: "sessionId and records array are required" },
        { status: 400 }
      );
    }

    const sessionRecord = await prisma.session.findUnique({
      where: { id: body.sessionId },
      select: {
        centreId: true,
        tutorId: true,
        studentEnrollments: { select: { studentId: true } },
      },
    });

    if (!sessionRecord) {
      return NextResponse.json({ error: "Session not found" }, { status: 404 });
    }

    if (session.user.role !== "SUPER_ADMIN" && sessionRecord.centreId !== session.user.centerId) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    // Teachers can only mark attendance for their own sessions
    if (session.user.role === "TEACHER" && sessionRecord.tutorId !== session.user.id) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const enrolled = new Set(sessionRecord.studentEnrollments.map((e) => e.studentId));
    const invalid = body.records.filter(
      (r: { studentId?: string; status?: string }) =>
        !r.studentId || !enrolled.has(r.studentId) || !ATTENDANCE_STATUSES.includes(r.status as AttendanceStatus)
    );
    if (invalid.length > 0) {
      return NextResponse.json(
        { error: "Each record needs a studentId enrolled in this session and a valid status", invalid },
        { status: 400 }
      );
    }

    const results = [];
    const absentStudents = [];

    for (const record of body.records as { studentId: string; status: AttendanceStatus; notes?: string }[]) {
      const attendanceRecord = await prisma.attendanceRecord.upsert({
        where: {
          sessionId_studentId: {
            sessionId: body.sessionId,
            studentId: record.studentId,
          },
        },
        create: {
          sessionId: body.sessionId,
          studentId: record.studentId,
          status: record.status,
          markedById: session.user.id,
          markedAt: new Date(),
          notes: record.notes || null,
          centreId: sessionRecord.centreId,
        },
        update: {
          status: record.status,
          markedById: session.user.id,
          markedAt: new Date(),
          notes: record.notes || null,
        },
      });

      results.push(attendanceRecord);
      if (record.status === "ABSENT") absentStudents.push(attendanceRecord);
    }

    const catchUpPackages = [];
    for (const absent of absentStudents) {
      const catchUp = await ensureCatchUpForAbsence(absent.id);
      if (!catchUp) continue;
      catchUpPackages.push(catchUp);
      await auditCreate(
        session.user.id,
        session.user.name || session.user.email || "Unknown",
        session.user.role as Role,
        "CatchUpPackage",
        catchUp.id,
        { studentId: catchUp.studentId, sessionId: catchUp.sessionId, status: catchUp.status },
        sessionRecord.centreId,
        request.headers.get("x-forwarded-for") || undefined
      );
    }

    // Audit log for attendance marking
    await auditCreate(
      session.user.id,
      session.user.name || session.user.email || "Unknown",
      session.user.role as Role,
      "AttendanceRecord",
      body.sessionId,
      {
        sessionId: body.sessionId,
        recordCount: results.length,
        absentCount: absentStudents.length,
      },
      sessionRecord.centreId,
      request.headers.get("x-forwarded-for") || undefined
    );

    return NextResponse.json({
      message: "Attendance marked successfully",
      records: results,
      catchUpPackages,
    });
  } catch (error: any) {
    console.error("Error marking attendance:", error);
    if (error.message === "UNAUTHORIZED" || error.message === "FORBIDDEN") {
      return NextResponse.json({ error: error.message }, { status: error.message === "UNAUTHORIZED" ? 401 : 403 });
    }
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

/**
 * GET /api/attendance
 * List attendance records with filters
 * 
 * Query params:
 * - sessionId: Filter by session
 * - studentId: Filter by student
 * - classId: Filter by class
 * - status: Filter by status (PRESENT, ABSENT, LATE)
 * - startDate: Filter from date
 * - endDate: Filter to date
 */
export async function GET(request: NextRequest) {
  try {
    const session = await auth();
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    // Check permissions
    const canViewAll = hasPermission(session, Permissions.ATTENDANCE_VIEW_ALL);
    const canViewOwn = hasPermission(session, Permissions.ATTENDANCE_VIEW_OWN);

    if (!canViewAll && !canViewOwn) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const { searchParams } = new URL(request.url);
    const centreId = getCentreIdForQuery(session, searchParams.get("centreId") || undefined);
    const sessionId = searchParams.get("sessionId");
    const studentId = searchParams.get("studentId");
    const classId = searchParams.get("classId");
    const status = searchParams.get("status");
    const startDate = searchParams.get("startDate");
    const endDate = searchParams.get("endDate");

    if (status && !ATTENDANCE_STATUSES.includes(status as AttendanceStatus)) {
      return NextResponse.json({ error: "Invalid status" }, { status: 400 });
    }
    const from = startDate ? new Date(startDate) : null;
    const to = endDate ? new Date(endDate) : null;
    if ((from && isNaN(from.getTime())) || (to && isNaN(to.getTime()))) {
      return NextResponse.json({ error: "Invalid startDate or endDate" }, { status: 400 });
    }

    // Build where clause. The centre filter is always applied, even with sessionId.
    const where: any = { session: { centreId } };

    if (sessionId) {
      where.sessionId = sessionId;
    }

    if (status) {
      where.status = status;
    }

    // Roles without VIEW_ALL only see their own scope
    if (!canViewAll) {
      if (session.user.role === "STUDENT") {
        where.studentId = session.user.id;
      } else if (session.user.role === "PARENT") {
        where.student = { parentId: session.user.id };
        if (studentId) where.studentId = studentId;
      } else if (session.user.role === "TEACHER") {
        where.session.tutorId = session.user.id;
        if (studentId) where.studentId = studentId;
      } else {
        return NextResponse.json({ error: "Forbidden" }, { status: 403 });
      }
    } else if (studentId) {
      where.studentId = studentId;
    }

    if (classId) {
      where.session.classId = classId;
    }

    if (from || to) {
      where.markedAt = {};
      if (from) where.markedAt.gte = from;
      if (to) where.markedAt.lte = to;
    }

    const attendance = await prisma.attendanceRecord.findMany({
      where,
      include: {
        student: {
          select: {
            id: true,
            name: true,
            email: true,
          },
        },
        session: {
          select: {
            id: true,
            title: true,
            startTime: true,  // Correct field name
            endTime: true,    // Correct field name
            class: {         // Correct relation name
              select: {
                id: true,
                name: true,
                subject: true,
              },
            },
          },
        },
        markedBy: {
          select: {
            id: true,
            name: true,
          },
        },
        catchUpPackage: {
          select: {
            id: true,
            status: true,
            dueDate: true,
          },
        },
      },
      orderBy: {
        markedAt: 'desc',
      },
      take: 100, // Limit results
    });

    return NextResponse.json({ attendance });
  } catch (error: any) {
    console.error("Error fetching attendance:", error);
    if (error.message === "UNAUTHORIZED" || error.message === "FORBIDDEN") {
      return NextResponse.json({ error: error.message }, { status: error.message === "UNAUTHORIZED" ? 401 : 403 });
    }
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
