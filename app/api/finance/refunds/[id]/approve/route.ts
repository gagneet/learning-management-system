/**
 * Refund Approval API
 *
 * POST /api/finance/refunds/[id]/approve - Approve refund (FINANCE_REFUND_APPROVE: finance admin, centre admin, super admin; never your own request)
 */

import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { hasPermission, Permissions } from "@/lib/rbac";
import { validateCentreAccess } from "@/lib/tenancy";
import { approveRefund, clientIp, errorToResponse } from "@/app/api/finance/_lib/shared";

/**
 * POST /api/finance/refunds/[id]/approve
 * Approve refund (FINANCE_REFUND_APPROVE: finance admin, centre admin, super admin; never your own request)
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

    if (!hasPermission(session, Permissions.FINANCE_REFUND_APPROVE)) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const { id } = await params;

    const refund = await prisma.refund.findUnique({ where: { id } });

    if (!refund) {
      return NextResponse.json({ error: "Refund not found" }, { status: 404 });
    }

    validateCentreAccess(session, refund.centreId);

    if (refund.requestedById === session.user.id) {
      return NextResponse.json(
        { error: "You cannot approve your own refund request" },
        { status: 403 }
      );
    }

    const result = await approveRefund(id, session.user, clientIp(request));
    if (!result) {
      return NextResponse.json(
        { error: "Refund is not in PENDING status" },
        { status: 409 }
      );
    }

    const updatedRefund = await prisma.refund.findUnique({
      where: { id },
      include: {
        payment: {
          include: {
            invoice: {
              include: {
                studentAccount: {
                  include: {
                    student: { select: { id: true, name: true, email: true } },
                  },
                },
              },
            },
          },
        },
        requestedBy: { select: { id: true, name: true, email: true } },
        approvedBy: { select: { id: true, name: true, email: true } },
      },
    });

    return NextResponse.json({ refund: updatedRefund });
  } catch (error) {
    return errorToResponse(error, "approving refund");
  }
}
