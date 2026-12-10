// @featuretrace:school-terms — Read/update the centre's school term dates (R2-4): this year and next, pre-filled from NSW.
// Layer: router
// Data flow: SchoolTermsForm → GET/PUT /api/academic/centre-settings/terms → Center.settings.terms[year] (centre-scoped)
// Related: lib/academic/school-terms.ts, components/SchoolTermsForm.tsx, app/admin/settings/page.tsx
// Table: Center
// Tests: tests/api/school-terms.test.ts
import { clientIp } from "@/lib/request-ip";
import { NextRequest, NextResponse } from "next/server";
import type { Prisma, Role } from "@prisma/client";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { auditUpdate } from "@/lib/audit";
import { hasPermission, Permissions } from "@/lib/rbac";
import { preventCentreIdInjection } from "@/lib/tenancy";
import { centreTimezone, tenancyErrorResponse, zonedParts } from "@/lib/academic/route-helpers";
import { parseTermsInput, termsFor } from "@/lib/academic/school-terms";
import { writeCentreId } from "@/lib/centre-scope";

const asObject = (v: Prisma.JsonValue | null | undefined): Prisma.JsonObject =>
  v !== null && v !== undefined && typeof v === "object" && !Array.isArray(v) ? v : {};

export async function GET(): Promise<NextResponse> {
  const session = await auth();
  if (!session?.user.centerId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (!hasPermission(session, Permissions.CENTRE_SETTINGS_MANAGE)) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  const [centre, tz] = await Promise.all([
    prisma.center.findUnique({ where: { id: session.user.centerId }, select: { settings: true } }),
    centreTimezone(session.user.centerId),
  ]);
  const year = zonedParts(new Date(), tz).year;
  return NextResponse.json({ years: [year, year + 1].map((y) => ({ year: y, ...termsFor(centre?.settings ?? null, y) })) });
}

export async function PUT(request: NextRequest): Promise<NextResponse> {
  const session = await auth();
  if (!session?.user.centerId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (!hasPermission(session, Permissions.CENTRE_SETTINGS_MANAGE)) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  // OPS-12: a super admin writes to the centre picked on Centre Settings (?centreId=, never the body); everyone else to their own.
  const centreId = await writeCentreId(session, request);
  if (!centreId) return NextResponse.json({ error: "Centre not found" }, { status: 404 });
  try {
    const body: unknown = await request.json();
    preventCentreIdInjection(body);
    const parsed = parseTermsInput(body);
    if (!parsed.ok) return NextResponse.json({ error: parsed.error }, { status: 400 });

    const key = String(parsed.year);
    const terms = parsed.terms.map((t) => ({ ...t }));
    // Read-modify-write under a row lock, so two saves (e.g. this year and next) can't drop each other's dates.
    const before = await prisma.$transaction(async (tx) => {
      await tx.$queryRaw`SELECT id FROM "Center" WHERE id = ${centreId} FOR UPDATE`;
      const centre = await tx.center.findUnique({ where: { id: centreId }, select: { settings: true } });
      const current = asObject(centre?.settings);
      const prior = asObject(current.terms as Prisma.JsonValue | undefined);
      await tx.center.update({ where: { id: centreId }, data: { settings: { ...current, terms: { ...prior, [key]: terms } } } });
      return prior;
    });

    await auditUpdate(
      session.user.id,
      session.user.name ?? "Unknown",
      session.user.role as Role,
      "CenterSettings",
      centreId,
      { terms: { [key]: before[key] ?? null } },
      { terms: { [key]: terms } },
      centreId,
      clientIp(request),
    );
    return NextResponse.json({ year: parsed.year, terms: parsed.terms, isDefault: false });
  } catch (error) {
    const tenancy = tenancyErrorResponse(error);
    if (tenancy) return tenancy;
    console.error("Error updating school terms:", error);
    return NextResponse.json({ error: "Failed to update term dates" }, { status: 500 });
  }
}
