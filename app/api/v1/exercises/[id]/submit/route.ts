import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/auth";
import { awardXP } from "@/lib/gamification-utils";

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
    const autoGradableTypes = ["MULTIPLE_CHOICE", "FILL_IN_BLANK", "NUMERICAL"];
    const isAutoGradable =
      autoGradableTypes.includes(attempt.exercise.exerciseType) &&
      Array.isArray(attempt.exercise.expectedAnswers) &&
      attempt.exercise.expectedAnswers.length > 0;

    let score = 0;
    let status: "AUTO_GRADED" | "SUBMITTED" = "SUBMITTED";

    // Auto-grading logic
    if (isAutoGradable) {
      const expectedAnswers = attempt.exercise.expectedAnswers as any[];

      // Calculate score by comparing answers
      answers.forEach((answer: any, index: number) => {
        const expected = expectedAnswers[index];
        if (!expected) return;

        let isCorrect = false;

        if (attempt.exercise.exerciseType === "MULTIPLE_CHOICE") {
          // Compare selected option
          isCorrect = answer.selectedOption === expected.correctOption;
        } else if (attempt.exercise.exerciseType === "FILL_IN_BLANK") {
          // Compare text answer (case-insensitive, trimmed)
          const studentAnswer = (answer.answer || "").trim().toLowerCase();
          const correctAnswer = (expected.correctAnswer || "")
            .trim()
            .toLowerCase();
          isCorrect = studentAnswer === correctAnswer;
        } else if (attempt.exercise.exerciseType === "NUMERICAL") {
          // Compare numerical answer with tolerance
          const studentAnswer = parseFloat(answer.answer);
          const correctAnswer = parseFloat(expected.correctAnswer);
          const tolerance = expected.tolerance || 0.01;

          if (!isNaN(studentAnswer) && !isNaN(correctAnswer)) {
            isCorrect =
              Math.abs(studentAnswer - correctAnswer) <= tolerance;
          }
        }

        if (isCorrect) {
          score += expected.points || 1;
        }
      });

      status = "AUTO_GRADED";
    }

    const percentageScore =
      isAutoGradable && attempt.exercise.maxScore > 0 ? (score / attempt.exercise.maxScore) * 100 : null;
    const xpToAward =
      percentageScore === null ? 0 : percentageScore >= 90 ? 50 : percentageScore >= 70 ? 30 : percentageScore >= 50 ? 15 : 0;

    await prisma.$transaction(async (tx) => {
      // Conditional flip: a concurrent submit of the same attempt matches 0 rows.
      const { count } = await tx.exerciseAttempt.updateMany({
        where: { id: attemptId, status: "IN_PROGRESS" },
        data: {
          answers,
          score: isAutoGradable ? score : null,
          status,
          autoGraded: isAutoGradable,
          timeSpent: Number.isFinite(timeSpent) ? timeSpent : 0,
          questionTimes: questionTimes ?? undefined,
          submittedAt: new Date(),
        },
      });
      if (count !== 1) throw new AlreadySubmittedError();

      if (attempt.sessionEnrollmentId) {
        await tx.studentSessionActivity.updateMany({
          where: { enrollmentId: attempt.sessionEnrollmentId, exerciseId: attempt.exerciseId, status: "WORKING" },
          data: { status: "COMPLETED", completedAt: new Date(), progressPct: 100 },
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

      if (xpToAward > 0) {
        await awardXP(
          attempt.studentId,
          xpToAward,
          `Completed exercise: ${attempt.exercise.title}`,
          "EXERCISE_COMPLETE",
          tx,
          attemptId
        );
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
