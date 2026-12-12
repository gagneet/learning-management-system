import { clientIp } from "@/lib/request-ip";
/**
 * Payments API
 * 
 * POST /api/finance/payments - Record a payment against an invoice
 */

import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { hasPermission, Permissions } from "@/lib/rbac";
import { validateCentreAccess, preventCentreIdInjection } from "@/lib/tenancy";
import { auditCreate } from "@/lib/audit";
import { Prisma, Role } from "@prisma/client";
import { errorToResponse, optionalText } from "@/app/api/finance/_lib/shared";

const { Decimal } = Prisma;
/** A-L7: an invoice takes payments only while open; the balance write re-checks it, so a cancel in between wins. */
const PAYABLE = ["SENT", "PARTIAL", "OVERDUE"] as const;

/**
 * POST /api/finance/payments
 * Record a payment against an invoice
 */
export async function POST(request: NextRequest) {
  try {
    const session = await auth();
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    if (!hasPermission(session, Permissions.FINANCE_PAYMENT_CREATE)) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const body = await request.json();

    preventCentreIdInjection(body);

    if (!body.invoiceId || !body.amount || !body.method || !body.paymentDate) {
      return NextResponse.json(
        { error: "Missing required fields: invoiceId, amount, method, paymentDate" },
        { status: 400 }
      );
    }

    const reference = optionalText(body.reference, "the reference");
    const notes = optionalText(body.notes, "the notes");

    const invoice = await prisma.invoice.findUnique({
      where: { id: body.invoiceId },
    });

    if (!invoice) {
      return NextResponse.json({ error: "Invoice not found" }, { status: 404 });
    }

    validateCentreAccess(session, invoice.centreId);

    if (!(PAYABLE as readonly string[]).includes(invoice.status)) {
      return NextResponse.json(
        { error: `Cannot record a payment against a ${invoice.status} invoice` },
        { status: 400 }
      );
    }

    const paymentAmount = new Decimal(body.amount);

    if (paymentAmount.lte(0)) {
      return NextResponse.json(
        { error: "Payment amount must be positive" },
        { status: 400 }
      );
    }

    const paymentDate = new Date(body.paymentDate);
    if (Number.isNaN(paymentDate.getTime())) {
      return NextResponse.json({ error: "Invalid paymentDate" }, { status: 400 });
    }

    const result = await prisma.$transaction(async (tx) => {
      // Conditional update: fails if a concurrent payment already consumed the balance
      const applied = await tx.invoice.updateMany({
        where: { id: invoice.id, status: { in: [...PAYABLE] }, balance: { gte: paymentAmount } },
        data: {
          paidAmount: { increment: paymentAmount },
          balance: { decrement: paymentAmount },
        },
      });
      if (applied.count !== 1) {
        return null;
      }

      const { balance } = await tx.invoice.findUniqueOrThrow({
        where: { id: invoice.id },
        select: { balance: true },
      });
      const newStatus = balance.lte(0) ? "PAID" : "PARTIAL";
      await tx.invoice.update({ where: { id: invoice.id }, data: { status: newStatus } });

      await tx.studentAccount.update({
        where: { id: invoice.studentAccountId },
        data: {
          totalPaid: { increment: paymentAmount },
          balance: { decrement: paymentAmount },
        },
      });

      const payment = await tx.payment.create({
        data: {
          invoiceId: invoice.id,
          amount: paymentAmount,
          method: body.method,
          paymentDate,
          reference,
          notes,
          recordedById: session.user.id,
          centreId: invoice.centreId,
        },
        include: {
          invoice: {
            include: {
              studentAccount: {
                include: {
                  student: {
                    select: {
                      id: true,
                      name: true,
                      email: true,
                    },
                  },
                },
              },
            },
          },
          recordedBy: {
            select: {
              id: true,
              name: true,
              email: true,
            },
          },
        },
      });

      return { payment, newStatus };
    });

    if (!result) {
      return NextResponse.json(
        { error: "Payment amount exceeds invoice balance, or the invoice is no longer open" },
        { status: 400 }
      );
    }

    const { payment, newStatus } = result;

    await auditCreate(
      session.user.id,
      session.user.name || session.user.email || 'Unknown',
      session.user.role as Role,
      "Payment",
      payment.id,
      {
        invoiceId: payment.invoiceId,
        amount: payment.amount.toString(),
        method: payment.method,
        invoiceStatus: newStatus,
      },
      invoice.centreId,
      clientIp(request)
    );

    return NextResponse.json({ payment }, { status: 201 });
  } catch (error) {
    return errorToResponse(error, "recording payment");
  }
}
