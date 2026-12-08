// @featuretrace:marking-ownership — POST: opening an item to mark claims it (an empty draft WorkMark), so the other queue shows "Being marked by …".
// Layer: router
// Data flow: TutorMarkingQueue / AssessorQueue (item opened) → POST /api/v1/marking-queue/claim → tutorMarkSource | findSource → claimItem → audit (centre from session only)
// Related: lib/marking/ownership-db.ts
//          lib/marking/tutor-load.ts
//          lib/marking/load.ts
// Tests: tests/api/marking-ownership.test.ts
import { clientIp } from "@/lib/request-ip";
import { NextRequest, NextResponse } from "next/server";
import type { MarkKind, Role } from "@prisma/client";
import { auth } from "@/lib/auth";
import { hasPermission, Permissions } from "@/lib/rbac";
import { createAuditLog } from "@/lib/audit";
import { findSource } from "@/lib/marking/load";
import { tutorMarkSource } from "@/lib/marking/tutor-load";
import { claimItem } from "@/lib/marking/ownership-db";

const KINDS: MarkKind[] = ["PAPER", "HOMEWORK", "LESSON", "PROMOTION"];

export async function POST(request: NextRequest) {
  const session = await auth();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { user } = session;
  const isTutor = user.role === "TEACHER";
  if (!isTutor && !hasPermission(session, Permissions.MARKING_QUEUE_VIEW)) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
  if (!body || typeof body !== "object") return NextResponse.json({ error: "Invalid body" }, { status: 400 });
  // CRITICAL: the centre comes from the session only.
  if ("centreId" in body || "centerId" in body) return NextResponse.json({ error: "centreId cannot be sent" }, { status: 400 });
  const kind = body.kind as MarkKind;
  const itemId = typeof body.itemId === "string" ? body.itemId : "";
  if (!KINDS.includes(kind) || !itemId) return NextResponse.json({ error: "Unknown item" }, { status: 400 });
  const centreId = user.centerId;
  if (!centreId) return NextResponse.json({ error: "Not found" }, { status: 404 });

  // A tutor may open only what is in their own queue; marking staff, anything waiting in their centre.
  const src = isTutor ? await tutorMarkSource(user.id, centreId, kind, itemId) : await findSource(kind, itemId, centreId);
  if (!src) return NextResponse.json({ error: "Not found" }, { status: 404 });
  if (src.done) return NextResponse.json({ error: "This work has already been marked." }, { status: 409 });

  const result = await claimItem({ user: { id: user.id, role: user.role }, centreId, kind, itemId, studentId: src.studentId, submittedAt: src.submittedAt });
  if (!result.ok) {
    return NextResponse.json({ error: result.error, ...(result.markerName && { markerName: result.markerName }) }, { status: result.status });
  }
  if (result.claimed) {
    await createAuditLog({
      userId: user.id,
      userName: user.name ?? "",
      userRole: user.role as Role,
      action: "UPDATE",
      resourceType: "WorkMark",
      resourceId: `${kind}:${itemId}`,
      afterState: { kind, itemId, claimedBy: user.id },
      centreId,
      ipAddress: clientIp(request),
    });
  }
  return NextResponse.json({ claimed: result.claimed });
}
