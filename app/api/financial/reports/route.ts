import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/auth";
import { Prisma } from "@prisma/client";

const ZERO = new Prisma.Decimal(0);

// GET /api/financial/reports - Get financial summary and reports
export async function GET(request: NextRequest) {
  const session = await auth();

  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { user } = session;

  // Only admins, supervisors, and finance admins can view financial reports
  if (!["CENTER_SUPERVISOR", "CENTER_ADMIN", "FINANCE_ADMIN", "SUPER_ADMIN"].includes(user.role)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { searchParams } = new URL(request.url);
  const centerId = searchParams.get("centerId");

  try {
    const where: Prisma.FinancialTransactionWhereInput = {};

    // Non-super-admins can only see reports for their center
    if (user.role !== "SUPER_ADMIN") {
      where.centerId = user.centerId;
    } else if (centerId) {
      where.centerId = centerId;
    }

    // Get all transactions for the center(s)
    const transactions = await prisma.financialTransaction.findMany({
      where,
    });

    // Calculate summary statistics
    const summary = {
      totalRevenue: ZERO,
      totalTutorPayments: ZERO,
      totalOperationalCosts: ZERO,
      totalRefunds: ZERO,
      pendingPayments: ZERO,
      completedPayments: ZERO,
    };

    // Amounts are Decimal(10,2): sum exactly, convert to numbers only for the response.
    for (const t of transactions) {
      if (t.status === "completed") {
        switch (t.type) {
          case "STUDENT_PAYMENT":
            summary.totalRevenue = summary.totalRevenue.plus(t.amount);
            summary.completedPayments = summary.completedPayments.plus(t.amount);
            break;
          case "TUTOR_PAYMENT":
            summary.totalTutorPayments = summary.totalTutorPayments.plus(t.amount);
            break;
          case "OPERATIONAL_COST":
            summary.totalOperationalCosts = summary.totalOperationalCosts.plus(t.amount);
            break;
          case "REFUND":
            summary.totalRefunds = summary.totalRefunds.plus(t.amount);
            break;
        }
      } else if (t.status === "pending" && (t.type === "STUDENT_FEE" || t.type === "STUDENT_PAYMENT")) {
        summary.pendingPayments = summary.pendingPayments.plus(t.amount);
      }
    }

    const totalCosts = summary.totalTutorPayments.plus(summary.totalOperationalCosts);
    const netRevenue = summary.totalRevenue.minus(summary.totalRefunds);
    const profitMargin = netRevenue.minus(totalCosts);
    const profitMarginPercentage = netRevenue.gt(0)
      ? profitMargin.div(netRevenue).times(100).toDecimalPlaces(2).toNumber()
      : 0;

    return NextResponse.json({
      summary: {
        ...Object.fromEntries(Object.entries(summary).map(([k, v]) => [k, v.toNumber()])),
        transactionCount: transactions.length,
        netRevenue: netRevenue.toNumber(),
        totalCosts: totalCosts.toNumber(),
        profitMargin: profitMargin.toNumber(),
        profitMarginPercentage,
      },
      currency: "USD", // Could be configurable per center
    });
  } catch (error) {
    console.error("Error generating financial report:", error);
    return NextResponse.json(
      { error: "Failed to generate financial report" },
      { status: 500 }
    );
  }
}
