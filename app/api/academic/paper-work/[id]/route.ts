// @featuretrace:tutoring-paper — Staff mark a piece of paper work: score out of a maximum, optional feedback.
// Layer: router
// Data flow: console focus / marking queue → PATCH /api/academic/paper-work/[id] → markBlock (WF-11 owner + claim) → PaperWork + recordWork(PAPER_MARKED)
//            + releaseClaim + audit (centre-scoped)
// Related: lib/tutoring/paper.ts
//          components/tutoring/PaperMarkForm.tsx
// Tests: tests/api/tutoring-paper.test.ts
import { clientIp } from "@/lib/request-ip";
import { NextRequest, NextResponse } from "next/server";
import type { Role } from "@prisma/client";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { createAuditLog } from "@/lib/audit";
import { recordWork } from "@/lib/tutoring/work-record";
import { PAPER_ENROLMENT_SELECT, paperActor, validateMark } from "@/lib/tutoring/paper";
import { markBlock, releaseClaim } from "@/lib/marking/ownership-db";

export async function PATCH(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { user } = session;
  const { id } = await params;

  const paper = await prisma.paperWork.findUnique({
    where: { id },
    select: { id: true, enrollmentId: true, score: true, maxScore: true, feedback: true, enrollment: { select: PAPER_ENROLMENT_SELECT } },
  });
  if (!paper || paperActor(user, paper.enrollment) !== "staff") return NextResponse.json({ error: "Not found" }, { status: 404 });

  const body = (await request.json().catch(() => ({}))) as Record<string, unknown>;
  const mark = validateMark(body);
  if (!mark.ok) return NextResponse.json({ error: mark.error }, { status: 400 });
  // WF-11: at a centre with an assessor, paper is the assessor's; nobody marks over someone else's open draft.
  const block = await markBlock(user, "PAPER", id, paper.enrollment.centreId);
  if (block) return NextResponse.json({ error: block.error }, { status: block.status });

  const updated = await prisma.paperWork.update({
    where: { id },
    data: { ...mark.value, markedById: user.id, markedAt: new Date() },
    select: { id: true, score: true, maxScore: true, feedback: true, markedAt: true },
  });
  await releaseClaim("PAPER", id);
  await recordWork(prisma, { enrollmentId: paper.enrollmentId, type: "PAPER_MARKED", activityId: id, details: { score: mark.value.score, maxScore: mark.value.maxScore } });
  await createAuditLog({
    userId: user.id,
    userName: user.name ?? "",
    userRole: user.role as Role,
    action: "UPDATE",
    resourceType: "PaperWork",
    resourceId: id,
    beforeState: { score: paper.score, maxScore: paper.maxScore, feedback: paper.feedback },
    afterState: mark.value,
    centreId: paper.enrollment.centreId,
    ipAddress: clientIp(request),
  });
  return NextResponse.json(updated);
}
