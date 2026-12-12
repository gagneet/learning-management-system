import { clientIp } from "@/lib/request-ip";
import { NextRequest, NextResponse } from "next/server";
import { auditCreate } from "@/lib/audit";
import type { Role } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { parseGroupSizeInput } from "@/lib/tutoring/capacity";
import { loadTutoringSettings } from "@/lib/tutoring/session-capacity";
import { auth } from "@/lib/auth";
import { hasPermission, Permissions } from "@/lib/rbac";
import { parseDate } from "@/lib/academic/route-helpers";
import { parseYearRange } from "@/lib/admin/class-years";

/**
 * GET /api/academic/classes - List class cohorts
 * POST /api/academic/classes - Create a new class cohort
 */
export async function GET(request: NextRequest) {
  const session = await auth();

  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { user } = session;
  const { searchParams } = new URL(request.url);
  const centreId = searchParams.get("centreId") || user.centerId;

  // Authorization: Only admins and tutors can list classes for a center
  if (user.role === "STUDENT" || user.role === "PARENT") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  // Cross-center access restricted to SUPER_ADMIN
  if (centreId !== user.centerId && user.role !== "SUPER_ADMIN") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  try {
    const classes = await prisma.classCohort.findMany({
      where: {
        centreId,
        isActive: true,
      },
      include: {
        teacher: {
          select: {
            id: true,
            name: true,
          },
        },
        _count: {
          select: {
            members: true,
            sessions: true,
          },
        },
      },
      orderBy: {
        name: "asc",
      },
    });

    return NextResponse.json({ success: true, data: classes });
  } catch (error) {
    console.error("Error fetching classes:", error);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  const session = await auth();

  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { user } = session;

  // Centre admins create classes (the only screen for it, /admin/classes/create, was theirs alone)
  if (!hasPermission(session, Permissions.CLASS_CREATE)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  try {
    const body = await request.json();
    const {
      name,
      subject,
      subjectEnum,
      description,
      startDate,
      endDate,
      teacherId,
      maxCapacity,
      gradeMin,
      gradeMax,
    } = body;

    if (!name || !subject || !startDate || !teacherId) {
      return NextResponse.json(
        { error: "Missing required fields: name, subject, startDate, teacherId" },
        { status: 400 }
      );
    }

    const parsedStart = parseDate(startDate);
    const parsedEnd = endDate ? parseDate(endDate) : null;
    if (!parsedStart || (endDate && !parsedEnd)) {
      return NextResponse.json({ error: "Invalid startDate or endDate" }, { status: 400 });
    }

    // R2-12: From Year ≤ To Year (Foundation = 0 … Year 12)
    const years = parseYearRange(gradeMin, gradeMax);
    if (!years.ok) return NextResponse.json({ error: years.error }, { status: 400 });

    // Verify teacher exists and belongs to the same center
    const teacher = await prisma.user.findUnique({
      where: { id: teacherId },
      select: { centerId: true, role: true }
    });

    if (!teacher) {
      return NextResponse.json({ error: "Tutor not found" }, { status: 404 });
    }

    if (teacher.role !== "TEACHER") {
      return NextResponse.json({ error: "That person is not a tutor" }, { status: 400 });
    }

    if (user.role !== "SUPER_ADMIN" && teacher.centerId !== user.centerId) {
      return NextResponse.json({ error: "The tutor must belong to your centre" }, { status: 403 });
    }

    // AUD-security-9 (C-L12): the class lives in its tutor's centre (the same as the caller's, except for a super admin).
    const centreId = teacher.centerId;
    const groupSize = parseGroupSizeInput(maxCapacity, await loadTutoringSettings(prisma, centreId));
    if (!groupSize.ok) {
      return NextResponse.json({ error: groupSize.error }, { status: 400 });
    }

    const newClass = await prisma.classCohort.create({
      data: {
        name,
        subject,
        subjectEnum,
        description,
        startDate: parsedStart,
        endDate: parsedEnd,
        teacherId,
        maxCapacity: groupSize.value,
        gradeMin: years.from,
        gradeMax: years.to,
        centreId,
        status: "ACTIVE",
      },
    });

    await auditCreate(user.id, user.name ?? "", user.role as Role, "ClassCohort", newClass.id,
      { name: newClass.name, teacherId: newClass.teacherId, maxCapacity: newClass.maxCapacity }, newClass.centreId, clientIp(request));
    return NextResponse.json({ success: true, data: newClass }, { status: 201 });
  } catch (error) {
    console.error("Error creating class:", error);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}
