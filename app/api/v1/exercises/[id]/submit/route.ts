// @featuretrace:tutoring-work-record — Submit and auto-grade an attempt; in a session the result is added to the work record.
// Layer: router
// Data flow: student exercise player → POST /api/v1/exercises/[id]/submit → gradeAnswers → recordWork(EXERCISE_SUBMIT) only while studentCanWork (centre-scoped)
// Related: lib/tutoring/work-record.ts
// Table: ExerciseAttempt, ActivityLog
// Tests: tests/api/tutoring-work-record.test.ts
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/auth";
import { recordWork } from "@/lib/tutoring/work-record";
import { AUTO_GRADABLE_TYPES, gradeAnswers } from "@/lib/exercises";
import { studentCanWork } from "@/lib/tutoring/session-end";

/** C-L11: more answers than any exercise has questions is not a real hand-in. */
const MAX_ANSWERS = 500;

// POST /api/v1/exercises/:id/submit - Submit an exercise attempt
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

  // Only students can submit exercises (or admins for testing)
  if (!["STUDENT", "SUPER_ADMIN", "CENTER_ADMIN"].includes(user.role)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  try {
    const body = await request.json();
    const { attemptId, answers, timeSpent, questionTimes } = body;

    // Validation
    if (!attemptId || !answers || !Array.isArray(answers)) {
      return NextResponse.json(
        {
          success: false,
          error: "attemptId and answers array are required",
        },
        { status: 400 }
      );
    }
    if (answers.length > MAX_ANSWERS) {
      return NextResponse.json({ success: false, error: `At most ${MAX_ANSWERS} answers` }, { status: 400 });
    }
    if (timeSpent !== undefined && !(typeof timeSpent === "number" && Number.isFinite(timeSpent) && timeSpent >= 0)) {
      return NextResponse.json({ success: false, error: "timeSpent must be a number of seconds, 0 or more" }, { status: 400 });
    }
    if (questionTimes !== undefined && !(Array.isArray(questionTimes) && questionTimes.length <= MAX_ANSWERS)) {
      return NextResponse.json({ success: false, error: "questionTimes must be a list" }, { status: 400 });
    }

    // Get the attempt
    const attempt = await prisma.exerciseAttempt.findUnique({
      where: { id: attemptId },
      include: {
        exercise: {
          select: {
            id: true,
            title: true,
            exerciseType: true,
            expectedAnswers: true,
            maxScore: true,
          },
        },
        sessionEnrollment: { select: { endedAt: true, session: { select: { status: true } } } },
      },
    });

    if (!attempt) {
      return NextResponse.json(
        { success: false, error: "Attempt not found" },
        { status: 404 }
      );
    }

    // Verify ownership
    if (attempt.studentId !== user.id && user.role !== "SUPER_ADMIN") {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    // Verify attempt is in progress
    if (attempt.status !== "IN_PROGRESS") {
      return NextResponse.json(
        {
          success: false,
          error: "Attempt is not in progress",
        },
        { status: 400 }
      );
    }

    // Verify exercise ID matches
    if (attempt.exerciseId !== exerciseId) {
      return NextResponse.json(
        {
          success: false,
          error: "Exercise ID mismatch",
        },
        { status: 400 }
      );
    }

    // Auto-gradable only when the exercise actually carries an answer key
    const isAutoGradable =
      AUTO_GRADABLE_TYPES.includes(attempt.exercise.exerciseType) &&
      Array.isArray(attempt.exercise.expectedAnswers) &&
      attempt.exercise.expectedAnswers.length > 0;

    const score = isAutoGradable
      ? gradeAnswers(attempt.exercise.exerciseType, attempt.exercise.expectedAnswers, answers, attempt.exercise.maxScore)
      : 0;
    const status: "AUTO_GRADED" | "SUBMITTED" = isAutoGradable ? "AUTO_GRADED" : "SUBMITTED";

    const percentageScore =
      isAutoGradable && attempt.exercise.maxScore > 0 ? (score / attempt.exercise.maxScore) * 100 : null;
    // No XP per exercise attempt (Phase 6 rewards): XP comes from mastery events only (lesson marked ≥ 80 %,
    // homework set to standard, goal reached, promotion passed). Re-attempts are welcome practice.

    await prisma.$transaction(async (tx) => {
      // Conditional flip: a concurrent submit of the same attempt matches 0 rows.
      const { count } = await tx.exerciseAttempt.updateMany({
        where: { id: attemptId, status: "IN_PROGRESS" },
        data: {
          answers,
          score: isAutoGradable ? score : null,
          status,
          autoGraded: isAutoGradable,
          timeSpent: timeSpent ?? 0,
          questionTimes: questionTimes ?? undefined,
          submittedAt: new Date(),
        },
      });
      if (count !== 1) throw new AlreadySubmittedError();

      // AUD-security-7: the attempt is saved, but a session that ended for the student keeps its work record and plan.
      const inSession = attempt.sessionEnrollment && studentCanWork(attempt.sessionEnrollment.session, attempt.sessionEnrollment.endedAt);
      if (attempt.sessionEnrollmentId && inSession) {
        await recordWork(tx, {
          enrollmentId: attempt.sessionEnrollmentId,
          type: "EXERCISE_SUBMIT",
          activityId: attempt.exerciseId,
          details: { attemptId, score: isAutoGradable ? score : null, maxScore: attempt.exercise.maxScore },
        });
        await tx.sessionPlanItem.updateMany({
          where: {
            enrollmentId: attempt.sessionEnrollmentId,
            exerciseId: attempt.exerciseId,
            kind: "COMPUTER",
            status: { in: ["TODO", "IN_PROGRESS"] },
          },
          data: { status: "DONE", completedAt: new Date() },
        });
      }

      if (attempt.homeworkAssignmentId) {
        const homeworkId = attempt.homeworkAssignmentId;
        await tx.homeworkExercise.updateMany({
          where: { homeworkId, exerciseId: attempt.exerciseId },
          data: { isCompleted: true, score: isAutoGradable ? score : null },
        });
        // Submitted once every exercise is done: junction rows when present,
        // otherwise the legacy single exercise is the one just submitted.
        const [junctionTotal, junctionOpen] = await Promise.all([
          tx.homeworkExercise.count({ where: { homeworkId } }),
          tx.homeworkExercise.count({ where: { homeworkId, isCompleted: false } }),
        ]);
        if (junctionTotal === 0 || junctionOpen === 0) {
          await tx.homeworkAssignment.updateMany({
            where: { id: homeworkId, status: { in: ["NOT_STARTED", "IN_PROGRESS"] } },
            data: { status: "SUBMITTED", submittedAt: new Date() },
          });
        }
      }
    });

    const updatedAttempt = await prisma.exerciseAttempt.findUnique({
      where: { id: attemptId },
      include: { exercise: { select: { id: true, title: true, exerciseType: true, maxScore: true } } },
    });

    return NextResponse.json({
      success: true,
      data: {
        attempt: updatedAttempt,
        autoGraded: isAutoGradable,
        score: isAutoGradable ? score : null,
        maxScore: attempt.exercise.maxScore,
        percentageScore,
      },
    });
  } catch (error) {
    if (error instanceof AlreadySubmittedError) {
      return NextResponse.json({ success: false, error: "Attempt is not in progress" }, { status: 409 });
    }
    console.error("Error submitting exercise:", error);
    return NextResponse.json(
      { success: false, error: "Failed to submit exercise" },
      { status: 500 }
    );
  }
}

class AlreadySubmittedError extends Error {}
