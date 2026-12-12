// @featuretrace:gamification — Homework grading pays XP via awardXP (idempotent per homework).
// Layer: router
// Related: lib/gamification-utils.ts
// @featuretrace:tutor-student-scope — GET: the student through canReadStudent, else 404 (AUD-simplify-7).
// Layer: router
// Data flow: GET /api/v1/homework/[id] → canReadStudent → HomeworkAssignment (centre-scoped)
// Tests: tests/api/student-read-owner.test.ts
import { clientIp } from "@/lib/request-ip";
import { NextRequest, NextResponse } from "next/server";
import { auditUpdate } from "@/lib/audit";
import type { Role } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { awardXP } from "@/lib/gamification-utils";
import { homeworkXp } from "@/lib/config/gamification";
import { auth } from "@/lib/auth";
import { HomeworkStatus, Prisma } from "@prisma/client";
import { markBlock, releaseClaim } from "@/lib/marking/ownership-db";
import { MAX_FEEDBACK_CHARS } from "@/lib/tutoring/paper";
import { hasPermission, Permissions } from "@/lib/rbac";
import { canReadStudent } from "@/lib/tutor-student-access";

// @featuretrace:marking-ownership — Homework grading by staff: refused when the assessor owns it (flagged) or someone else's draft holds it.
// Layer: router
// Data flow: TutorMarkingQueue → PATCH /api/v1/homework/[id] → markBlock → HomeworkAssignment GRADED → releaseClaim (centre-scoped)
// Related: lib/marking/ownership-db.ts

// GET /api/v1/homework/:id - Get homework assignment details
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await auth();

  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { user } = session;
  const { id: homeworkId } = await params;

  try {
    const homework = await prisma.homeworkAssignment.findUnique({
      where: { id: homeworkId },
      include: {
        student: {
          select: {
            id: true,
            name: true,
            email: true,
            centerId: true,
          },
        },
        course: {
          select: {
            id: true,
            title: true,
            slug: true,
          },
        },
        assignedBy: {
          select: {
            id: true,
            name: true,
            role: true,
          },
        },
        sessionEnrollment: {
          select: {
            id: true,
            session: {
              select: {
                id: true,
                title: true,
                startTime: true,
                sessionMode: true,
              },
            },
          },
        },
        exercise: {
          select: {
            id: true,
            title: true,
            exerciseType: true,
            maxScore: true,
            timeLimit: true,
          },
        },
        attempts: {
          select: {
            id: true,
            exerciseId: true,
            status: true,
            score: true,
            autoGraded: true,
            startedAt: true,
            submittedAt: true,
            timeSpent: true,
          },
          orderBy: {
            startedAt: "desc",
          },
        },
      },
    });

    if (!homework) {
      return NextResponse.json(
        { success: false, error: "Homework not found" },
        { status: 404 }
      );
    }

    // Self, own child, or centre staff (tutors their own if the centre says so); else as if there were none.
    if (!(await canReadStudent(user, homework.studentId))) {
      return NextResponse.json({ success: false, error: "Homework not found" }, { status: 404 });
    }

    return NextResponse.json({
      success: true,
      data: homework,
    });
  } catch (error) {
    console.error("Error fetching homework:", error);
    return NextResponse.json(
      { success: false, error: "Failed to fetch homework" },
      { status: 500 }
    );
  }
}

// PATCH /api/v1/homework/:id - Update homework assignment
export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await auth();

  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { user } = session;
  const { id: homeworkId } = await params;

  // Centre staff who set and mark homework (lib/rbac.ts)
  if (!hasPermission(session, Permissions.HOMEWORK_MANAGE)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  try {
    const body = await request.json();
    const { dueDate, status, totalScore, feedback } = body;

    if (status !== undefined && !Object.values(HomeworkStatus).includes(status)) {
      return NextResponse.json(
        { success: false, error: "Invalid status" },
        { status: 400 }
      );
    }

    if (
      totalScore !== undefined &&
      (typeof totalScore !== "number" || !Number.isFinite(totalScore) || totalScore < 0)
    ) {
      return NextResponse.json(
        { success: false, error: "totalScore must be a non-negative number" },
        { status: 400 }
      );
    }

    const parsedDueDate = dueDate !== undefined ? new Date(dueDate) : undefined;
    if (parsedDueDate && isNaN(parsedDueDate.getTime())) {
      return NextResponse.json(
        { success: false, error: "dueDate must be a valid date" },
        { status: 400 }
      );
    }

    // Get existing homework
    const existing = await prisma.homeworkAssignment.findUnique({
      where: { id: homeworkId },
      include: {
        student: {
          select: {
            centerId: true,
          },
        },
        exercise: {
          select: {
            maxScore: true,
          },
        },
      },
    });

    if (!existing) {
      return NextResponse.json(
        { success: false, error: "Homework not found" },
        { status: 404 }
      );
    }

    // Verify center access
    if (
      user.role !== "SUPER_ADMIN" &&
      (!user.centerId || existing.student.centerId !== user.centerId) // no centre: fail closed
    ) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    // AUD-security-9 (C-L7): a score can't pass the homework's maximum (a percentage over 100 would inflate the XP), and
    // feedback is text. Legacy rows have totalMaxScore 0, so fall back to the exercise's maxScore.
    const maxScore =
      existing.totalMaxScore > 0 ? existing.totalMaxScore : existing.exercise.maxScore;
    if (totalScore !== undefined && maxScore > 0 && totalScore > maxScore) {
      return NextResponse.json({ success: false, error: `totalScore can be at most ${maxScore}` }, { status: 400 });
    }
    if (feedback !== undefined && feedback !== null && (typeof feedback !== "string" || feedback.length > MAX_FEEDBACK_CHARS)) {
      return NextResponse.json({ success: false, error: `Feedback is text of at most ${MAX_FEEDBACK_CHARS} characters` }, { status: 400 });
    }

    // WF-11: grading checks the owner (a flagged item is the assessor's) and that nobody else holds it with a draft.
    const grading = status === "GRADED" || totalScore !== undefined;
    if (grading && existing.student.centerId) {
      const block = await markBlock(user, "HOMEWORK", homeworkId, existing.student.centerId);
      if (block) return NextResponse.json({ success: false, error: block.error }, { status: block.status });
    }

    // Build update data
    const updateData: Prisma.HomeworkAssignmentUncheckedUpdateInput = {};

    if (parsedDueDate) updateData.dueDate = parsedDueDate;
    if (feedback !== undefined) updateData.feedback = feedback;

    // Status updates
    if (status !== undefined) {
      updateData.status = status;

      if (status === "GRADED" && totalScore !== undefined) {
        updateData.totalScore = totalScore;
        updateData.gradedAt = new Date();
        updateData.gradedById = user.id;
      }
    }

    // Award XP only on the first transition to GRADED, and only when the
    // homework has a real max score (avoids divide-by-zero XP inflation).
    const shouldAwardXp =
      status === "GRADED" &&
      totalScore !== undefined &&
      existing.status !== "GRADED" &&
      maxScore > 0;

    const homework = await prisma.$transaction(async (tx) => {
      const updated = await tx.homeworkAssignment.update({
        where: { id: homeworkId },
        data: updateData,
        include: {
          student: {
            select: {
              id: true,
              name: true,
              email: true,
            },
          },
          course: {
            select: {
              id: true,
              title: true,
              slug: true,
            },
          },
          assignedBy: {
            select: {
              id: true,
              name: true,
              role: true,
            },
          },
          exercise: {
            select: {
              id: true,
              title: true,
              exerciseType: true,
              maxScore: true,
            },
          },
        },
      });

      if (shouldAwardXp) {
        const xpToAward = homeworkXp((totalScore / maxScore) * 100);
        if (xpToAward > 0) {
          await awardXP(existing.studentId, xpToAward, `Homework graded: ${updated.exercise.title}`, "HOMEWORK_SUBMISSION", tx, updated.id);
        }
      }

      return updated;
    });
    if (status === "GRADED") await releaseClaim("HOMEWORK", homeworkId);
    await auditUpdate(user.id, user.name ?? "", user.role as Role, "HomeworkAssignment", homeworkId,
      { status: existing.status, totalScore: existing.totalScore },
      { status: homework.status, totalScore: homework.totalScore },
      existing.student.centerId ?? "PLATFORM", clientIp(request));

    return NextResponse.json({
      success: true,
      data: homework,
    });
  } catch (error) {
    console.error("Error updating homework:", error);
    return NextResponse.json(
      { success: false, error: "Failed to update homework" },
      { status: 500 }
    );
  }
}
