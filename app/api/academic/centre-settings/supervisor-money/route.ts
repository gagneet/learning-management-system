// @featuretrace:supervisor-money — Read/update the D5 switch: may supervisors see the centre's money?
// Layer: router
// Data flow: admin settings page → GET/PUT /api/academic/centre-settings/supervisor-money → Center.settings.supervisorCanSeeMoney (centre-scoped)
// Related: lib/supervisor-money.ts, app/admin/settings/page.tsx
// Table: Center
// Tests: tests/api/supervisor-money.test.ts
import { clientIp } from "@/lib/request-ip";
import { NextRequest, NextResponse } from "next/server";
import type { Prisma, Role } from "@prisma/client";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { auditUpdate } from "@/lib/audit";
import { hasPermission, Permissions } from "@/lib/rbac";
import { preventCentreIdInjection } from "@/lib/tenancy";
import { tenancyErrorResponse } from "@/lib/academic/route-helpers";
import { parseSupervisorMoneyInput, readSupervisorMoney } from "@/lib/supervisor-money";
import { writeCentreId } from "@/lib/centre-scope";

const asObject = (v: Prisma.JsonValue | null): Prisma.JsonObject =>
  v !== null && typeof v === "object" && !Array.isArray(v) ? v : {};

export async function GET(): Promise<NextResponse> {
  const session = await auth();
  if (!session?.user.centerId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (!hasPermission(session, Permissions.CENTRE_SETTINGS_MANAGE)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }
  const centre = await prisma.center.findUnique({ where: { id: session.user.centerId }, select: { settings: true } });
  return NextResponse.json({ supervisorCanSeeMoney: readSupervisorMoney(centre?.settings ?? null) });
}

export async function PUT(request: NextRequest): Promise<NextResponse> {
  const session = await auth();
  if (!session?.user.centerId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (!hasPermission(session, Permissions.CENTRE_SETTINGS_MANAGE)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }
  // OPS-12: a super admin writes to the centre picked on Centre Settings (?centreId=, never the body); everyone else to their own.
  const centreId = await writeCentreId(session, request);
  if (!centreId) return NextResponse.json({ error: "Centre not found" }, { status: 404 });
  try {
    const body: unknown = await request.json();
    preventCentreIdInjection(body);
    const parsed = parseSupervisorMoneyInput(body);
    if (!parsed.ok) return NextResponse.json({ error: parsed.error }, { status: 400 });

    const centre = await prisma.center.findUnique({ where: { id: centreId }, select: { settings: true } });
    const current = asObject(centre?.settings ?? null);
    const supervisorCanSeeMoney = parsed.value;
    await prisma.center.update({ where: { id: centreId }, data: { settings: { ...current, supervisorCanSeeMoney } } });

    await auditUpdate(
      session.user.id,
      session.user.name ?? "Unknown",
      session.user.role as Role,
      "CenterSettings",
      centreId,
      { supervisorCanSeeMoney: current.supervisorCanSeeMoney ?? false },
      { supervisorCanSeeMoney },
      centreId,
      clientIp(request),
    );
    return NextResponse.json({ supervisorCanSeeMoney });
  } catch (error) {
    const tenancy = tenancyErrorResponse(error);
    if (tenancy) return tenancy;
    console.error("Error updating supervisor money setting:", error);
    return NextResponse.json({ error: "Failed to update settings" }, { status: 500 });
  }
}
