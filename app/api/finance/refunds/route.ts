import { clientIp } from "@/lib/request-ip";
/**
 * Refunds API
 * 
 * GET /api/finance/refunds - List refund requests
 * POST /api/finance/refunds - Create refund request (status: PENDING)
 */

import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { hasPermission, Permissions } from "@/lib/rbac";
import { getCentreIdForQuery, validateCentreAccess, preventCentreIdInjection } from "@/lib/tenancy";
import { auditCreate } from "@/lib/audit";
import { Prisma, RefundStatus, Role } from "@prisma/client";
import { BadRequestError, createWithUniqueNumber, errorToResponse, optionalText } from "@/app/api/finance/_lib/shared";

const { Decimal } = Prisma;

/**
 * GET /api/finance/refunds
 * List refund requests
 */
export async function GET(request: NextRequest) {
  try {
    const session = await auth();
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    if (!hasPermission(session, Permissions.FINANCE_REFUND_VIEW)) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const { searchParams } = new URL(request.url);
    const centreId = getCentreIdForQuery(session, searchParams.get("centreId") || undefined);
    const status = searchParams.get("status");

    const where: Prisma.RefundWhereInput = { centreId };

    if (status) {
      if (!(Object.values(RefundStatus) as string[]).includes(status)) {
        return NextResponse.json({ error: "Invalid status" }, { status: 400 });
      }
      where.status = status as RefundStatus;
    }

    const refunds = await prisma.refund.findMany({
      where,
      include: {
        payment: {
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
          },
        },
        requestedBy: {
          select: {
            id: true,
            name: true,
            email: true,
          },
        },
        approvedBy: {
          select: {
            id: true,
            name: true,
            email: true,
          },
        },
      },
      orderBy: {
        createdAt: 'desc',
      },
    });

    return NextResponse.json({ refunds });
  } catch (error) {
    return errorToResponse(error, "fetching refunds");
  }
}

/**
 * POST /api/finance/refunds
 * Create refund request (status: PENDING)
 */
export async function POST(request: NextRequest) {
  try {
    const session = await auth();
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    if (!hasPermission(session, Permissions.FINANCE_REFUND_REQUEST)) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const body = await request.json();

    preventCentreIdInjection(body);

    if (!body.paymentId || !body.amount || !body.reason) {
      return NextResponse.json(
        { error: "Missing required fields: paymentId, amount, reason" },
        { status: 400 }
      );
    }

    const reason = optionalText(body.reason, "the reason");
    if (!reason) return NextResponse.json({ error: "Missing required fields: paymentId, amount, reason" }, { status: 400 });

    const payment = await prisma.payment.findUnique({
      where: { id: body.paymentId },
      include: {
        invoice: true,
      },
    });

    if (!payment) {
      return NextResponse.json({ error: "Payment not found" }, { status: 404 });
    }

    validateCentreAccess(session, payment.centreId);

    const refundAmount = new Decimal(body.amount);

    if (refundAmount.lte(0)) {
      return NextResponse.json(
        { error: "Refund amount must be positive" },
        { status: 400 }
      );
    }

    const centreId = payment.centreId;

    const refund = await createWithUniqueNumber(
      "REF",
      centreId,
      () => prisma.refund.count({ where: { centreId } }),
      (refundNumber) =>
        prisma.$transaction(async (tx) => {
          // Serialise refund requests per payment so the sum check cannot race
          await tx.$queryRaw`SELECT id FROM "Payment" WHERE id = ${payment.id} FOR UPDATE`;

          const existing = await tx.refund.aggregate({
            where: { paymentId: payment.id, status: { not: "REJECTED" } },
            _sum: { amount: true },
          });
          const totalRefunded = existing._sum.amount ?? new Decimal(0);
          if (totalRefunded.add(refundAmount).gt(payment.amount)) {
            throw new BadRequestError("Refund amount exceeds payment amount");
          }

          return tx.refund.create({
            data: {
              refundNumber,
              paymentId: payment.id,
              amount: refundAmount,
              reason,
              status: "PENDING",
              refundMethod: body.refundMethod,
              requestedById: session.user.id,
              centreId,
            },
            include: {
              payment: {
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
                },
              },
              requestedBy: {
                select: {
                  id: true,
                  name: true,
                  email: true,
                },
              },
            },
          });
        })
    );

    await auditCreate(
      session.user.id,
      session.user.name || session.user.email || 'Unknown',
      session.user.role as Role,
      "Refund",
      refund.id,
      {
        refundNumber: refund.refundNumber,
        paymentId: refund.paymentId,
        amount: refund.amount.toString(),
        status: refund.status,
      },
      centreId,
      clientIp(request)
    );

    return NextResponse.json({ refund }, { status: 201 });
  } catch (error) {
    return errorToResponse(error, "creating refund");
  }
}
