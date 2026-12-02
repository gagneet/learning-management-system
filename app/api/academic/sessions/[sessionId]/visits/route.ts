// @featuretrace:tutoring-console — Records that the tutor went to a student (opening focus mode); feeds "minutes since visit".
// Layer: router
// Data flow: TutorConsole focus → POST /api/academic/sessions/[sessionId]/visits → recordWork(TUTOR_VISIT) (centre-scoped)
// Related: lib/tutoring/console.ts
//          lib/tutoring/work-record.ts
// Tests: tests/api/tutoring-console.test.ts
import { clientIp } from "@/lib/request-ip";
import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { auditCreate } from "@/lib/audit";
import type { Role } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { canRunConsole } from "@/lib/tutoring/console";
import { recordWork } from "@/lib/tutoring/work-record";

export async function POST(request: NextRequest, { params }: { params: Promise<{ sessionId: string }> }) {
  const session = await auth();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { user } = session;
  const { sessionId } = await params;

  const body = (await request.json().catch(() => ({}))) as { enrollmentId?: unknown };
  if (typeof body.enrollmentId !== "string" || !body.enrollmentId) {
    return NextResponse.json({ error: "enrollmentId is required" }, { status: 400 });
  }

  const s = await prisma.session.findUnique({ where: { id: sessionId }, select: { id: true, tutorId: true, centreId: true } });
  // Not the caller's session → indistinguishable from missing.
  if (!s || !canRunConsole(user, s)) return NextResponse.json({ error: "Session not found" }, { status: 404 });
  const enrolment = await prisma.studentSessionEnrollment.findUnique({
    where: { id: body.enrollmentId },
    select: { id: true, sessionId: true },
  });
  if (!enrolment || enrolment.sessionId !== s.id) return NextResponse.json({ error: "Student not in this session" }, { status: 404 });

  await recordWork(prisma, { enrollmentId: enrolment.id, type: "TUTOR_VISIT", details: { tutorId: user.id } });
  await auditCreate(user.id, user.name ?? "", user.role as Role, "TutorVisit", enrolment.id, { sessionId: s.id }, s.centreId, clientIp(request));
  return NextResponse.json({ recorded: true }, { status: 201 });
}
