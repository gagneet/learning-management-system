// @featuretrace:lesson-plans — The online lesson for the student: its plan (studentView only), the Try one check, and what is noted on the plan item.
// Layer: router
// Data flow: auth() (student) → loadStudentLesson (own level or own plan item, own centre) → studentView / checkTry → recordWork(LESSON_OPENED | LESSON_TRY_DONE) (centre-scoped)
// Related: lib/curriculum/student-lesson-db.ts
//          lib/curriculum/student-lesson.ts
//          lib/tutoring/work-record.ts
//          app/dashboard/student/lessons/[lessonId]/StudentLessonClient.tsx
// Tests: tests/api/student-lesson-route.test.ts
import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { preventCentreIdInjection } from "@/lib/tenancy";
import { tenancyErrorResponse } from "@/lib/academic/route-helpers";
import { studentView } from "@/lib/curriculum/lesson-plan";
import { checkTry, tryItem } from "@/lib/curriculum/student-lesson";
import { loadStudentLesson } from "@/lib/curriculum/student-lesson-db";
import { recordWork } from "@/lib/tutoring/work-record";
import { ENDED_FOR_STUDENT } from "@/lib/tutoring/session-end";

type Ctx = { params: Promise<{ lessonId: string }> };
const bad = (error: string, status = 400): NextResponse => NextResponse.json({ error }, { status });

type Student = { user: { id: string; centerId: string | null | undefined }; error?: undefined } | { error: NextResponse; user?: undefined };

async function student(): Promise<Student> {
  const session = await auth();
  if (!session) return { error: bad("Unauthorized", 401) };
  if (session.user.role !== "STUDENT") return { error: bad("Forbidden", 403) };
  return { user: session.user };
}

// GET /api/v1/student-lessons/:lessonId?item=<planItemId>&revealed=1: the lesson as the student sees it.
export async function GET(request: NextRequest, { params }: Ctx): Promise<NextResponse> {
  const me = await student();
  if (me.error) return me.error;
  const { lessonId } = await params;
  const q = request.nextUrl.searchParams;
  const found = await loadStudentLesson(me.user, lessonId, q.get("item"));
  if (!found?.plan) return bad("Lesson not found", 404);
  // Worked answers only once the student asks to see them; never the support note or practice answers.
  return NextResponse.json({ lessonId: found.lesson.id, title: found.lesson.title, plan: studentView(found.plan, q.get("revealed") === "1") });
}

// POST /api/v1/student-lessons/:lessonId
//   { event: "OPENED", planItemId }                         → noted on the plan item
//   { event: "TRY", answer, wrongSoFar, planItemId? }       → { correct, hint, shown, recorded }
export async function POST(request: NextRequest, { params }: Ctx): Promise<NextResponse> {
  const me = await student();
  if (me.error) return me.error;

  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
    preventCentreIdInjection(body);
  } catch (error) {
    return tenancyErrorResponse(error) ?? bad("Invalid JSON");
  }
  const { event, planItemId, answer, wrongSoFar } = body;
  if (event !== "OPENED" && event !== "TRY") return bad("event must be OPENED or TRY");
  if (planItemId !== undefined && typeof planItemId !== "string") return bad("Invalid planItemId");
  if (event === "OPENED" && !planItemId) return bad("planItemId is required");
  if (event === "TRY") {
    if (typeof answer !== "string" || answer.trim() === "" || answer.length > 200) return bad("Write an answer first");
    if (!Number.isInteger(wrongSoFar) || (wrongSoFar as number) < 0) return bad("Invalid wrongSoFar");
  }

  const { lessonId } = await params;
  const found = await loadStudentLesson(me.user, lessonId, planItemId);
  if (!found?.plan) return bad("Lesson not found", 404);
  const item = found.item;

  if (event === "OPENED") {
    if (!item) return bad("Not found", 404);
    if (!item.canWork) return bad(item.ended ? ENDED_FOR_STUDENT : "The session is not running", 409);
    await recordWork(prisma, { enrollmentId: item.enrollmentId, type: "LESSON_OPENED", activityId: item.id, details: { lessonId: found.lesson.id }, clientEventId: `lesson-open:${item.id}` });
    return NextResponse.json({ recorded: true });
  }

  const question = tryItem(found.plan);
  if (!question) return bad("This lesson has no Try one", 404);
  const result = checkTry(question.answer, answer as string, wrongSoFar as number);
  // Reading and trying need no live session; noting it for the tutor does (studentCanWork).
  const finished = result.correct === true || result.shown !== null;
  const recorded =
    finished && item?.canWork
      ? (await recordWork(prisma, { enrollmentId: item.enrollmentId, type: "LESSON_TRY_DONE", activityId: item.id, details: { lessonId: found.lesson.id, correct: result.correct }, clientEventId: `lesson-try:${item.id}` })).recorded
      : false;
  return NextResponse.json({ ...result, recorded });
}
