// @featuretrace:session-close-settings — A centre's own reopen window and wrap-up expiry: 1 up to the organisation's value (centre admin, supervisor).
// Layer: router
// Data flow: Centre Settings → GET/PUT /api/academic/centre-settings/session-close → Center.settings.sessionClose (centre-scoped)
// Related: lib/tutoring/close-settings.ts, components/tutoring/SessionCloseSettingsForm.tsx
// Table: Center
// Tests: tests/api/close-settings.test.ts
import { NextRequest, NextResponse } from "next/server";
import type { Prisma, Role } from "@prisma/client";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { auditUpdate } from "@/lib/audit";
import { clientIp } from "@/lib/request-ip";
import { hasPermission, Permissions } from "@/lib/rbac";
import { preventCentreIdInjection } from "@/lib/tenancy";
import { tenancyErrorResponse } from "@/lib/academic/route-helpers";
import { effectiveCloseSettings, orgCloseSettings, parseCentreCloseInput, readCentreOverride } from "@/lib/tutoring/close-settings";
import { writeCentreId } from "@/lib/centre-scope";

const asObject = (v: Prisma.JsonValue | null): Prisma.JsonObject =>
  v !== null && typeof v === "object" && !Array.isArray(v) ? v : {};

async function load(centreId: string) {
  const [organisation, centre] = await Promise.all([
    orgCloseSettings(),
    prisma.center.findUnique({ where: { id: centreId }, select: { settings: true } }),
  ]);
  const settings = asObject(centre?.settings ?? null);
  const override = readCentreOverride(settings);
  return { organisation, override, settings };
}

export async function GET(): Promise<NextResponse> {
  const session = await auth();
  if (!session?.user.centerId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (!hasPermission(session, Permissions.SESSION_CLOSE_SETTINGS_MANAGE)) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  const { organisation, override } = await load(session.user.centerId);
  return NextResponse.json({ organisation, override, effective: effectiveCloseSettings(organisation, override) });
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
    const { organisation, override, settings } = await load(centreId);
    const parsed = parseCentreCloseInput(body, organisation);
    if (!parsed.ok) return NextResponse.json({ error: parsed.error }, { status: 400 });
    const sessionClose = { ...parsed.value };
    await prisma.center.update({ where: { id: centreId }, data: { settings: { ...settings, sessionClose } } });
    await auditUpdate(
      session.user.id,
      session.user.name ?? "Unknown",
      session.user.role as Role,
      "CenterSettings",
      centreId,
      { sessionClose: override },
      { sessionClose },
      centreId,
      clientIp(request),
    );
    return NextResponse.json({ organisation, override: sessionClose, effective: effectiveCloseSettings(organisation, sessionClose) });
  } catch (error) {
    const tenancy = tenancyErrorResponse(error);
    if (tenancy) return tenancy;
    console.error("Error updating centre session-close settings:", error);
    return NextResponse.json({ error: "Failed to update settings" }, { status: 500 });
  }
}
