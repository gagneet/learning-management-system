/**
 * Approval API - Approve approval request
 *
 * POST /api/governance/approvals/[id]/approve - Approve a pending approval request
 */

import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { hasPermission, Permissions } from "@/lib/rbac";
import { validateCentreAccess } from "@/lib/tenancy";
import { auditApprove, auditUpdate } from "@/lib/audit";
import { roleChangeBlock, roleChangeOf } from "@/lib/staff";
import { parseRequestBody } from "@/lib/api-utils";
import { Role } from "@prisma/client";
import { approveRefund, clientIp, errorToResponse } from "@/app/api/finance/_lib/shared";

/**
 * POST /api/governance/approvals/[id]/approve
 * Approve an approval request
 *
 * Body:
 * - comments: string (optional)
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

    const approval = await prisma.approvalRequest.findUnique({ where: { id } });

    if (!approval) {
      return NextResponse.json({ error: "Approval request not found" }, { status: 404 });
    }

    validateCentreAccess(session, approval.centreId);

    if (approval.requestedById === session.user.id) {
      return NextResponse.json(
        { error: "You cannot approve your own request" },
        { status: 403 }
      );
    }

    if (approval.type === "REFUND" && !hasPermission(session, Permissions.FINANCE_REFUND_APPROVE)) {
      return NextResponse.json({ error: "Forbidden - Missing refund approval permission" }, { status: 403 });
    }

    // R2-5b: a role change is decided by a centre admin (a move to centre admin by a super admin), never by its requester.
    const roleMove = approval.type === "ROLE_CHANGE" ? roleChangeOf(approval.metadata) : null;
    if (approval.type === "ROLE_CHANGE") {
      const block = roleMove ? roleChangeBlock(session.user, { requestedById: approval.requestedById, to: roleMove.to }) : "This request is incomplete.";
      if (block) return NextResponse.json({ error: block }, { status: 403 });
    }

    if (approval.status === "PENDING" && approval.expiresAt < new Date()) {
      return NextResponse.json({ error: "Approval request has expired" }, { status: 400 });
    }

    // Atomic PENDING -> APPROVED transition (prevents double-processing; expiry checked in the same write). R2-5b: a role
    // change is applied in the same transaction, so an approval is never consumed without its move.
    const flipped = await prisma.$transaction(async (tx) => {
      const res = await tx.approvalRequest.updateMany({
        where: { id, status: "PENDING", expiresAt: { gt: new Date() } },
        data: {
          status: "APPROVED",
          approvedById: session.user.id,
          approvedByName: session.user.name || session.user.email || "Unknown",
          approvedAt: new Date(),
          comment: body.comments,
        },
      });
      let roleApplied = false;
      if (res.count === 1 && roleMove) {
        // Applied only if they still hold the old role and are active (a later change or deactivation wins).
        const applied = await tx.user.updateMany({
          where: { id: approval.resourceId, centerId: approval.centreId, role: roleMove.from, deactivatedAt: null },
          data: { role: roleMove.to },
        });
        roleApplied = applied.count === 1;
      }
      return { count: res.count, roleApplied };
    });

    if (flipped.count !== 1) {
      return NextResponse.json(
        { error: approval.status === "PENDING" ? "Approval request has expired" : `Approval request is already ${approval.status.toLowerCase()}` },
        { status: 400 }
      );
    }

    if (approval.type === "REFUND") {
      const refund = await prisma.refund.findFirst({
        where: { approvalRequestId: approval.id },
        select: { id: true },
      });
      if (refund) {
        await approveRefund(refund.id, session.user, clientIp(request));
      }
    }

    if (roleMove && flipped.roleApplied) {
      await auditUpdate(
        session.user.id, session.user.name || session.user.email || "Unknown", session.user.role as Role, "User", approval.resourceId,
        { role: roleMove.from }, { role: roleMove.to }, approval.centreId, clientIp(request),
      );
    }

    await auditApprove(
      session.user.id,
      session.user.name || session.user.email || "Unknown",
      session.user.role as Role,
      "ApprovalRequest",
      approval.id,
      { type: approval.type, status: approval.status },
      { type: approval.type, status: "APPROVED", comment: body.comments },
      approval.centreId,
      clientIp(request)
    );

    const updatedApproval = await prisma.approvalRequest.findUnique({
      where: { id },
      include: {
        requestedBy: { select: { id: true, name: true, email: true } },
        approvedBy: { select: { id: true, name: true, email: true } },
      },
    });

    return NextResponse.json({ approval: updatedApproval });
  } catch (error) {
    return errorToResponse(error, "approving request");
  }
}
