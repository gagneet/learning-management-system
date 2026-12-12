// @featuretrace:assessor-queue — POST a rubric mark: save a draft or release it (written through to the student's work).
// Layer: router
// Data flow: rubric panel → POST /api/v1/marking-queue/marks → validateRubricMark (shape) → saveMark (owner + claim check, the work's own rubric,
//            WorkMark + source record) → audit (centre from session only)
// Related: lib/marking/load.ts
//          lib/marking/rubrics.ts
// Tests: tests/api/marking-queue.test.ts
import { clientIp } from "@/lib/request-ip";
import { NextRequest, NextResponse } from "next/server";
import type { MarkKind, Role } from "@prisma/client";
import { auth } from "@/lib/auth";
import { hasPermission, Permissions } from "@/lib/rbac";
import { createAuditLog } from "@/lib/audit";
import { saveMark } from "@/lib/marking/load";
import { rubricFor, validateRubricMark } from "@/lib/marking/rubrics";

const KINDS: MarkKind[] = ["PAPER", "HOMEWORK", "LESSON", "PROMOTION"];

export async function POST(request: NextRequest) {
  const session = await auth();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { user } = session;
  if (!hasPermission(session, Permissions.MARKING_QUEUE_VIEW)) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
  if (!body || typeof body !== "object") return NextResponse.json({ error: "Invalid body" }, { status: 400 });
  // CRITICAL: the centre comes from the session only.
  if ("centreId" in body || "centerId" in body) return NextResponse.json({ error: "centreId cannot be sent" }, { status: 400 });

  const kind = body.kind as MarkKind;
  const itemId = typeof body.itemId === "string" ? body.itemId : "";
  if (!KINDS.includes(kind) || !itemId) return NextResponse.json({ error: "Unknown item" }, { status: 400 });
  const release = body.release === true;
  if (release && !hasPermission(session, Permissions.MARK_RELEASE)) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  const moderation = body.moderation === true;
  if (moderation && !hasPermission(session, Permissions.MARK_MODERATE)) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  // Shape only (4 scores, each 0–4 or blank): saveMark checks the release against the work's own rubric and auto score (WF-11).
  const criteria = rubricFor(typeof body.subject === "string" ? body.subject : null).map((c) => c.name);
  const mark = validateRubricMark({ scores: body.scores, feedback: body.feedback, criteria, release: false });
  if (!mark.ok) return NextResponse.json({ error: mark.error }, { status: 400 });

  const result = await saveMark({
    centreId: user.centerId,
    markerId: user.id,
    markerRole: user.role,
    kind,
    itemId,
    scores: mark.value.scores,
    total: mark.value.total,
    max: mark.value.max,
    feedback: mark.value.feedback,
    moderation,
    release,
  });
  if (!result.ok) {
    if (result.reason === "invalid") return NextResponse.json({ error: result.error }, { status: 400 });
    if (result.reason === "not_owner") return NextResponse.json({ error: result.error }, { status: 403 });
    if (result.reason === "claimed") return NextResponse.json({ error: result.error }, { status: 409 });
    return result.reason === "not_found"
      ? NextResponse.json({ error: "Not found" }, { status: 404 })
      : NextResponse.json({ error: "This work has already been marked." }, { status: 409 });
  }
  await createAuditLog({
    userId: user.id,
    userName: user.name ?? "",
    userRole: user.role as Role,
    action: release ? "APPROVE" : "UPDATE",
    resourceType: "WorkMark",
    resourceId: result.markId,
    afterState: { kind, itemId, total: result.total, max: result.max, moderation, released: release, ...(result.outcome && { outcome: result.outcome }) },
    centreId: user.centerId,
    ipAddress: clientIp(request),
  });
  return NextResponse.json(result);
}
