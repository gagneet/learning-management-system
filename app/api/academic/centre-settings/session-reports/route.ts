// @featuretrace:session-report — WF-3f: the centre switch "review session reports before families see them" (default on).
// Layer: router
// Data flow: admin settings page → PUT /api/academic/centre-settings/session-reports → Center.settings.reviewSessionReports (centre-scoped)
// Related: lib/tutoring/session-report.ts
//          components/tutoring/ReviewReportsForm.tsx
// Table: Center
// Tests: tests/api/session-report.test.ts
import { NextRequest, NextResponse } from "next/server";
import type { Prisma, Role } from "@prisma/client";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { auditUpdate } from "@/lib/audit";
import { clientIp } from "@/lib/request-ip";
import { hasPermission, Permissions } from "@/lib/rbac";
import { preventCentreIdInjection } from "@/lib/tenancy";
import { tenancyErrorResponse } from "@/lib/academic/route-helpers";
import { parseReviewReportsInput, readReviewReports } from "@/lib/tutoring/session-report";
import { writeCentreId } from "@/lib/centre-scope";

const asObject = (v: Prisma.JsonValue | null): Prisma.JsonObject => (v !== null && typeof v === "object" && !Array.isArray(v) ? v : {});

/** Centre admins only: the reviewers (supervisors) do not switch their own review off. */
export async function PUT(request: NextRequest): Promise<NextResponse> {
  const session = await auth();
  if (!session?.user.centerId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (!hasPermission(session, Permissions.CENTRE_SETTINGS_MANAGE)) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  // OPS-12: a super admin writes to the centre picked on Centre Settings (?centreId=, never the body); everyone else to their own.
  const centreId = await writeCentreId(session, request);
  if (!centreId) return NextResponse.json({ error: "Centre not found" }, { status: 404 });
  try {
    const body: unknown = await request.json().catch(() => null);
    preventCentreIdInjection(body);
    const parsed = parseReviewReportsInput(body);
    if (!parsed.ok) return NextResponse.json({ error: parsed.error }, { status: 400 });
    const centre = await prisma.center.findUnique({ where: { id: centreId }, select: { settings: true } });
    const current = asObject(centre?.settings ?? null);
    const reviewSessionReports = parsed.value;
    await prisma.center.update({ where: { id: centreId }, data: { settings: { ...current, reviewSessionReports } } });
    await auditUpdate(
      session.user.id,
      session.user.name ?? "Unknown",
      session.user.role as Role,
      "CenterSettings",
      centreId,
      { reviewSessionReports: readReviewReports(current) },
      { reviewSessionReports },
      centreId,
      clientIp(request),
    );
    return NextResponse.json({ reviewSessionReports });
  } catch (error) {
    const tenancy = tenancyErrorResponse(error);
    if (tenancy) return tenancy;
    console.error("Error updating session report review setting:", error);
    return NextResponse.json({ error: "Failed to update settings" }, { status: 500 });
  }
}
