// @featuretrace:fee-plans — AUD-security-9 (A-L4, A-L5): fee plans are checked by parseFeePlan and archived, never deleted.
// Layer: router
// Data flow: body → parseFeePlan → feePlanIdsInCentre → FeePlan → AuditEvent (centre-scoped)
// Related: lib/finance/fee-plan.ts
//          app/api/finance/_lib/shared.ts
// Tests: tests/api/aud-security-9-routes.test.ts
import { clientIp } from "@/lib/request-ip";
/**
 * Fee Plans API
 * 
 * GET /api/finance/fee-plans - List all fee plans (filtered by centre)
 * POST /api/finance/fee-plans - Create new fee plan
 */

import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { hasPermission, Permissions } from "@/lib/rbac";
import { getCentreIdForQuery, preventCentreIdInjection } from "@/lib/tenancy";
import { auditCreate } from "@/lib/audit";
import { FeePlanStatus, Role, type Prisma } from "@prisma/client";
import { isOneOf } from "@/lib/academic/route-helpers";
import { errorToResponse, feePlanIdsInCentre } from "@/app/api/finance/_lib/shared";
import { feePlanWrite, parseFeePlan } from "@/lib/finance/fee-plan";

/**
 * GET /api/finance/fee-plans
 * List all fee plans (filtered by centre)
 */
export async function GET(request: NextRequest) {
  try {
    const session = await auth();
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    if (!hasPermission(session, Permissions.FINANCE_FEE_PLAN_VIEW)) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const { searchParams } = new URL(request.url);
    const centreId = getCentreIdForQuery(session, searchParams.get("centreId") || undefined);
    const status = searchParams.get("status");

    const where: Prisma.FeePlanWhereInput = { centreId };

    if (status && isOneOf(FeePlanStatus, status)) {
      where.status = status;
    }

    const feePlans = await prisma.feePlan.findMany({
      where,
      include: {
        _count: {
          select: {
            invoices: true,
          },
        },
      },
      orderBy: {
        createdAt: 'desc',
      },
    });

    return NextResponse.json({ feePlans });
  } catch (error) {
    return errorToResponse(error, "fetching fee plans");
  }
}

/**
 * POST /api/finance/fee-plans
 * Create new fee plan
 */
export async function POST(request: NextRequest) {
  try {
    const session = await auth();
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    if (!hasPermission(session, Permissions.FINANCE_FEE_PLAN_CREATE)) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const body = await request.json();

    preventCentreIdInjection(body);

    // AUD-security-9 (A-L4): typed, positive Decimal, enums whitelisted; course and class ids must be this centre's.
    const parsed = parseFeePlan(body, false);
    if (!parsed.ok) return NextResponse.json({ error: parsed.error }, { status: 400 });
    const centreId = session.user.centerId;
    if (!(await feePlanIdsInCentre(parsed.data, centreId))) {
      return NextResponse.json({ error: "A course or class is not in your centre" }, { status: 400 });
    }
    const { name, amount, frequency, ...rest } = parsed.data;
    if (name === undefined || amount === undefined || frequency === undefined) {
      return NextResponse.json({ error: "Missing required fields: name, amount, frequency" }, { status: 400 });
    }

    const feePlan = await prisma.feePlan.create({
      data: { ...feePlanWrite(rest), name, amount, frequency, centreId },
    });

    await auditCreate(
      session.user.id,
      session.user.name || session.user.email || 'Unknown',
      session.user.role as Role,
      "FeePlan",
      feePlan.id,
      {
        name: feePlan.name,
        amount: feePlan.amount.toString(),
        frequency: feePlan.frequency,
        status: feePlan.status,
      },
      session.user.centerId,
      clientIp(request)
    );

    return NextResponse.json({ feePlan }, { status: 201 });
  } catch (error) {
    return errorToResponse(error, "creating fee plan");
  }
}
