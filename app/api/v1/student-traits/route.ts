// @featuretrace:tutor-student-scope — Strengths and weaknesses: staff outside studentReadWhere get 404 (AUD-logic-3).
// Layer: router
// Data flow: GET/POST /api/v1/student-traits → canReadStudent → StudentStrengthWeakness (centre-scoped)
// Tests: tests/api/tutor-student-scope.test.ts
import { clientIp } from "@/lib/request-ip";
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/auth";
import type { Role } from "@prisma/client";
import { auditCreate } from "@/lib/audit";
import { canReadStudent } from "@/lib/tutor-student-access";

// POST /api/v1/student-traits - Create a new strength or weakness
export async function POST(request: NextRequest) {
  try {
    const session = await auth();
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { user } = session;
    if (user.role !== "TEACHER" && user.role !== "CENTER_ADMIN" && user.role !== "CENTER_SUPERVISOR" && user.role !== "SUPER_ADMIN") {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const body = await request.json();
    const { studentId, courseId, type, description } = body;

    if (!studentId || !type || !description) {
      return NextResponse.json({ error: "Missing required fields" }, { status: 400 });
    }

    if (type !== "STRENGTH" && type !== "WEAKNESS") {
      return NextResponse.json({ error: "type must be STRENGTH or WEAKNESS" }, { status: 400 });
    }

    const student = await prisma.user.findUnique({
      where: { id: studentId },
      select: { centerId: true, role: true },
    });
    if (!student || student.role !== "STUDENT") {
      return NextResponse.json({ error: "Student not found" }, { status: 404 });
    }
    if (user.role !== "SUPER_ADMIN" && student.centerId !== user.centerId) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }
    if (!(await canReadStudent(user, studentId))) return NextResponse.json({ error: "Student not found" }, { status: 404 });
    if (courseId) {
      const course = await prisma.course.findUnique({ where: { id: courseId }, select: { centerId: true } });
      if (!course || course.centerId !== student.centerId) {
        return NextResponse.json({ error: "Course not found in the student's centre" }, { status: 400 });
      }
    }

    const trait = await prisma.studentStrengthWeakness.create({
      data: {
        studentId,
        courseId: courseId || null,
        type, // "STRENGTH" or "WEAKNESS"
        description,
        identifiedBy: user.id,
      },
      include: {
        course: {
          select: {
            title: true,
          },
        },
        identifier: {
          select: {
            name: true,
          },
        },
      },
    });

    await auditCreate(
      user.id, user.name ?? "", user.role as Role, "StudentStrengthWeakness", trait.id,
      { studentId, courseId: trait.courseId, type },
      student.centerId ?? user.centerId ?? "PLATFORM",
      clientIp(request),
    );

    return NextResponse.json(trait);
  } catch (error) {
    console.error("Error creating student trait:", error);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}

// GET /api/v1/student-traits - Get traits for a student
export async function GET(request: NextRequest) {
  try {
    const session = await auth();
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { user } = session;
    const { searchParams } = new URL(request.url);
    const studentId = searchParams.get("studentId");

    if (!studentId) {
      return NextResponse.json({ error: "studentId is required" }, { status: 400 });
    }

    // Students: self only. Parents: own children only. Staff: own centre.
    if (user.role === "STUDENT" && studentId !== user.id) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }
    if (user.role !== "SUPER_ADMIN") {
      const student = await prisma.user.findUnique({
        where: { id: studentId },
        select: { centerId: true, parentId: true },
      });

      if (!student || student.centerId !== user.centerId) {
        return NextResponse.json({ error: "Forbidden" }, { status: 403 });
      }
      if (user.role === "PARENT" && student.parentId !== user.id) {
        return NextResponse.json({ error: "Forbidden" }, { status: 403 });
      }
      // AUD-logic-3: another tutor's student, while the centre keeps tutors to their own.
      if (!(await canReadStudent(user, studentId))) return NextResponse.json({ error: "Student not found" }, { status: 404 });
    }

    const traits = await prisma.studentStrengthWeakness.findMany({
      where: { studentId },
      include: {
        course: {
          select: {
            title: true,
          },
        },
        identifier: {
          select: {
            name: true,
          },
        },
      },
      orderBy: {
        createdAt: "desc",
      },
    });

    return NextResponse.json(traits);
  } catch (error) {
    console.error("Error fetching student traits:", error);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}
