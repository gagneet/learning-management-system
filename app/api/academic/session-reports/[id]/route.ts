// @featuretrace:session-report — WF-3f: a centre leader edits a held report's family note and releases it to the family.
// Layer: router
// Data flow: supervisor reports page → PATCH /api/academic/session-reports/[id] {familyNote?, release?} → SessionReport;
//            release → notifyReleased (Notification + email); AuditLog (centre-scoped)
// Related: lib/tutoring/session-report-db.ts
//          app/dashboard/supervisor/reports/page.tsx
//          components/tutoring/ReportReview.tsx
// Tests: tests/api/session-report.test.ts
import { NextRequest, NextResponse } from "next/server";
import type { Role } from "@prisma/client";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { auditUpdate } from "@/lib/audit";
import { clientIp } from "@/lib/request-ip";
import { REPORT_NOTE_MAX } from "@/lib/tutoring/session-report";
import { notifyReleased } from "@/lib/tutoring/session-report-db";

/** Reviewers: the decision is "held for supervisor review and edit"; centre admins and super admins may too. */
const LEADERS: readonly Role[] = ["CENTER_SUPERVISOR", "CENTER_ADMIN", "SUPER_ADMIN"];

const bad = (error: string, status = 400): NextResponse => NextResponse.json({ error }, { status });

export async function PATCH(request: NextRequest, { params }: { params: Promise<{ id: string }> }): Promise<NextResponse> {
  const session = await auth();
  if (!session) return bad("Unauthorized", 401);
  const { user } = session;
  if (!LEADERS.includes(user.role as Role)) return bad("Forbidden", 403);

  const body: unknown = await request.json().catch(() => null);
  const { familyNote, release } = (body && typeof body === "object" ? body : {}) as Record<string, unknown>;
  if (familyNote !== undefined && familyNote !== null && typeof familyNote !== "string") return bad("familyNote must be text");
  if (typeof familyNote === "string" && familyNote.length > REPORT_NOTE_MAX) return bad(`The note can be at most ${REPORT_NOTE_MAX} characters`);
  if (release !== undefined && release !== true) return bad("release must be true");
  if (familyNote === undefined && release === undefined) return bad("Nothing to change");

  const { id } = await params;
  const report = await prisma.sessionReport.findUnique({ where: { id }, select: { id: true, centreId: true, status: true, familyNote: true } });
  if (!report || (user.role !== "SUPER_ADMIN" && report.centreId !== user.centerId)) return bad("Report not found", 404);
  if (report.status === "RELEASED") return bad("This report has already gone to the family", 409);

  const note = familyNote === undefined ? report.familyNote : typeof familyNote === "string" && familyNote.trim() ? familyNote.trim() : null;
  const now = new Date();
  // Conditional on still held, so two reviewers releasing at once release (and notify) once.
  const { count } = await prisma.sessionReport.updateMany({
    where: { id, status: "AWAITING_REVIEW" },
    data: { familyNote: note, ...(release && { status: "RELEASED", releasedAt: now, releasedById: user.id }) },
  });
  if (count !== 1) return bad("This report has already gone to the family", 409);

  await auditUpdate(
    user.id,
    user.name || user.email || "Unknown",
    user.role as Role,
    "SessionReport",
    id,
    { status: report.status, familyNote: report.familyNote },
    { status: release ? "RELEASED" : report.status, familyNote: note },
    report.centreId,
    clientIp(request),
  );
  if (release) await notifyReleased([id]);
  return NextResponse.json({ id, status: release ? "RELEASED" : report.status, familyNote: note });
}
