/**
 * PATCH /api/finance/invoices/[id] - Send a DRAFT invoice (body: { status: "SENT" })
 */

import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { hasPermission, Permissions } from "@/lib/rbac";
import { validateCentreAccess, preventCentreIdInjection } from "@/lib/tenancy";
import { auditUpdate } from "@/lib/audit";
import { Role } from "@prisma/client";
import { clientIp, errorToResponse } from "@/app/api/finance/_lib/shared";

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await auth();
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    if (!hasPermission(session, Permissions.FINANCE_INVOICE_CREATE)) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const { id } = await params;
    const body = await request.json();
    preventCentreIdInjection(body);

    if (body.status !== "SENT") {
      return NextResponse.json({ error: "Only status SENT is supported" }, { status: 400 });
    }

    const invoice = await prisma.invoice.findUnique({ where: { id } });
    if (!invoice) {
      return NextResponse.json({ error: "Invoice not found" }, { status: 404 });
    }
    validateCentreAccess(session, invoice.centreId);

    const sentAt = new Date();
    // Conditional update: only a DRAFT can be sent, and only once.
    const { count } = await prisma.invoice.updateMany({
      where: { id, status: "DRAFT" },
      data: { status: "SENT", sentAt },
    });
    if (count !== 1) {
      return NextResponse.json(
        { error: `Only DRAFT invoices can be sent (current: ${invoice.status})` },
        { status: 400 }
      );
    }

    await auditUpdate(
      session.user.id,
      session.user.name || session.user.email || "Unknown",
      session.user.role as Role,
      "Invoice",
      id,
      { status: "DRAFT" },
      { status: "SENT", sentAt: sentAt.toISOString() },
      invoice.centreId,
      clientIp(request)
    );

    return NextResponse.json({ invoice: { id, status: "SENT", sentAt } });
  } catch (error) {
    return errorToResponse(error, "sending invoice");
  }
}
