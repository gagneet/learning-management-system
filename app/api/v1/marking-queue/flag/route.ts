// @featuretrace:marking-ownership — OPS-10 POST: a tutor sends their own lesson or homework to the assessor for a second opinion.
// Layer: router
// Data flow: TutorMarkingQueue ("Send to an assessor" ticked) → POST /api/v1/marking-queue/flag → tutorMarkSource (tutor's own,
//            centre from session) → centreHasAssessor → flagForModeration (flagged DRAFT WorkMark) → audit (centre-scoped)
// Related: lib/marking/ownership-db.ts
//          app/api/v1/marking-queue/claim/route.ts
// Tests: tests/api/marking-ownership.test.ts
import { clientIp } from "@/lib/request-ip";
import { NextRequest, NextResponse } from "next/server";
import type { MarkKind, Role } from "@prisma/client";
import { auth } from "@/lib/auth";
import { createAuditLog } from "@/lib/audit";
import { tutorMarkSource } from "@/lib/marking/tutor-load";
import { centreHasAssessor, flagForModeration } from "@/lib/marking/ownership-db";

// Paper is already the assessor's in a centre with one; promotion tests are never the tutor's.
const KINDS: MarkKind[] = ["LESSON", "HOMEWORK"];

export async function POST(request: NextRequest) {
  const session = await auth();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { user } = session;
  // Same gate as the tutor's side of the claim route: only the tutor whose queue holds the item.
  if (user.role !== "TEACHER") return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
  if (!body || typeof body !== "object") return NextResponse.json({ error: "Invalid body" }, { status: 400 });
  // CRITICAL: the centre comes from the session only.
  if ("centreId" in body || "centerId" in body) return NextResponse.json({ error: "centreId cannot be sent" }, { status: 400 });
  const kind = body.kind as MarkKind;
  const itemId = typeof body.itemId === "string" ? body.itemId : "";
  if (!KINDS.includes(kind) || !itemId) return NextResponse.json({ error: "Unknown item" }, { status: 400 });
  const centreId = user.centerId;
  if (!centreId) return NextResponse.json({ error: "Not found" }, { status: 404 });

  const src = await tutorMarkSource(user.id, centreId, kind, itemId);
  if (!src) return NextResponse.json({ error: "Not found" }, { status: 404 });
  if (src.done) return NextResponse.json({ error: "This work has already been marked." }, { status: 409 });
  if (!(await centreHasAssessor(centreId))) {
    return NextResponse.json({ error: "Your centre has no assessor to send it to." }, { status: 409 });
  }

  const result = await flagForModeration({ user: { id: user.id, role: user.role }, centreId, kind, itemId, studentId: src.studentId, submittedAt: src.submittedAt });
  if (!result.ok) {
    return NextResponse.json({ error: result.error, ...(result.markerName && { markerName: result.markerName }) }, { status: result.status });
  }
  await createAuditLog({
    userId: user.id,
    userName: user.name ?? "",
    userRole: user.role as Role,
    action: "UPDATE",
    resourceType: "WorkMark",
    resourceId: `${kind}:${itemId}`,
    afterState: { kind, itemId, moderation: true, flaggedBy: user.id },
    centreId,
    ipAddress: clientIp(request),
  });
  return NextResponse.json({ flagged: true });
}
