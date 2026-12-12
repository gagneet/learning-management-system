// @featuretrace:tutoring-work-record — Start an exercise attempt; in a session it is added to the work record.
// Layer: router
// Data flow: student exercise player → POST /api/v1/exercises/[id]/start → studentCanWork (409 ENDED_FOR_STUDENT) → ExerciseAttempt + recordWork(EXERCISE_START) (centre-scoped)
// Related: lib/tutoring/work-record.ts
// Table: ExerciseAttempt, ActivityLog
// Tests: tests/api/tutoring-work-record.test.ts
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/auth";
import { recordWork } from "@/lib/tutoring/work-record";
import { canUseExercise, EXERCISE_OWNER_SELECT } from "@/lib/exercises";
import { ENDED_FOR_STUDENT, studentCanWork } from "@/lib/tutoring/session-end";

// POST /api/v1/exercises/:id/start - Start an exercise attempt
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await auth();

  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { user } = session;
  const { id: exerciseId } = await params;

  // Only students can start exercises (or admins for testing)
  if (!["STUDENT", "SUPER_ADMIN", "CENTER_ADMIN"].includes(user.role)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  try {
    const body = await request.json();
    const { sessionEnrollmentId, homeworkAssignmentId } = body;

    // Get exercise details
    const exercise = await prisma.exercise.findUnique({
      where: { id: exerciseId },
      select: {
        id: true,
        maxScore: true,
        isActive: true,
        ...EXERCISE_OWNER_SELECT,
      },
    });

    if (!exercise) {
      return NextResponse.json(
        { success: false, error: "Exercise not found" },
        { status: 404 }
      );
    }

    if (!exercise.isActive) {
      return NextResponse.json(
        { success: false, error: "Exercise is not active" },
        { status: 400 }
      );
    }

    if (!canUseExercise(user, exercise)) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    // Linked enrollment/homework must be the caller's own and must include this exercise
    if (sessionEnrollmentId) {
      const enrollment = await prisma.studentSessionEnrollment.findUnique({
        where: { id: sessionEnrollmentId },
        select: { studentId: true, endedAt: true, session: { select: { status: true } } },
      });
      if (!enrollment || enrollment.studentId !== user.id) {
        return NextResponse.json({ success: false, error: "Invalid sessionEnrollmentId" }, { status: 403 });
      }
      // AUD-security-7: no new work in a session that isn't running or has ended for this student.
      if (!studentCanWork(enrollment.session, enrollment.endedAt)) {
        const error = enrollment.endedAt ? ENDED_FOR_STUDENT : "The session is not running";
        return NextResponse.json({ success: false, error }, { status: 409 });
      }
    }
    if (homeworkAssignmentId) {
      const homework = await prisma.homeworkAssignment.findUnique({
        where: { id: homeworkAssignmentId },
        select: { studentId: true, exerciseId: true, exercises: { select: { exerciseId: true } } },
      });
      const includesExercise =
        homework?.exerciseId === exerciseId || homework?.exercises.some((e) => e.exerciseId === exerciseId);
      if (!homework || homework.studentId !== user.id || !includesExercise) {
        return NextResponse.json({ success: false, error: "Invalid homeworkAssignmentId" }, { status: 403 });
      }
    }

    // Check for existing in-progress attempt
    const existingAttempt = await prisma.exerciseAttempt.findFirst({
      where: {
        studentId: user.id,
        exerciseId,
        status: "IN_PROGRESS",
      },
    });

    if (existingAttempt) {
      return NextResponse.json({
        success: true,
        data: existingAttempt,
        message: "Resuming existing attempt",
      });
    }

    // Create new attempt
    const attempt = await prisma.exerciseAttempt.create({
      data: {
        studentId: user.id,
        exerciseId,
        sessionEnrollmentId,
        homeworkAssignmentId,
        answers: [],
        maxScore: exercise.maxScore,
        status: "IN_PROGRESS",
        startedAt: new Date(),
        autoGraded: false,
      },
      include: {
        exercise: {
          select: {
            id: true,
            title: true,
            exerciseType: true,
            maxScore: true,
            timeLimit: true,
          },
        },
      },
    });

    if (homeworkAssignmentId) {
      await prisma.homeworkAssignment.updateMany({
        where: { id: homeworkAssignmentId, status: "NOT_STARTED" },
        data: { status: "IN_PROGRESS" },
      });
    }

    // In a session: record the work and move the matching computer item of the student's plan along
    if (sessionEnrollmentId) {
      await recordWork(prisma, { enrollmentId: sessionEnrollmentId, type: "EXERCISE_START", activityId: exerciseId, details: { attemptId: attempt.id } });
      await prisma.sessionPlanItem.updateMany({
        where: { enrollmentId: sessionEnrollmentId, exerciseId, kind: "COMPUTER", status: "TODO" },
        data: { status: "IN_PROGRESS", startedAt: new Date() },
      });
    }

    return NextResponse.json(
      {
        success: true,
        data: attempt,
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("Error starting exercise:", error);
    return NextResponse.json(
      { success: false, error: "Failed to start exercise" },
      { status: 500 }
    );
  }
}
