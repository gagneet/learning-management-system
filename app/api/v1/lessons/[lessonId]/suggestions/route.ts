// @featuretrace:lesson-plans — LP-5c: a tutor sends a suggested change to a lesson; it waits in Approvals for a leader.
// Layer: router
// Data flow: auth() (tutor) → suggestableLesson (platform or own centre) → parseCentreLessonInput → ApprovalRequest LESSON_SUGGESTION (centreId from the session) → audit → notifySuggestionArrived (deciders in the same centre) (centre-scoped)
// Related: lib/curriculum/lesson-suggestions.ts
//          app/dashboard/tutor/lessons/[lessonId]/suggest/page.tsx
// Tests: tests/api/lesson-suggestions.test.ts
import { NextResponse } from "next/server";
import type { Prisma, Role } from "@prisma/client";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { auditCreate } from "@/lib/audit";
import { clientIp } from "@/lib/request-ip";
import { parseCentreLessonInput } from "@/lib/curriculum/centre-lessons";
import { notifySuggestionArrived, parseNote, SUGGESTERS, SUGGESTION_DAYS, suggestableLesson } from "@/lib/curriculum/lesson-suggestions";

// POST /api/v1/lessons/:lessonId/suggestions — body { title, plan, quickCheck?, note? }
export async function POST(request: Request, { params }: { params: Promise<{ lessonId: string }> }) {
  const session = await auth();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const u = session.user;
  const centreId = u.centerId ?? null;
  if (!SUGGESTERS.has(u.role) || !centreId) return NextResponse.json({ error: "Only a tutor can suggest a change; leaders edit the lesson" }, { status: 403 });

  const { lessonId } = await params;
  const lesson = await suggestableLesson(lessonId, centreId);
  if (!lesson) return NextResponse.json({ error: "Lesson not found" }, { status: 404 });

  // AUD-security-9 (A-L10): one waiting suggestion per tutor per lesson, so leaders aren't flooded with notices.
  const waiting = await prisma.approvalRequest.count({
    where: { type: "LESSON_SUGGESTION", status: "PENDING", requestedById: u.id, resourceId: lesson.id, centreId, expiresAt: { gt: new Date() } },
  });
  if (waiting > 0) {
    return NextResponse.json({ error: "You already have a suggestion for this lesson waiting for a decision" }, { status: 409 });
  }

  const body: unknown = await request.json().catch(() => null);
  const parsed = parseCentreLessonInput(body, lesson.estimatedMinutes);
  const note = parseNote((body as { note?: unknown } | null)?.note);
  if (!parsed.ok || !note.ok) {
    const errors = [...(parsed.ok ? [] : parsed.errors), ...(note.ok ? [] : [note.error])];
    return NextResponse.json({ error: "Check the highlighted fields", errors }, { status: 400 });
  }

  const metadata = {
    lessonTitle: lesson.title,
    title: parsed.input.title,
    plan: parsed.input.plan,
    ...(parsed.input.quickCheck && { quickCheck: parsed.input.quickCheck }),
    ...(note.note && { note: note.note }),
  } as unknown as Prisma.InputJsonObject;
  const approval = await prisma.approvalRequest.create({
    data: {
      type: "LESSON_SUGGESTION",
      requestedById: u.id,
      requestedByName: u.name ?? u.email ?? "Tutor",
      resourceType: "AgeAssessmentLesson",
      resourceId: lesson.id,
      metadata,
      centreId,
      expiresAt: new Date(Date.now() + SUGGESTION_DAYS * 86_400_000),
    },
    select: { id: true },
  });
  await auditCreate(u.id, u.name ?? "", u.role as Role, "ApprovalRequest", approval.id, { type: "LESSON_SUGGESTION", lessonId: lesson.id, title: parsed.input.title }, centreId, clientIp(request));
  await notifySuggestionArrived({ approvalId: approval.id, centreId, tutorId: u.id, tutorName: u.name ?? u.email ?? "A tutor", lessonTitle: lesson.title });
  return NextResponse.json({ approvalId: approval.id }, { status: 201 });
}
