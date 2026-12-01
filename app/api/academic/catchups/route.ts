import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/auth";
import { CatchUpStatus } from "@prisma/client";
import { isOneOf, isUniqueViolation, parseDate } from "@/lib/academic/route-helpers";

/**
 * GET /api/academic/catchups - List catch-up packages
 * POST /api/academic/catchups - Create a new catch-up package manually
 */
export async function GET(request: NextRequest) {
  const session = await auth();

  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { user } = session;
  const { searchParams } = new URL(request.url);

  const studentId = searchParams.get("studentId");
  const status = searchParams.get("status");

  // Enforce centreId from session for non-super-admins
  const centreId = user.role === "SUPER_ADMIN"
    ? (searchParams.get("centreId") || user.centerId)
    : user.centerId;

  try {
    const where: any = {
      centreId,
    };

    if (user.role === "STUDENT") {
      where.studentId = user.id;
    } else if (user.role === "PARENT") {
      const children = await prisma.user.findMany({
        where: { parentId: user.id },
        select: { id: true },
      });
      where.studentId = { in: children.map(c => c.id) };
    } else if (studentId) {
      where.studentId = studentId;
    }

    if (status) {
      if (!isOneOf(CatchUpStatus, status)) {
        return NextResponse.json({ error: "Invalid status" }, { status: 400 });
      }
      where.status = status;
    }

    const catchups = await prisma.catchUpPackage.findMany({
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
            startTime: true,
          },
        },
      },
      orderBy: {
        dueDate: "asc",
      },
    });

    return NextResponse.json({ success: true, data: catchups });
  } catch (error) {
    console.error("Error fetching catchups:", error);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  const session = await auth();

  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { user } = session;

  // Only tutors and admins can create catch-ups
  if (!["SUPER_ADMIN", "CENTER_ADMIN", "CENTER_SUPERVISOR", "TEACHER"].includes(user.role)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  try {
    const body = await request.json();
    const {
      studentId,
      sessionId,
      attendanceId,
      dueDate,
      resources,
      notes,
    } = body;

    if (!studentId || !sessionId || !attendanceId || !dueDate) {
      return NextResponse.json(
        { error: "Missing required fields" },
        { status: 400 }
      );
    }

    const parsedDueDate = parseDate(dueDate);
    if (!parsedDueDate) {
      return NextResponse.json({ error: "Invalid dueDate" }, { status: 400 });
    }

    // Validate existence and ownership
    const [student, sessionData, attendance] = await Promise.all([
      prisma.user.findUnique({ where: { id: studentId }, select: { centerId: true } }),
      prisma.session.findUnique({ where: { id: sessionId }, select: { centreId: true } }),
      prisma.attendanceRecord.findUnique({ where: { id: attendanceId }, select: { centreId: true, studentId: true, sessionId: true } })
    ]);

    if (!student || !sessionData || !attendance) {
      return NextResponse.json({ error: "Referenced records not found" }, { status: 404 });
    }

    if (user.role !== "SUPER_ADMIN") {
      if (student.centerId !== user.centerId || sessionData.centreId !== user.centerId || attendance.centreId !== user.centerId) {
        return NextResponse.json({ error: "Forbidden: Cross-center reference detected" }, { status: 403 });
      }
    }

    if (attendance.studentId !== studentId || attendance.sessionId !== sessionId) {
      return NextResponse.json({ error: "Invalid attendance reference" }, { status: 400 });
    }

    const catchup = await prisma.catchUpPackage.create({
      data: {
        studentId,
        sessionId,
        attendanceId,
        dueDate: parsedDueDate,
        resources: resources || [],
        notes,
        centreId: student.centerId,
        status: "PENDING",
      },
    });

    return NextResponse.json({ success: true, data: catchup }, { status: 201 });
  } catch (error) {
    if (isUniqueViolation(error)) {
      return NextResponse.json(
        { error: "A catch-up already exists for this attendance record" },
        { status: 409 }
      );
    }
    console.error("Error creating catchup:", error);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}
