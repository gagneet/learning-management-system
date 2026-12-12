// @featuretrace:tutor-student-scope — Goals list and create: staff read the students studentReadWhere allows (AUD-logic-3).
// Layer: router
// Data flow: GET/POST /api/v1/student-goals → studentReadWhere / canReadStudent → StudentGoal (centre-scoped)
// Tests: tests/api/tutor-student-scope.test.ts
import { clientIp } from "@/lib/request-ip";
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/auth";
import type { Prisma, Role } from "@prisma/client";
import { auditCreate } from "@/lib/audit";
import { studentTier } from "@/lib/student-band";
import { canCreateGoals } from "@/lib/student-pages";
import { achievedFilter } from "@/lib/goal-filters";
import { goalFields } from "@/lib/student-pages";
import { dayKeyInZone } from "@/lib/academic/timezone";
import { centreTimezone } from "@/lib/academic/route-helpers";
import { canReadStudent, studentReadWhere } from "@/lib/tutor-student-access";

// GET /api/v1/student-goals - List student goals
export async function GET(request: NextRequest) {
  const session = await auth();

  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { user } = session;
  const { searchParams } = new URL(request.url);

  const studentId = searchParams.get("studentId");
  const category = searchParams.get("category");
  const isAchieved = searchParams.get("isAchieved");

  try {
    // Build where clause based on role and filters
    const where: Prisma.StudentGoalWhereInput = {};
    let childIds: string[] = [];

    // Authorization
    if (user.role === "STUDENT") {
      where.studentId = user.id;
    } else if (user.role === "PARENT") {
      // Parents can see their children's goals
      const children = await prisma.user.findMany({
        where: { parentId: user.id },
        select: { id: true },
      });

      childIds = children.map((child) => child.id);
      where.studentId = { in: childIds };
    } else if (user.role !== "SUPER_ADMIN") {
      // Staff: their centre; a tutor only their own students while the centre has that switch on (AUD-logic-3).
      where.student = await studentReadWhere(user);
      if (studentId && !(await canReadStudent(user, studentId))) {
        return NextResponse.json({ error: "Student not found" }, { status: 404 });
      }
    }

    if (studentId) {
      if (user.role === "STUDENT" && studentId !== user.id) {
        return NextResponse.json({ error: "Forbidden" }, { status: 403 });
      }
      if (user.role === "PARENT" && !childIds.includes(studentId)) {
        return NextResponse.json({ error: "Forbidden" }, { status: 403 });
      }
      where.studentId = studentId;
    }

    if (category) {
      where.category = category;
    }

    const achieved = achievedFilter(isAchieved);
    if (achieved !== undefined) {
      where.isAchieved = achieved;
    }

    const goals = await prisma.studentGoal.findMany({
      where,
      include: {
        student: {
          select: {
            id: true,
            name: true,
            email: true,
          },
        },
      },
      orderBy: [
        { isAchieved: "asc" }, // Not achieved goals first
        { targetDate: "asc" }, // Soonest deadlines first
      ],
    });

    return NextResponse.json({
      success: true,
      data: goals,
    });
  } catch (error) {
    console.error("Error fetching student goals:", error);
    return NextResponse.json(
      { success: false, error: "Failed to fetch student goals" },
      { status: 500 }
    );
  }
}

// POST /api/v1/student-goals - Create a new student goal
export async function POST(request: NextRequest) {
  const session = await auth();

  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { user } = session;

  // Students can set their own goals, teachers/admins can set goals for students
  if (
    ![
      "SUPER_ADMIN",
      "CENTER_ADMIN",
      "CENTER_SUPERVISOR",
      "TEACHER",
      "STUDENT",
    ].includes(user.role)
  ) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  try {
    const body = await request.json();
    const { studentId } = body;

    if (!studentId) {
      return NextResponse.json({ success: false, error: "studentId is required" }, { status: 400 });
    }

    // Verify student exists and access
    const student = await prisma.user.findUnique({
      where: { id: studentId },
      select: { centerId: true, role: true, dateOfBirth: true },
    });

    if (!student) {
      return NextResponse.json(
        { success: false, error: "Student not found" },
        { status: 404 }
      );
    }

    if (student.role !== "STUDENT") {
      return NextResponse.json(
        { success: false, error: "User is not a student" },
        { status: 400 }
      );
    }

    // Students can only set goals for themselves
    if (user.role === "STUDENT" && studentId !== user.id) {
      return NextResponse.json(
        { error: "Students can only set goals for themselves" },
        { status: 403 }
      );
    }

    // Ages 14+ set their own goals; younger students' goals are set with their tutor (page plan: My Goals).
    if (user.role === "STUDENT" && !canCreateGoals(studentTier(student.dateOfBirth, new Date(), await centreTimezone(student.centerId)))) {
      return NextResponse.json({ error: "Your tutor sets your goals with you." }, { status: 403 });
    }

    // Others must have center access
    if (
      user.role !== "SUPER_ADMIN" &&
      user.role !== "STUDENT" &&
      student.centerId !== user.centerId
    ) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }
    if (user.role !== "STUDENT" && !(await canReadStudent(user, studentId))) {
      return NextResponse.json({ success: false, error: "Student not found" }, { status: 404 });
    }

    // R2-7: text required; a target date from today on in the student's centre zone.
    const fields = goalFields(body, dayKeyInZone(new Date(), await centreTimezone(student.centerId)), true);
    if ("error" in fields) {
      return NextResponse.json({ success: false, error: fields.error }, { status: 400 });
    }

    // Create student goal
    const goal = await prisma.studentGoal.create({
      data: {
        studentId,
        goalText: fields.data.goalText ?? "",
        category: fields.data.category ?? null,
        targetDate: fields.data.targetDate ?? null,
        isAchieved: false,
      },
      include: {
        student: {
          select: {
            id: true,
            name: true,
            email: true,
          },
        },
      },
    });

    await auditCreate(
      user.id, user.name ?? "", user.role as Role, "StudentGoal", goal.id,
      { studentId, category: goal.category, targetDate: goal.targetDate },
      student.centerId ?? user.centerId ?? "PLATFORM",
      clientIp(request),
    );

    return NextResponse.json(
      {
        success: true,
        data: goal,
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("Error creating student goal:", error);
    return NextResponse.json(
      { success: false, error: "Failed to create student goal" },
      { status: 500 }
    );
  }
}
