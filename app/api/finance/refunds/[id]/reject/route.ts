// @featuretrace:refund-reject — OPS-8: turn down a pending refund (reason required), by whoever may approve it; audited.
// Layer: router
// Data flow: Transactions → POST /api/finance/refunds/[id]/reject { reason } → FINANCE_REFUND_APPROVE + validateCentreAccess
//            (refund's centre vs session) → rejectRefund (PENDING → REJECTED, reason) → auditReject (centre-scoped)
// Related: app/api/finance/_lib/shared.ts (rejectRefund), app/dashboard/supervisor/transactions/page.tsx,
//          components/finance/FinanceForms.tsx (RejectRefundButton)
// Tests: tests/api/refund-reject.test.ts
import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { hasPermission, Permissions } from "@/lib/rbac";
import { preventCentreIdInjection, validateCentreAccess } from "@/lib/tenancy";
import { parseRequestBody } from "@/lib/academic/route-helpers";
import { clientIp, errorToResponse, rejectRefund } from "@/app/api/finance/_lib/shared";

const MAX_REASON = 500;

export async function POST(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const session = await auth();
    if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    if (!hasPermission(session, Permissions.FINANCE_REFUND_APPROVE)) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const parsed = await parseRequestBody<{ reason?: unknown }>(request);
    if ("error" in parsed) return parsed.error;
    preventCentreIdInjection(parsed.body);
    const reason = typeof parsed.body.reason === "string" ? parsed.body.reason.trim() : "";
    if (!reason) return NextResponse.json({ error: "Give a reason for rejecting the refund." }, { status: 400 });
    if (reason.length > MAX_REASON) {
      return NextResponse.json({ error: `Keep the reason under ${MAX_REASON} characters.` }, { status: 400 });
    }

    const { id } = await params;
    const refund = await prisma.refund.findUnique({ where: { id }, select: { id: true, centreId: true, requestedById: true } });
    if (!refund) return NextResponse.json({ error: "Refund not found" }, { status: 404 });
    validateCentreAccess(session, refund.centreId);
    // Same rule as approving: the person who asked for the refund doesn't decide it.
    if (refund.requestedById === session.user.id) {
      return NextResponse.json({ error: "You cannot reject your own refund request" }, { status: 403 });
    }

    const result = await rejectRefund(id, session.user, reason, refund.centreId, clientIp(request));
    if (!result) return NextResponse.json({ error: "Refund is not in PENDING status" }, { status: 409 });
    return NextResponse.json({ refund: { id, status: "REJECTED", rejectionReason: reason } });
  } catch (error) {
    return errorToResponse(error, "rejecting refund");
  }
}
