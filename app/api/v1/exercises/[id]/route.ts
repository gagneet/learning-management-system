// @featuretrace:exercise-ownership — Exercise details, only for centres allowed to use the exercise; answer keys stripped for students/parents.
// Layer: router
// Data flow: GET /api/v1/exercises/[id] → canUseExercise → publicQuestions (centre-scoped)
// Related: lib/exercises.ts
// Tests: tests/api/exercise-ownership.test.ts
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/auth";
import { canUseExercise, EXERCISE_OWNER_SELECT, publicQuestions } from "@/lib/exercises";

// GET /api/v1/exercises/:id - Get exercise details
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await auth();

  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { user } = session;
  const { id: exerciseId } = await params;

  try {
    const exercise = await prisma.exercise.findUnique({
      where: { id: exerciseId },
      include: {
        ...EXERCISE_OWNER_SELECT,
        ageLesson: { select: { id: true, title: true, centreId: true, subject: true, lessonNumber: true } },
      },
    });

    if (!exercise) {
      return NextResponse.json(
        { success: false, error: "Exercise not found" },
        { status: 404 }
      );
    }

    if (!canUseExercise(user, exercise)) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    // Students and parents should not see expected answers
    if (["STUDENT", "PARENT"].includes(user.role)) {
      const { expectedAnswers: _key, ...exerciseWithoutAnswers } = exercise;
      // Answer keys can also live inside questions (e.g. correctIndex): strip those too.
      return NextResponse.json({
        success: true,
        data: { ...exerciseWithoutAnswers, questions: publicQuestions(exercise.questions) },
      });
    }

    return NextResponse.json({
      success: true,
      data: exercise,
    });
  } catch (error) {
    console.error("Error fetching exercise:", error);
    return NextResponse.json(
      { success: false, error: "Failed to fetch exercise" },
      { status: 500 }
    );
  }
}
