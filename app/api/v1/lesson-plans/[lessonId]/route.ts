// @featuretrace:lesson-plans — The lesson plan for staff: the lesson the caller's centre uses (its own copy wins) and its plan.
// Layer: router
// Data flow: auth() (staff) → AgeAssessmentLesson by id (own centre or platform) → effectivePlanLessons → { lessonId, title, stepCode, plan, passage } (centre-scoped)
// Related: lib/curriculum/lesson-plan-db.ts
//          components/curriculum/LessonPlanButton.tsx
// Tests: tests/api/lesson-plan-view.test.ts
import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { lessonPlanOf, passageOf } from "@/lib/curriculum/lesson-plan";
import { effectivePlanLessons, PLAN_LESSON_SELECT } from "@/lib/curriculum/lesson-plan-db";

/** Staff who teach or lead teaching; the plan holds answers, so students, parents and finance never get it. */
const PLAN_READERS = new Set(["TEACHER", "ASSESSOR", "CENTER_SUPERVISOR", "CENTER_ADMIN", "SUPER_ADMIN"]);

// GET /api/v1/lesson-plans/:lessonId
export async function GET(_request: Request, { params }: { params: Promise<{ lessonId: string }> }) {
  const session = await auth();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (!PLAN_READERS.has(session.user.role)) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const { lessonId } = await params;
  const centreId = session.user.centerId ?? null;
  const row = await prisma.ageAssessmentLesson.findUnique({ where: { id: lessonId }, select: PLAN_LESSON_SELECT });
  if (!row || (row.centreId !== null && row.centreId !== centreId && session.user.role !== "SUPER_ADMIN")) {
    return NextResponse.json({ error: "Lesson not found" }, { status: 404 });
  }

  const [found] = row.centreId === null ? await effectivePlanLessons([row], centreId) : [{ lesson: row, stepCode: row.skillStep?.code ?? null, plan: lessonPlanOf(row) }];
  if (!found?.plan) return NextResponse.json({ error: "This lesson has no plan" }, { status: 404 });
  return NextResponse.json({ lessonId: found.lesson.id, title: found.lesson.title, stepCode: found.stepCode, plan: found.plan, passage: passageOf(found.plan) });
}
