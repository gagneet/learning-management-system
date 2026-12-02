// @featuretrace:exercise-item-check — Check one answer of an in-progress attempt; returns the verdict only, never the key.
// Layer: router
// Data flow: lesson player Check → POST /api/v1/exercises/[id]/check → checkOneAnswer (gradeAnswers) → { correct, explanation? }
// Related: lib/exercises.ts
//          components/exercises/ExercisePlayer.tsx
// Table: ExerciseAttempt (read only)
// Tests: tests/api/exercise-grading.test.ts
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/auth";
import { checkOneAnswer, type StudentAnswer } from "@/lib/exercises";

const bad = (error: string, status = 400) => NextResponse.json({ success: false, error }, { status });

function toAnswer(value: unknown): StudentAnswer {
  if (!value || typeof value !== "object") return {};
  const { selectedOption, answer } = value as Record<string, unknown>;
  return {
    selectedOption: typeof selectedOption === "number" || typeof selectedOption === "string" ? selectedOption : undefined,
    answer: typeof answer === "string" || typeof answer === "number" ? answer : undefined,
  };
}

// POST /api/v1/exercises/:id/check — grade one item of the caller's in-progress attempt (nothing is saved).
export async function POST(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { user } = session;
  // Same callers as start/submit.
  if (!["STUDENT", "SUPER_ADMIN", "CENTER_ADMIN"].includes(user.role)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }
  const { id: exerciseId } = await params;

  const body: unknown = await request.json().catch(() => null);
  const { attemptId, questionIndex, answer } = (body ?? {}) as Record<string, unknown>;
  if (typeof attemptId !== "string" || !attemptId) return bad("attemptId is required");
  if (typeof questionIndex !== "number" || !Number.isInteger(questionIndex) || questionIndex < 0) {
    return bad("questionIndex must be a whole number");
  }

  const attempt = await prisma.exerciseAttempt.findUnique({
    where: { id: attemptId },
    select: {
      studentId: true,
      exerciseId: true,
      status: true,
      exercise: { select: { exerciseType: true, questions: true, expectedAnswers: true } },
    },
  });
  if (!attempt) return bad("Attempt not found", 404);
  if (attempt.studentId !== user.id && user.role !== "SUPER_ADMIN") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }
  if (attempt.exerciseId !== exerciseId) return bad("Exercise ID mismatch");
  if (attempt.status !== "IN_PROGRESS") return bad("Attempt is not in progress", 409);
  const count = Array.isArray(attempt.exercise.questions) ? attempt.exercise.questions.length : 0;
  if (questionIndex >= count) return bad("No such question");

  const { gradable, correct, explanation } = checkOneAnswer(attempt.exercise, questionIndex, toAnswer(answer));
  return NextResponse.json({ success: true, data: { questionIndex, gradable, correct, explanation } });
}
