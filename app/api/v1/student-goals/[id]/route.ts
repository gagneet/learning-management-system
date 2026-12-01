import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/auth";
import {
  requireAuth,
  checkCenterAccess,
} from "@/lib/api-middleware";
import {
  successResponse,
  errorResponse,
  notFoundResponse,
} from "@/lib/api-utils";
import { awardXP } from "@/lib/gamification-utils";
import { parseDate } from "@/lib/academic/route-helpers";
import type { Role } from "@prisma/client";
import { auditDelete, auditUpdate } from "@/lib/audit";

function goalXp(category: string | null) {
  switch (category?.toUpperCase()) {
    case "ACADEMIC":
      return 150;
    case "SKILL":
      return 100;
    case "PERSONAL":
      return 75;
    default:
      return 50;
  }
}

// GET /api/v1/student-goals/:id - Get specific student goal
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const authResult = await requireAuth();
  if ("error" in authResult) return authResult.error;

  const { session } = authResult;
  const { user } = session;
  const { id: goalId } = await params;

  try {
    const goal = await prisma.studentGoal.findUnique({
      where: { id: goalId },
      include: {
        student: {
          select: {
            id: true,
            name: true,
            email: true,
            centerId: true,
            parentId: true,
          },
        },
      },
    });

    if (!goal) {
      return notFoundResponse("Goal");
    }

    // Authorization
    if (user.role === "STUDENT" && goal.studentId !== user.id) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    if (user.role === "PARENT") {
      if (goal.student.parentId !== user.id) {
        return NextResponse.json({ error: "Forbidden" }, { status: 403 });
      }
    }

    if (
      user.role !== "SUPER_ADMIN" &&
      !["STUDENT", "PARENT"].includes(user.role)
    ) {
      const accessError = checkCenterAccess(
        user.role,
        user.centerId,
        goal.student.centerId
      );
      if (accessError) return accessError;
    }

    return successResponse(goal);
  } catch (error) {
    console.error("Error fetching student goal:", error);
    return errorResponse("Failed to fetch student goal");
  }
}

// PATCH /api/v1/student-goals/:id - Update student goal
export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const authResult = await requireAuth();
  if ("error" in authResult) return authResult.error;

  const { session } = authResult;

  const { user } = session;
  const { id: goalId } = await params;

  // Students can update their own goals, teachers/admins can update any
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
    const {
      goalText,
      category,
      targetDate,
      isAchieved,
    } = body;

    // Get existing goal
    const existingGoal = await prisma.studentGoal.findUnique({
      where: { id: goalId },
      include: {
        student: {
          select: {
            centerId: true,
          },
        },
      },
    });

    if (!existingGoal) {
      return notFoundResponse("Goal");
    }

    // Authorization
    if (user.role === "STUDENT" && existingGoal.studentId !== user.id) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    if (
      user.role !== "SUPER_ADMIN" &&
      user.role !== "STUDENT"
    ) {
      const accessError = checkCenterAccess(
        user.role,
        user.centerId,
        existingGoal.student.centerId
      );
      if (accessError) return accessError;
    }

    if (isAchieved !== undefined && typeof isAchieved !== "boolean") {
      return NextResponse.json({ error: "isAchieved must be a boolean" }, { status: 400 });
    }
    // Achievement pays XP, so only staff can confirm it (students could otherwise farm XP).
    if (isAchieved !== undefined && user.role === "STUDENT") {
      return NextResponse.json({ error: "Only staff can mark goals as achieved" }, { status: 403 });
    }
    const parsedTarget = targetDate ? parseDate(targetDate) : null;
    if (targetDate && !parsedTarget) {
      return NextResponse.json({ error: "Invalid targetDate" }, { status: 400 });
    }

    const goalUpdatePayload: {
      goalText?: string;
      category?: string;
      targetDate?: Date | null;
      isAchieved?: boolean;
    } = {};
    if (goalText !== undefined) goalUpdatePayload.goalText = goalText;
    if (category !== undefined) goalUpdatePayload.category = category;
    if (targetDate !== undefined) goalUpdatePayload.targetDate = parsedTarget;
    if (isAchieved !== undefined) goalUpdatePayload.isAchieved = isAchieved;

    const updatedGoal = await prisma.$transaction(async (tx) => {
      const goal = await tx.studentGoal.update({
        where: { id: goalId },
        data: goalUpdatePayload,
        include: { student: { select: { id: true, name: true, email: true } } },
      });

      // XP is paid once per goal: achievedAt is set the first time and never cleared,
      // and the conditional update makes concurrent requests pay at most once.
      if (isAchieved) {
        const { count } = await tx.studentGoal.updateMany({
          where: { id: goalId, achievedAt: null },
          data: { achievedAt: new Date() },
        });
        if (count === 1) {
          await awardXP(
            existingGoal.studentId,
            goalXp(goal.category),
            `Goal achieved: ${goal.goalText}`,
            "GOAL_COMPLETE",
            tx,
            goalId
          );
        }
      }
      return goal;
    });

    const { goalText: newText, ...changed } = goalUpdatePayload;
    await auditUpdate(
      user.id, user.name ?? "", user.role as Role, "StudentGoal", goalId,
      { category: existingGoal.category, targetDate: existingGoal.targetDate, isAchieved: existingGoal.isAchieved },
      { ...changed, goalTextChanged: newText !== undefined },
      existingGoal.student.centerId ?? user.centerId ?? "PLATFORM",
      request.headers.get("x-forwarded-for") ?? undefined,
    );

    return successResponse(updatedGoal);
  } catch (error) {
    console.error("Error updating student goal:", error);
    return errorResponse("Failed to update student goal");
  }
}

// DELETE /api/v1/student-goals/:id - Delete student goal
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await auth();

  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { user } = session;
  const { id: goalId } = await params;

  // Only admins can delete goals
  if (!["SUPER_ADMIN", "CENTER_ADMIN"].includes(user.role)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  try {
    // Get existing goal
    const existing = await prisma.studentGoal.findUnique({
      where: { id: goalId },
      include: {
        student: {
          select: {
            centerId: true,
          },
        },
      },
    });

    if (!existing) {
      return NextResponse.json(
        { success: false, error: "Goal not found" },
        { status: 404 }
      );
    }

    // Verify center access
    if (
      user.role !== "SUPER_ADMIN" &&
      existing.student.centerId !== user.centerId
    ) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    // Delete goal
    await prisma.studentGoal.delete({
      where: { id: goalId },
    });
    await auditDelete(
      user.id, user.name ?? "", user.role as Role, "StudentGoal", goalId,
      { studentId: existing.studentId, category: existing.category, isAchieved: existing.isAchieved },
      existing.student.centerId ?? user.centerId ?? "PLATFORM",
      request.headers.get("x-forwarded-for") ?? undefined,
    );

    return NextResponse.json({
      success: true,
      message: "Goal deleted successfully",
    });
  } catch (error) {
    console.error("Error deleting student goal:", error);
    return NextResponse.json(
      { success: false, error: "Failed to delete student goal" },
      { status: 500 }
    );
  }
}
