/**
 * Approval API - Reject approval request
 *
 * POST /api/governance/approvals/[id]/reject - Reject a pending approval request
 */

import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { roleChangeBlock, roleChangeOf } from "@/lib/staff";
import { prisma } from "@/lib/prisma";
import { hasPermission, Permissions } from "@/lib/rbac";
import { validateCentreAccess } from "@/lib/tenancy";
import { auditReject } from "@/lib/audit";
import { parseRequestBody } from "@/lib/api-utils";
import { Role } from "@prisma/client";
import { canDecideSuggestion, notifySuggestionDecided, settleSuggestion } from "@/lib/curriculum/lesson-suggestions";
import { clientIp, errorToResponse } from "@/app/api/finance/_lib/shared";

/**
 * POST /api/governance/approvals/[id]/reject
 * Reject an approval request
 *
 * Body:
 * - comments: string (required - reason for rejection)
 */
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await auth();
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    if (!hasPermission(session, Permissions.APPROVAL_APPROVE)) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const { id } = await params;
    const parsed = await parseRequestBody<{ comments?: string }>(request);
    if ("error" in parsed) return parsed.error;
    const body = parsed.body;

    if (!body.comments) {
      return NextResponse.json(
        { error: "Rejection reason (comments) is required" },
        { status: 400 }
      );
    }

    const approval = await prisma.approvalRequest.findUnique({ where: { id } });

    if (!approval) {
      return NextResponse.json({ error: "Approval request not found" }, { status: 404 });
    }

    validateCentreAccess(session, approval.centreId);

    if (approval.type === "REFUND" && !hasPermission(session, Permissions.FINANCE_REFUND_APPROVE)) {
      return NextResponse.json({ error: "Forbidden - Missing refund approval permission" }, { status: 403 });
    }

    // LP-15: a lesson suggestion is declined only by someone who may edit that centre's lessons.
    if (approval.type === "LESSON_SUGGESTION" && !canDecideSuggestion(session, approval.centreId)) {
      return NextResponse.json({ error: "Only a supervisor or centre admin can decide a lesson suggestion" }, { status: 403 });
    }

    // R2-5b: a role change is turned down by whoever may approve it, or withdrawn by the person who asked.
    if (approval.type === "ROLE_CHANGE" && approval.requestedById !== session.user.id) {
      const move = roleChangeOf(approval.metadata);
      const block = move ? roleChangeBlock(session.user, { requestedById: approval.requestedById, to: move.to }) : null;
      if (block) return NextResponse.json({ error: block }, { status: 403 });
    }

    const now = new Date();
    const flipped = await prisma.$transaction(async (tx) => {
      const res = await tx.approvalRequest.updateMany({
        where: { id, status: "PENDING" },
        data: {
          status: "REJECTED",
          approvedById: session.user.id,
          approvedByName: session.user.name || session.user.email || "Unknown",
          approvedAt: now,
          comment: body.comments,
        },
      });
      if (res.count === 1 && approval.type === "REFUND") {
        await tx.refund.updateMany({
          where: { approvalRequestId: approval.id, status: "PENDING" },
          data: { status: "REJECTED", approvedById: session.user.id, approvedAt: now },
        });
      }
      // NOT-10: the leaders' "suggested" notices settle with the decision, in the same transaction.
      if (res.count === 1 && approval.type === "LESSON_SUGGESTION") await settleSuggestion(approval.id, tx);
      return res.count === 1;
    });

    if (!flipped) {
      return NextResponse.json(
        { error: `Approval request is already ${approval.status.toLowerCase()}` },
        { status: 400 }
      );
    }

    await auditReject(
      session.user.id,
      session.user.name || session.user.email || "Unknown",
      session.user.role as Role,
      "ApprovalRequest",
      approval.id,
      { type: approval.type, status: approval.status },
      { type: approval.type, status: "REJECTED", reason: body.comments },
      approval.centreId,
      clientIp(request)
    );
    // LP-15: the tutor hears once (only this request flipped it from PENDING).
    if (approval.type === "LESSON_SUGGESTION") await notifySuggestionDecided(approval, "declined", session.user.name || session.user.email || "Your centre", body.comments);

    const updatedApproval = await prisma.approvalRequest.findUnique({
      where: { id },
      include: {
        requestedBy: { select: { id: true, name: true, email: true } },
        approvedBy: { select: { id: true, name: true, email: true } },
      },
    });

    return NextResponse.json({ approval: updatedApproval });
  } catch (error) {
    return errorToResponse(error, "rejecting request");
  }
}
