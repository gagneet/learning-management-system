// @featuretrace:tutor-student-scope — One goal: anyone outside studentReadWhere gets 404 (AUD-logic-3, AUD-simplify-7).
// Layer: router
// Data flow: GET/PATCH/DELETE /api/v1/student-goals/[id] → canReadStudent → StudentGoal (centre-scoped)
// Tests: tests/api/tutor-student-scope.test.ts, tests/api/student-read-owner.test.ts
import { clientIp } from "@/lib/request-ip";
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/auth";
import { awardXP } from "@/lib/gamification-utils";
import { XP_AWARDS } from "@/lib/config/gamification";
import { centreTimezone } from "@/lib/academic/route-helpers";
import { canCreateGoals, goalFields, type GoalFields } from "@/lib/student-pages";
import { studentTier } from "@/lib/student-band";
import { dayKeyInZone } from "@/lib/academic/timezone";
import type { Role } from "@prisma/client";
import { auditDelete, auditUpdate } from "@/lib/audit";
import { canReadStudent } from "@/lib/tutor-student-access";

/** One answer whether the goal is missing or not the caller's to see (R2-7). */
const goalNotFound = () => NextResponse.json({ success: false, error: "Goal not found" }, { status: 404 });

// GET /api/v1/student-goals/:id - Get specific student goal
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await auth();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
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
      return goalNotFound();
    }

    // A student their own, a parent their children's, staff their centre's (tutors their own, if the centre says so).
    if (!(await canReadStudent(user, goal.studentId))) return goalNotFound();

    return NextResponse.json({ success: true, data: goal });
  } catch (error) {
    console.error("Error fetching student goal:", error);
    return NextResponse.json({ success: false, error: "Failed to fetch student goal" }, { status: 500 });
  }
}

// PATCH /api/v1/student-goals/:id - Update student goal
export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await auth();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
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
    const body = (await request.json()) as Record<string, unknown>;
    const { isAchieved } = body;

    const existingGoal = await prisma.studentGoal.findUnique({
      where: { id: goalId },
      include: { student: { select: { centerId: true, dateOfBirth: true } } },
    });

    // A student never learns whether another student's goal exists (R2-7).
    if (!existingGoal || !(await canReadStudent(user, existingGoal.studentId))) {
      return goalNotFound();
    }

    if (isAchieved !== undefined && typeof isAchieved !== "boolean") {
      return NextResponse.json({ error: "isAchieved must be a boolean" }, { status: 400 });
    }
    const tz = await centreTimezone(existingGoal.student.centerId);
    const fields = goalFields(body, dayKeyInZone(new Date(), tz), false);
    if ("error" in fields) {
      return NextResponse.json({ error: fields.error }, { status: 400 });
    }
    // Under 14 the tutor sets the goal with the student: they may tick it off, not rewrite it.
    if (user.role === "STUDENT" && Object.keys(fields.data).length > 0 && !canCreateGoals(studentTier(existingGoal.student.dateOfBirth, new Date(), tz))) {
      return NextResponse.json({ error: "Your tutor sets your goals with you." }, { status: 403 });
    }

    const goalUpdatePayload: GoalFields & { isAchieved?: boolean; achievedAt?: Date | null } = { ...fields.data };
    if (isAchieved !== undefined) {
      goalUpdatePayload.isAchieved = isAchieved;
      // R2-7: done records the day; undo clears it. Points are paid at most once per goal (awardXP skips a repeat).
      goalUpdatePayload.achievedAt = isAchieved ? (existingGoal.isAchieved ? existingGoal.achievedAt : new Date()) : null;
    }

    const updatedGoal = await prisma.$transaction(async (tx) => {
      const goal = await tx.studentGoal.update({
        where: { id: goalId },
        data: goalUpdatePayload,
        include: { student: { select: { id: true, name: true, email: true } } },
      });
      // Points only when staff confirm a goal: a student ticking their own goal earns none (mastery-only points).
      if (isAchieved === true && user.role !== "STUDENT") {
        await awardXP(existingGoal.studentId, XP_AWARDS.GOAL_REACHED, `Goal achieved: ${goal.goalText}`, "GOAL_COMPLETE", tx, goalId);
      }
      return goal;
    });

    const { goalText: newText, achievedAt: _achievedAt, ...changed } = goalUpdatePayload;
    await auditUpdate(
      user.id, user.name ?? "", user.role as Role, "StudentGoal", goalId,
      { category: existingGoal.category, targetDate: existingGoal.targetDate, isAchieved: existingGoal.isAchieved },
      { ...changed, goalTextChanged: newText !== undefined },
      existingGoal.student.centerId ?? user.centerId ?? "PLATFORM",
      clientIp(request),
    );

    return NextResponse.json({ success: true, data: updatedGoal });
  } catch (error) {
    console.error("Error updating student goal:", error);
    return NextResponse.json({ success: false, error: "Failed to update student goal" }, { status: 500 });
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

  // Admins, and students 14+ for their own goals (R2-7).
  if (!["SUPER_ADMIN", "CENTER_ADMIN", "STUDENT"].includes(user.role)) {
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
            dateOfBirth: true,
          },
        },
      },
    });

    if (!existing || !(await canReadStudent(user, existing.studentId))) {
      return goalNotFound();
    }
    if (user.role === "STUDENT" && !canCreateGoals(studentTier(existing.student.dateOfBirth, new Date(), await centreTimezone(existing.student.centerId)))) {
      return NextResponse.json({ error: "Your tutor sets your goals with you." }, { status: 403 });
    }

    // Delete goal
    await prisma.studentGoal.delete({
      where: { id: goalId },
    });
    await auditDelete(
      user.id, user.name ?? "", user.role as Role, "StudentGoal", goalId,
      { studentId: existing.studentId, category: existing.category, isAchieved: existing.isAchieved },
      existing.student.centerId ?? user.centerId ?? "PLATFORM",
      clientIp(request),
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
