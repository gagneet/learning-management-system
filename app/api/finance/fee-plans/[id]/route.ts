// @featuretrace:fee-plans — AUD-security-9 (A-L4, A-L5): fee plans are checked by parseFeePlan and archived, never deleted.
// Layer: router
// Data flow: body → parseFeePlan → feePlanIdsInCentre → FeePlan → AuditEvent (centre-scoped)
// Related: lib/finance/fee-plan.ts
//          app/api/finance/_lib/shared.ts
// Tests: tests/api/aud-security-9-routes.test.ts
import { clientIp } from "@/lib/request-ip";
/**
 * Single Fee Plan API
 * 
 * GET /api/finance/fee-plans/[id] - Get fee plan details
 * PUT /api/finance/fee-plans/[id] - Update fee plan
 * DELETE /api/finance/fee-plans/[id] - Archive fee plan (if no active invoices; never deleted)
 */

import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { hasPermission, Permissions } from "@/lib/rbac";
import { validateCentreAccess, preventCentreIdInjection } from "@/lib/tenancy";
import { auditUpdate } from "@/lib/audit";
import { Role } from "@prisma/client";
import { errorToResponse, feePlanIdsInCentre } from "@/app/api/finance/_lib/shared";
import { feePlanWrite, parseFeePlan } from "@/lib/finance/fee-plan";

/**
 * GET /api/finance/fee-plans/[id]
 * Get fee plan details
 */
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await auth();
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    if (!hasPermission(session, Permissions.FINANCE_FEE_PLAN_VIEW)) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const { id } = await params;

    const feePlan = await prisma.feePlan.findUnique({
      where: { id },
      include: {
        _count: {
          select: {
            invoices: true,
          },
        },
      },
    });

    if (!feePlan) {
      return NextResponse.json({ error: "Fee plan not found" }, { status: 404 });
    }

    validateCentreAccess(session, feePlan.centreId);

    return NextResponse.json({ feePlan });
  } catch (error) {
    return errorToResponse(error, "fetching fee plan");
  }
}

/**
 * PUT /api/finance/fee-plans/[id]
 * Update fee plan
 */
export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await auth();
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    if (!hasPermission(session, Permissions.FINANCE_FEE_PLAN_CREATE)) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const { id } = await params;
    const body = await request.json();

    preventCentreIdInjection(body);

    const existingPlan = await prisma.feePlan.findUnique({
      where: { id },
    });

    if (!existingPlan) {
      return NextResponse.json({ error: "Fee plan not found" }, { status: 404 });
    }

    validateCentreAccess(session, existingPlan.centreId);

    // AUD-security-9 (A-L4): only the fields sent, each checked; course and class ids must be the plan's centre's.
    const parsed = parseFeePlan(body, true);
    if (!parsed.ok) return NextResponse.json({ error: parsed.error }, { status: 400 });
    if (!(await feePlanIdsInCentre(parsed.data, existingPlan.centreId))) {
      return NextResponse.json({ error: "A course or class is not in this centre" }, { status: 400 });
    }
    const updateData = feePlanWrite(parsed.data);

    const beforeState = {
      name: existingPlan.name,
      amount: existingPlan.amount.toString(),
      frequency: existingPlan.frequency,
      status: existingPlan.status,
    };

    const updatedPlan = await prisma.feePlan.update({
      where: { id },
      data: updateData,
    });

    await auditUpdate(
      session.user.id,
      session.user.name || session.user.email || 'Unknown',
      session.user.role as Role,
      "FeePlan",
      updatedPlan.id,
      beforeState,
      {
        name: updatedPlan.name,
        amount: updatedPlan.amount.toString(),
        frequency: updatedPlan.frequency,
        status: updatedPlan.status,
      },
      existingPlan.centreId,
      clientIp(request)
    );

    return NextResponse.json({ feePlan: updatedPlan });
  } catch (error) {
    return errorToResponse(error, "updating fee plan");
  }
}

/**
 * DELETE /api/finance/fee-plans/[id]
 * Archive fee plan (if no active invoices)
 */
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await auth();
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    if (!hasPermission(session, Permissions.FINANCE_FEE_PLAN_CREATE)) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const { id } = await params;

    const feePlan = await prisma.feePlan.findUnique({
      where: { id },
      include: {
        invoices: {
          where: {
            status: {
              notIn: ["CANCELLED"],
            },
          },
        },
      },
    });

    if (!feePlan) {
      return NextResponse.json({ error: "Fee plan not found" }, { status: 404 });
    }

    validateCentreAccess(session, feePlan.centreId);

    if (feePlan.invoices.length > 0) {
      return NextResponse.json(
        { error: "Cannot delete fee plan with active invoices" },
        { status: 400 }
      );
    }

    const beforeState = {
      name: feePlan.name,
      amount: feePlan.amount.toString(),
      frequency: feePlan.frequency,
      status: feePlan.status,
    };

    // AUD-security-9 (A-L5): a fee plan is never deleted (soft delete): it is archived, so old invoices keep their plan.
    const archived = await prisma.feePlan.update({ where: { id }, data: { status: "ARCHIVED" } });

    await auditUpdate(
      session.user.id,
      session.user.name || session.user.email || 'Unknown',
      session.user.role as Role,
      "FeePlan",
      feePlan.id,
      beforeState,
      { ...beforeState, status: archived.status },
      feePlan.centreId,
      clientIp(request)
    );

    return NextResponse.json({ message: "Fee plan archived", feePlan: archived });
  } catch (error) {
    return errorToResponse(error, "deleting fee plan");
  }
}
