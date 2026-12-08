// @featuretrace:session-reopen — WF-3c: "Reopen session" / "Reopen for [student]" from the tutor console.
// Layer: router
// Data flow: POST {studentId?} → reopenCheck (closeSettingsFor reopen window; leaders unlimited) → Session COMPLETED → LIVE and/or
//            StudentSessionEnrollment.endedAt cleared; AuditLog (centre-scoped)
// Related: lib/tutoring/session-end.ts
//          lib/tutoring/close-settings.ts
//          components/tutoring/TutorConsole.tsx
// Tests: tests/api/session-reopen.test.ts
import { NextRequest, NextResponse } from "next/server";
import type { Role } from "@prisma/client";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { auditUpdate } from "@/lib/audit";
import { clientIp } from "@/lib/request-ip";
import { closeSettingsFor } from "@/lib/tutoring/close-settings";
import { reopenCheck, sessionReopenTargets } from "@/lib/tutoring/session-end";
import { sessionEnd } from "@/lib/tutoring/my-day";

/** As for ending: the session's tutor, or a centre leader of its centre. A student never reopens themselves (decision 7). */
const LEADERS: readonly Role[] = ["CENTER_SUPERVISOR", "CENTER_ADMIN", "SUPER_ADMIN"];

const bad = (error: string, status: number): NextResponse => NextResponse.json({ error }, { status });

export async function POST(request: NextRequest, { params }: { params: Promise<{ sessionId: string }> }) {
  const session = await auth();
  if (!session) return bad("Unauthorized", 401);
  const { user } = session;
  if (user.role !== "TEACHER" && !LEADERS.includes(user.role as Role)) return bad("Forbidden", 403);

  const body: unknown = await request.json().catch(() => ({}));
  const studentId = (body as { studentId?: unknown } | null)?.studentId;
  if (studentId !== undefined && typeof studentId !== "string") return bad("studentId must be a string", 400);

  const { sessionId } = await params;
  const s = await prisma.session.findUnique({
    where: { id: sessionId },
    select: {
      id: true,
      tutorId: true,
      centreId: true,
      status: true,
      startTime: true,
      endTime: true,
      duration: true,
      studentEnrollments: { select: { id: true, studentId: true, endedAt: true, wrapUpAt: true } },
    },
  });
  if (!s) return bad("Session not found", 404);
  if (user.role !== "SUPER_ADMIN" && s.centreId !== user.centerId) return bad("Forbidden", 403);
  if (user.role === "TEACHER" && s.tutorId !== user.id) return bad("Forbidden", 403);

  // The tutor has the centre's reopen window; a leader has no time limit (default confirmed 2026-12-08).
  const minutes = user.role === "TEACHER" ? (await closeSettingsFor(s.centreId)).reopenMinutes : null;
  const now = new Date();
  const who = [user.id, user.name || user.email || "Unknown", user.role as Role] as const;

  if (studentId !== undefined) {
    const e = s.studentEnrollments.find((x) => x.studentId === studentId);
    if (!e) return bad("That student is not in this session", 404);
    if (s.status !== "LIVE") return bad("The session has ended for everyone: reopen the session", 409);
    const check = reopenCheck(e.endedAt, e.wrapUpAt, minutes, now);
    if (!check.ok) return bad(check.error, 409);
    const { count } = await prisma.studentSessionEnrollment.updateMany({
      where: { id: e.id, endedAt: e.endedAt, wrapUpAt: null },
      data: { endedAt: null, endedById: null },
    });
    if (count !== 1) return bad("This changed meanwhile; reload and try again", 409);
    await auditUpdate(...who, "StudentSessionEnrollment", e.id, { endedAt: e.endedAt }, { endedAt: null }, s.centreId, clientIp(request));
    return NextResponse.json({ reopened: [e.id], until: check.until });
  }

  if (s.status !== "COMPLETED") return bad("The session has not ended", 409);
  const { latest, ids } = sessionReopenTargets(s.studentEnrollments);
  // Nobody left to bring back (all wrapped up) reads as "wrap-up saved".
  const check = reopenCheck(latest, ids.length ? null : latest, minutes, now);
  if (!check.ok) return bad(check.error, 409);

  // Past its planned end, the expiry check (end + 15 min) would close it again at once: the end moves to now.
  const endTime = sessionEnd(s) < now ? now : undefined;
  const reopened = await prisma.$transaction(async (tx) => {
    const { count } = await tx.session.updateMany({ where: { id: s.id, status: "COMPLETED" }, data: { status: "LIVE", ...(endTime && { endTime }) } });
    if (count !== 1) return false;
    await tx.studentSessionEnrollment.updateMany({ where: { id: { in: ids }, endedAt: latest, wrapUpAt: null }, data: { endedAt: null, endedById: null } });
    return true;
  });
  if (!reopened) return bad("This changed meanwhile; reload and try again", 409);

  await auditUpdate(
    ...who,
    "Session",
    s.id,
    { status: "COMPLETED", endTime: s.endTime },
    { status: "LIVE", endTime: endTime ?? s.endTime, reopened: ids },
    s.centreId,
    clientIp(request),
  );
  return NextResponse.json({ reopened: ids, until: check.until });
}
