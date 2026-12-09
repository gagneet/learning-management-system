// @featuretrace:exercise-item-check — Check one answer of an in-progress attempt; returns the verdict only, never the key.
// Layer: router
// Data flow: lesson player Check → POST /api/v1/exercises/[id]/check → checkWithSupport (gradeAnswers) → { correct, explanation?, hint?, shown? }
// Related: lib/exercises.ts
//          components/exercises/ExercisePlayer.tsx
// Table: ExerciseAttempt (firstTry: the first verdict per question; itemSupport: wrong tries and "answer shown" per question, R2-8)
// Tests: tests/api/exercise-grading.test.ts, tests/api/exercise-support.test.ts
import { NextRequest, NextResponse } from "next/server";
import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/auth";
import { checkWithSupport, supportFor, withSupport, type StudentAnswer } from "@/lib/exercises";

const bad = (error: string, status = 400) => NextResponse.json({ success: false, error }, { status });

function toAnswer(value: unknown): StudentAnswer {
  if (!value || typeof value !== "object") return {};
  const { selectedOption, answer } = value as Record<string, unknown>;
  return {
    selectedOption: typeof selectedOption === "number" || typeof selectedOption === "string" ? selectedOption : undefined,
    answer: typeof answer === "string" || typeof answer === "number" ? answer : undefined,
  };
}

// POST /api/v1/exercises/:id/check — grade one item of the caller's in-progress attempt; only the first verdict per question is kept.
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
      firstTry: true,
      itemSupport: true,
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

  // R2-8: a wrong try earns a hint, the last one shows the worked answer; text in a number box is not a try.
  const prior = supportFor(attempt.itemSupport, questionIndex);
  const { gradable, correct, explanation, invalid, wrongTries, hint, shown } = checkWithSupport(attempt.exercise, questionIndex, toAnswer(answer), prior);
  if (invalid) {
    return NextResponse.json({ success: true, data: { questionIndex, gradable, correct: null, explanation: null, invalid: true, wrongTries, hint: null, shown: null } });
  }
  const own = attempt.studentId === user.id;
  // No write for a question whose answer is already shown: checkWithSupport returns the same tries and the same reveal
  // for it every time, so neither side of this comparison moves. Keep that property if checkWithSupport changes.
  const supportChanged = own && gradable && (wrongTries !== (prior?.wrong ?? 0) || (shown !== null) !== (prior?.shown ?? false));
  // WF-3e: keep the first verdict per question, so the tutor sees first-try accuracy beside the final score.
  // ponytail: read-then-write; two checks of the same question at the same instant could both record (the first wins on read).
  const firstTry = Array.isArray(attempt.firstTry) ? (attempt.firstTry as { questionIndex?: unknown }[]) : [];
  // Only the student's own checks count (a super admin previewing does not).
  const firstVerdict = gradable && own && !firstTry.some((f) => f?.questionIndex === questionIndex);
  if (firstVerdict || supportChanged) {
    await prisma.exerciseAttempt.updateMany({
      where: { id: attemptId, status: "IN_PROGRESS" },
      data: {
        ...(firstVerdict ? { firstTry: [...firstTry, { questionIndex, correct }] as Prisma.InputJsonValue } : {}),
        ...(supportChanged
          ? { itemSupport: withSupport(attempt.itemSupport, { questionIndex, wrong: wrongTries, shown: shown !== null }) as unknown as Prisma.InputJsonValue }
          : {}),
      },
    });
  }
  return NextResponse.json({ success: true, data: { questionIndex, gradable, correct, explanation, invalid: false, wrongTries, hint, shown } });
}
