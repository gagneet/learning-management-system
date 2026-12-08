// @featuretrace:session-end — WF-3a: "End session for [student]" from the tutor console's focus panel.
// Layer: router
// Data flow: POST → endForStudent → StudentSessionEnrollment.endedAt, endedById; open help closed; AuditLog (centre-scoped)
// Related: lib/tutoring/session-end.ts
//          components/tutoring/TutorConsole.tsx
// Tests: tests/api/session-end.test.ts
import { NextRequest, NextResponse } from "next/server";
import type { Role } from "@prisma/client";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { auditUpdate } from "@/lib/audit";
import { clientIp } from "@/lib/request-ip";
import { endForStudent } from "@/lib/tutoring/session-end";

/** Who may end a student's part of a session: its tutor, or a centre leader of its centre (as for ending the whole session). */
const LEADERS: readonly Role[] = ["CENTER_SUPERVISOR", "CENTER_ADMIN", "SUPER_ADMIN"];

const bad = (error: string, status: number): NextResponse => NextResponse.json({ error }, { status });

export async function POST(request: NextRequest, { params }: { params: Promise<{ sessionId: string; studentId: string }> }) {
  const session = await auth();
  if (!session) return bad("Unauthorized", 401);
  const { user } = session;
  if (user.role !== "TEACHER" && !LEADERS.includes(user.role as Role)) return bad("Forbidden", 403);

  const { sessionId, studentId } = await params;
  const s = await prisma.session.findUnique({ where: { id: sessionId }, select: { id: true, tutorId: true, centreId: true, status: true } });
  if (!s) return bad("Session not found", 404);
  if (user.role !== "SUPER_ADMIN" && s.centreId !== user.centerId) return bad("Forbidden", 403);
  if (user.role === "TEACHER" && s.tutorId !== user.id) return bad("Forbidden", 403);

  const enrolment = await prisma.studentSessionEnrollment.findUnique({
    where: { sessionId_studentId: { sessionId, studentId } },
    select: { id: true, sessionId: true, studentId: true, endedAt: true },
  });
  if (!enrolment) return bad("That student is not in this session", 404);
  if (s.status !== "LIVE") return bad("The session is not running", 409);
  if (enrolment.endedAt) return bad("The session has already ended for this student", 409);

  const endedAt = await endForStudent(enrolment, user.id);
  if (!endedAt) return bad("The session has already ended for this student", 409);

  await auditUpdate(
    user.id,
    user.name || user.email || "Unknown",
    user.role as Role,
    "StudentSessionEnrollment",
    enrolment.id,
    { endedAt: null },
    { endedAt, endedById: user.id },
    s.centreId,
    clientIp(request),
  );
  return NextResponse.json({ enrollmentId: enrolment.id, endedAt });
}
