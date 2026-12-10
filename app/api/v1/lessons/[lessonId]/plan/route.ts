// @featuretrace:lesson-plans — LP-5: save the centre's own lesson (title, plan, Quick Check wording), validated on the server.
// Layer: router
// Data flow: auth() (leader) → editorCentre (session centre only) → parseCentreLessonInput (parseLessonPlan) → saveCentreLesson → audit (centre-scoped)
// Related: lib/curriculum/centre-lessons.ts
//          lib/curriculum/centre-lessons-db.ts
//          components/curriculum/LessonPlanEditor.tsx
// Tests: tests/api/centre-lessons-routes.test.ts
import { NextResponse } from "next/server";
import type { Role } from "@prisma/client";
import { auth } from "@/lib/auth";
import { auditUpdate } from "@/lib/audit";
import { clientIp } from "@/lib/request-ip";
import { parseCentreLessonInput } from "@/lib/curriculum/centre-lessons";
import { editorCentre, ownLesson, saveCentreLesson } from "@/lib/curriculum/centre-lessons-db";

// PUT /api/v1/lessons/:lessonId/plan — body { title, plan, quickCheck? }; 400 { errors: string[] } names every field at fault
export async function PUT(request: Request, { params }: { params: Promise<{ lessonId: string }> }) {
  const session = await auth();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const centreId = editorCentre(session);
  if (!centreId) return NextResponse.json({ error: "Only a supervisor or centre admin can edit the centre's lessons" }, { status: 403 });

  const { lessonId } = await params;
  const row = await ownLesson(lessonId, centreId);
  if (!row) return NextResponse.json({ error: "Your centre has no such lesson. Copy it to your centre first." }, { status: 404 });

  const body: unknown = await request.json().catch(() => null);
  const parsed = parseCentreLessonInput(body, row.estimatedMinutes);
  if (!parsed.ok) return NextResponse.json({ error: "Check the highlighted fields", errors: parsed.errors }, { status: 400 });

  const r = await saveCentreLesson(lessonId, centreId, parsed.input);
  if (r.status === 404) return NextResponse.json({ error: "Your centre has no such lesson" }, { status: 404 });
  if (r.status === 400) return NextResponse.json({ error: "Check the highlighted fields", errors: r.errors }, { status: 400 });

  const u = session.user;
  await auditUpdate(u.id, u.name ?? "", u.role as Role, "AgeAssessmentLesson", lessonId, r.before, { action: "EDIT_PLAN", ...r.after }, centreId, clientIp(request));
  return NextResponse.json({ lessonId, title: parsed.input.title });
}
