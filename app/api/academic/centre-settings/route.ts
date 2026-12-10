// @featuretrace:tutoring-capacity — Read/update the centre's tutoring settings (group size, lesson length).
// Layer: router
// Data flow: admin settings page → GET/PUT /api/academic/centre-settings → Center.settings.tutoring (centre-scoped)
// Related: lib/tutoring/capacity.ts
//          app/admin/settings/page.tsx
// Table: Center
// Tests: tests/api/tutoring-capacity-routes.test.ts
import { clientIp } from "@/lib/request-ip";
import { NextRequest, NextResponse } from "next/server";
import type { Prisma, Role } from "@prisma/client";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { auditUpdate } from "@/lib/audit";
import { hasPermission, Permissions } from "@/lib/rbac";
import { preventCentreIdInjection } from "@/lib/tenancy";
import { tenancyErrorResponse } from "@/lib/academic/route-helpers";
import { writeCentreId } from "@/lib/centre-scope";
import {
  EFFECTIVE_GROUP_SIZE,
  GROUP_SIZE_CEILING,
  GROUP_SIZE_WARNING_TEXT,
  parseTutoringSettingsInput,
  readTutoringSettings,
} from "@/lib/tutoring/capacity";

const asObject = (v: Prisma.JsonValue | null): Prisma.JsonObject =>
  v !== null && typeof v === "object" && !Array.isArray(v) ? v : {};

export async function GET(_request: NextRequest): Promise<NextResponse> {
  const session = await auth();
  if (!session?.user.centerId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const centre = await prisma.center.findUnique({ where: { id: session.user.centerId }, select: { settings: true } });
  return NextResponse.json({
    tutoring: readTutoringSettings(centre?.settings ?? null),
    limits: { groupSizeCeiling: GROUP_SIZE_CEILING, effectiveGroupSize: EFFECTIVE_GROUP_SIZE },
  });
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
    const parsed = parseTutoringSettingsInput(body);
    if (!parsed.ok) return NextResponse.json({ error: parsed.error }, { status: 400 });

    const centre = await prisma.center.findUnique({ where: { id: centreId }, select: { settings: true } });
    const current = asObject(centre?.settings ?? null);
    const tutoring: Prisma.JsonObject = { ...parsed.value };
    await prisma.center.update({ where: { id: centreId }, data: { settings: { ...current, tutoring } } });

    await auditUpdate(
      session.user.id,
      session.user.name ?? "Unknown",
      session.user.role as Role,
      "CenterSettings",
      centreId,
      { tutoring: current.tutoring ?? null },
      { tutoring },
      centreId,
      clientIp(request),
    );

    return NextResponse.json({
      tutoring: parsed.value,
      warnings: parsed.warnings,
      warningText: parsed.warnings.map((w) => GROUP_SIZE_WARNING_TEXT[w]),
    });
  } catch (error) {
    const tenancy = tenancyErrorResponse(error);
    if (tenancy) return tenancy;
    console.error("Error updating centre settings:", error);
    return NextResponse.json({ error: "Failed to update settings" }, { status: 500 });
  }
}
