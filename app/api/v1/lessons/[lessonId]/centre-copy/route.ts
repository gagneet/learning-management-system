// @featuretrace:lesson-plans — LP-5: Copy to my centre (POST, a platform lesson) and Use the platform version (DELETE, the centre's copy).
// Layer: router
// Data flow: auth() (leader) → editorCentre (session centre only) → copyLessonToCentre / removeCentreLesson → audit (centre-scoped)
// Related: lib/curriculum/centre-lessons-db.ts
//          app/admin/assessments/[levelId]/lessons/[lessonId]/page.tsx
// Tests: tests/api/centre-lessons-routes.test.ts
import { NextResponse } from "next/server";
import type { Role } from "@prisma/client";
import { auth } from "@/lib/auth";
import { auditCreate, auditDelete } from "@/lib/audit";
import { clientIp } from "@/lib/request-ip";
import { copyLessonToCentre, editorCentre, removeCentreLesson } from "@/lib/curriculum/centre-lessons-db";

type Ctx = { params: Promise<{ lessonId: string }> };

// POST /api/v1/lessons/:lessonId/centre-copy — copy a platform lesson (plan and Quick Check) to the caller's centre
export async function POST(request: Request, { params }: Ctx) {
  const session = await auth();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const centreId = editorCentre(session);
  if (!centreId) return NextResponse.json({ error: "Only a supervisor or centre admin can copy a lesson to the centre" }, { status: 403 });

  const { lessonId } = await params;
  const r = await copyLessonToCentre(lessonId, centreId);
  if (r.status === 404) return NextResponse.json({ error: "Platform lesson not found" }, { status: 404 });
  if (r.status === 409) return NextResponse.json({ error: "Your centre already has its own copy of this lesson", lessonId: r.lessonId }, { status: 409 });

  const u = session.user;
  await auditCreate(u.id, u.name ?? "", u.role as Role, "AgeAssessmentLesson", r.lessonId, { action: "COPY_TO_CENTRE", copiedFrom: lessonId, title: r.title, centreId }, centreId, clientIp(request));
  return NextResponse.json({ lessonId: r.lessonId }, { status: 201 });
}

// DELETE /api/v1/lessons/:lessonId/centre-copy — take the centre's own lesson out of use (the platform version is used again)
export async function DELETE(request: Request, { params }: Ctx) {
  const session = await auth();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const centreId = editorCentre(session);
  if (!centreId) return NextResponse.json({ error: "Only a supervisor or centre admin can change the centre's lessons" }, { status: 403 });

  const { lessonId } = await params;
  const r = await removeCentreLesson(lessonId, centreId);
  if (r.status === 404) return NextResponse.json({ error: "Your centre has no such lesson" }, { status: 404 });

  const u = session.user;
  await auditDelete(u.id, u.name ?? "", u.role as Role, "AgeAssessmentLesson", lessonId, { action: "USE_PLATFORM_VERSION", isActive: true, platformId: r.platformId }, centreId, clientIp(request));
  return NextResponse.json({ platformId: r.platformId });
}
