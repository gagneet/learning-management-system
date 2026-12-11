// @featuretrace:tutor-student-scope — Read/update the AUD-logic-3 switch: do tutors see only their own students?
// Layer: router
// Data flow: Centre Settings → GET/PUT /api/academic/centre-settings/tutor-student-scope → Center.settings.tutorsSeeOwnStudentsOnly (centre-scoped)
// Related: lib/tutor-student-access.ts, components/TutorStudentScopeForm.tsx, app/admin/settings/page.tsx
// Table: Center
// Tests: tests/api/tutor-student-scope.test.ts
import { clientIp } from "@/lib/request-ip";
import { NextRequest, NextResponse } from "next/server";
import type { Prisma, Role } from "@prisma/client";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { auditUpdate } from "@/lib/audit";
import { hasPermission, Permissions } from "@/lib/rbac";
import { preventCentreIdInjection } from "@/lib/tenancy";
import { tenancyErrorResponse } from "@/lib/academic/route-helpers";
import { parseTutorsOwnOnlyInput, readTutorsOwnOnly } from "@/lib/tutor-student-access";
import { writeCentreId } from "@/lib/centre-scope";

const asObject = (v: Prisma.JsonValue | null): Prisma.JsonObject =>
  v !== null && typeof v === "object" && !Array.isArray(v) ? v : {};

export async function GET(): Promise<NextResponse> {
  const session = await auth();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (!session.user.centerId) return NextResponse.json({ error: "No centre selected" }, { status: 403 });
  if (!hasPermission(session, Permissions.TUTOR_STUDENT_SCOPE_MANAGE)) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  const centre = await prisma.center.findUnique({ where: { id: session.user.centerId }, select: { settings: true } });
  return NextResponse.json({ tutorsSeeOwnStudentsOnly: readTutorsOwnOnly(centre?.settings ?? null) });
}

export async function PUT(request: NextRequest): Promise<NextResponse> {
  const session = await auth();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (!session.user.centerId) return NextResponse.json({ error: "No centre selected" }, { status: 403 });
  if (!hasPermission(session, Permissions.TUTOR_STUDENT_SCOPE_MANAGE)) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  try {
    const body: unknown = await request.json();
    preventCentreIdInjection(body);
    const parsed = parseTutorsOwnOnlyInput(body);
    if (!parsed.ok) return NextResponse.json({ error: parsed.error }, { status: 400 });
    // OPS-12: a super admin writes to the centre picked on Centre Settings (?centreId=); everyone else to their own.
    const centreId = await writeCentreId(session, request);
    if (!centreId) return NextResponse.json({ error: "Centre not found" }, { status: 404 });

    const centre = await prisma.center.findUnique({ where: { id: centreId }, select: { settings: true } });
    const current = asObject(centre?.settings ?? null);
    const tutorsSeeOwnStudentsOnly = parsed.value;
    await prisma.center.update({ where: { id: centreId }, data: { settings: { ...current, tutorsSeeOwnStudentsOnly } } });
    await auditUpdate(
      session.user.id,
      session.user.name ?? "Unknown",
      session.user.role as Role,
      "CenterSettings",
      centreId,
      { tutorsSeeOwnStudentsOnly: readTutorsOwnOnly(current) },
      { tutorsSeeOwnStudentsOnly },
      centreId,
      clientIp(request),
    );
    return NextResponse.json({ tutorsSeeOwnStudentsOnly });
  } catch (error) {
    const tenancy = tenancyErrorResponse(error);
    if (tenancy) return tenancy;
    console.error("Error updating tutor student scope:", error);
    return NextResponse.json({ error: "Failed to update settings" }, { status: 500 });
  }
}
