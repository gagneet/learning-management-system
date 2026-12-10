// @featuretrace:mastery-rules — A centre's pass mark and time factor: 20 % below the organisation's minimum up to its maximum (centre admin, supervisor).
// Layer: router
// Data flow: Centre Settings → GET/PUT /api/academic/centre-settings/mastery-rules → Center.settings.masteryRules (centre-scoped)
// Related: lib/tutoring/mastery-rules.ts, components/tutoring/MasteryRulesForm.tsx
// Table: Center
// Tests: tests/api/mastery-rules.test.ts
import { NextRequest, NextResponse } from "next/server";
import type { Prisma, Role } from "@prisma/client";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { auditUpdate } from "@/lib/audit";
import { clientIp } from "@/lib/request-ip";
import { hasPermission, Permissions } from "@/lib/rbac";
import { preventCentreIdInjection } from "@/lib/tenancy";
import { tenancyErrorResponse } from "@/lib/academic/route-helpers";
import { centreBand, centreRules, parseOverrideInput } from "@/lib/tutoring/mastery-rules";
import { centreMasteryRules } from "@/lib/tutoring/mastery-rules-db";
import { writeCentreId } from "@/lib/centre-scope";

const asObject = (v: Prisma.JsonValue | null): Prisma.JsonObject =>
  v !== null && typeof v === "object" && !Array.isArray(v) ? v : {};

export async function GET(): Promise<NextResponse> {
  const session = await auth();
  if (!session?.user.centerId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (!hasPermission(session, Permissions.SESSION_CLOSE_SETTINGS_MANAGE)) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  const { org, own: override, rules } = await centreMasteryRules(session.user.centerId);
  return NextResponse.json({ organisation: org, band: centreBand(org), override, rules });
}

export async function PUT(request: NextRequest): Promise<NextResponse> {
  const session = await auth();
  if (!session?.user.centerId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (!hasPermission(session, Permissions.SESSION_CLOSE_SETTINGS_MANAGE)) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  // OPS-12: a super admin writes to the centre picked on Centre Settings (?centreId=, never the body); everyone else to their own.
  const centreId = await writeCentreId(session, request);
  if (!centreId) return NextResponse.json({ error: "Centre not found" }, { status: 404 });
  try {
    const body: unknown = await request.json().catch(() => null);
    preventCentreIdInjection(body);
    const [{ org, own: override }, centre] = await Promise.all([
      centreMasteryRules(centreId),
      prisma.center.findUnique({ where: { id: centreId }, select: { settings: true } }),
    ]);
    const parsed = parseOverrideInput(body, centreBand(org));
    if (!parsed.ok) return NextResponse.json({ error: parsed.error }, { status: 400 });
    const masteryRules = { ...parsed.value };
    await prisma.center.update({ where: { id: centreId }, data: { settings: { ...asObject(centre?.settings ?? null), masteryRules } } });
    await auditUpdate(
      session.user.id,
      session.user.name ?? "Unknown",
      session.user.role as Role,
      "CenterSettings",
      centreId,
      { masteryRules: override },
      { masteryRules },
      centreId,
      clientIp(request),
    );
    return NextResponse.json({ organisation: org, band: centreBand(org), override: masteryRules, rules: centreRules(org, masteryRules) });
  } catch (error) {
    const tenancy = tenancyErrorResponse(error);
    if (tenancy) return tenancy;
    console.error("Error updating centre mastery rules:", error);
    return NextResponse.json({ error: "Failed to update settings" }, { status: 500 });
  }
}
