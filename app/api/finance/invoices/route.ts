import { InvoiceStatus } from "@prisma/client";
import { invoiceStatusWhere } from "@/lib/finance/display";
import { dayRangeInZone } from "@/lib/academic/timezone";
import { centreTimezone } from "@/lib/academic/route-helpers";
import { clientIp } from "@/lib/request-ip";
/**
 * Invoices API
 * 
 * GET /api/finance/invoices - List invoices (filtered by centre, optional studentId filter)
 * POST /api/finance/invoices - Create new invoice with invoice lines
 */

import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { hasPermission, Permissions } from "@/lib/rbac";
import { getCentreIdForQuery, preventCentreIdInjection } from "@/lib/tenancy";
import { auditCreate } from "@/lib/audit";
import { Prisma, Role } from "@prisma/client";
import { createWithUniqueNumber, errorToResponse } from "@/app/api/finance/_lib/shared";

const { Decimal } = Prisma;

/**
 * GET /api/finance/invoices
 * List invoices (filtered by centre, optional studentId filter)
 */
export async function GET(request: NextRequest) {
  try {
    const session = await auth();
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const canViewAll = hasPermission(session, Permissions.FINANCE_INVOICE_VIEW_ALL);
    const canViewOwn = hasPermission(session, Permissions.FINANCE_INVOICE_VIEW_OWN);

    if (!canViewAll && !canViewOwn) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const { searchParams } = new URL(request.url);
    const centreId = getCentreIdForQuery(session, searchParams.get("centreId") || undefined);
    const studentId = searchParams.get("studentId");
    const status = searchParams.get("status");

    const where: Prisma.InvoiceWhereInput = { centreId };

    if (canViewOwn && !canViewAll) {
      if (session.user.role === "PARENT") {
        const children = await prisma.user.findMany({
          where: { parentId: session.user.id },
          select: { id: true },
        });
        const childIds = children.map((c) => c.id);
        if (studentId && !childIds.includes(studentId)) {
          return NextResponse.json({ error: "Forbidden" }, { status: 403 });
        }
        where.studentId = studentId || { in: childIds };
      } else {
        where.studentId = session.user.id;
      }
    } else if (studentId) {
      where.studentId = studentId;
    }

    // R2-3: "OVERDUE" is derived from the due date by the centre's day; unknown statuses are ignored
    if (status && (Object.values(InvoiceStatus) as string[]).includes(status)) {
      Object.assign(where, invoiceStatusWhere(status, dayRangeInZone(new Date(), await centreTimezone(centreId)).start));
    }

    const invoices = await prisma.invoice.findMany({
      where,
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
        feePlan: {
          select: {
            id: true,
            name: true,
            frequency: true,
          },
        },
        lineItems: {
          orderBy: {
            order: 'asc',
          },
        },
        _count: {
          select: {
            payments: true,
          },
        },
      },
      orderBy: {
        createdAt: 'desc',
      },
      take: 100,
    });

    return NextResponse.json({ invoices });
  } catch (error) {
    return errorToResponse(error, "fetching invoices");
  }
}

/**
 * POST /api/finance/invoices
 * Create new invoice with invoice lines
 */
export async function POST(request: NextRequest) {
  try {
    const session = await auth();
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    if (!hasPermission(session, Permissions.FINANCE_INVOICE_CREATE)) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const body = await request.json();

    preventCentreIdInjection(body);

    if (!body.studentId || !body.dueDate || !body.lineItems || !Array.isArray(body.lineItems) || body.lineItems.length === 0) {
      return NextResponse.json(
        { error: "Missing required fields: studentId, dueDate, lineItems" },
        { status: 400 }
      );
    }

    const centreId = session.user.centerId;

    const student = await prisma.user.findFirst({
      where: { id: body.studentId, centerId: centreId, role: "STUDENT" },
      select: { id: true },
    });
    if (!student) {
      return NextResponse.json({ error: "Student not found" }, { status: 404 });
    }

    if (body.feePlanId) {
      const feePlan = await prisma.feePlan.findFirst({
        where: { id: body.feePlanId, centreId },
        select: { id: true },
      });
      if (!feePlan) {
        return NextResponse.json({ error: "Fee plan not found" }, { status: 404 });
      }
    }

    const dueDate = new Date(body.dueDate);
    if (Number.isNaN(dueDate.getTime())) {
      return NextResponse.json({ error: "Invalid dueDate" }, { status: 400 });
    }

    const status = body.status ?? "DRAFT";
    if (!["DRAFT", "SENT"].includes(status)) {
      return NextResponse.json(
        { error: "status must be DRAFT or SENT" },
        { status: 400 }
      );
    }

    const lines: { description: string; quantity: number; unitPrice: Prisma.Decimal; amount: Prisma.Decimal; order: number }[] = [];
    for (const [index, item] of (body.lineItems as { description?: string; quantity?: number; unitPrice?: string | number }[]).entries()) {
      const quantity = item.quantity ?? 1;
      if (!Number.isInteger(quantity) || quantity <= 0) {
        return NextResponse.json({ error: "Line item quantity must be a positive integer" }, { status: 400 });
      }
      const unitPrice = new Decimal(item.unitPrice ?? NaN);
      if (unitPrice.isNaN() || unitPrice.lt(0)) {
        return NextResponse.json({ error: "Line item unitPrice must be >= 0" }, { status: 400 });
      }
      if (!item.description) {
        return NextResponse.json({ error: "Line item description is required" }, { status: 400 });
      }
      lines.push({
        description: item.description,
        quantity,
        unitPrice,
        amount: unitPrice.mul(quantity),
        order: index,
      });
    }

    const subtotal = lines.reduce((sum, l) => sum.add(l.amount), new Decimal(0));
    const tax = body.tax ? new Decimal(body.tax) : new Decimal(0);
    if (tax.isNaN() || tax.lt(0)) {
      return NextResponse.json({ error: "tax must be >= 0" }, { status: 400 });
    }
    const total = subtotal.add(tax);

    const existingAccount = await prisma.studentAccount.findUnique({
      where: { studentId: student.id },
      select: { centreId: true },
    });
    if (existingAccount && existingAccount.centreId !== centreId) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const invoice = await createWithUniqueNumber(
      "INV",
      centreId,
      () => prisma.invoice.count({ where: { centreId } }),
      (invoiceNumber) =>
        prisma.$transaction(async (tx) => {
          const studentAccount = await tx.studentAccount.upsert({
            where: { studentId: student.id },
            update: {
              totalBilled: { increment: total },
              balance: { increment: total },
            },
            create: {
              studentId: student.id,
              centreId,
              totalBilled: total,
              totalPaid: 0,
              totalRefunded: 0,
              balance: total,
            },
          });

          return tx.invoice.create({
            data: {
              invoiceNumber,
              studentAccountId: studentAccount.id,
              studentId: student.id,
              feePlanId: body.feePlanId,
              dueDate,
              status,
              subtotal,
              tax,
              total,
              paidAmount: 0,
              balance: total,
              notes: body.notes,
              centreId,
              lineItems: { create: lines },
            },
            include: {
              lineItems: true,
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
          });
        })
    );

    await auditCreate(
      session.user.id,
      session.user.name || session.user.email || 'Unknown',
      session.user.role as Role,
      "Invoice",
      invoice.id,
      {
        invoiceNumber: invoice.invoiceNumber,
        studentId: invoice.studentId,
        total: invoice.total.toString(),
        status: invoice.status,
      },
      session.user.centerId,
      clientIp(request)
    );

    return NextResponse.json({ invoice }, { status: 201 });
  } catch (error) {
    return errorToResponse(error, "creating invoice");
  }
}
