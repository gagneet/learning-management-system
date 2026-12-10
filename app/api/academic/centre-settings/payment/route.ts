// @featuretrace:payment-instructions — Read/update how families pay (bank transfer, BPAY, at the centre), saved in Center.settings.payment.
// Layer: router
// Data flow: Centre Settings → GET/PUT /api/academic/centre-settings/payment → Center.settings.payment (centre-scoped)
// Related: lib/payment-instructions.ts, components/PaymentInstructionsForm.tsx, app/admin/settings/page.tsx
// Table: Center
// Tests: tests/api/payment-instructions.test.ts
import { clientIp } from "@/lib/request-ip";
import { NextRequest, NextResponse } from "next/server";
import type { Prisma, Role } from "@prisma/client";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { auditUpdate } from "@/lib/audit";
import { hasPermission, Permissions } from "@/lib/rbac";
import { preventCentreIdInjection } from "@/lib/tenancy";
import { tenancyErrorResponse } from "@/lib/academic/route-helpers";
import { parsePaymentInstructionsInput, readPaymentInstructions } from "@/lib/payment-instructions";
import { writeCentreId } from "@/lib/centre-scope";

const asObject = (v: Prisma.JsonValue | null): Prisma.JsonObject =>
  v !== null && typeof v === "object" && !Array.isArray(v) ? v : {};

export async function GET(): Promise<NextResponse> {
  const session = await auth();
  if (!session?.user.centerId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (!hasPermission(session, Permissions.CENTRE_SETTINGS_MANAGE)) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  const centre = await prisma.center.findUnique({ where: { id: session.user.centerId }, select: { settings: true } });
  return NextResponse.json({ payment: readPaymentInstructions(centre?.settings ?? null) });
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
    const parsed = parsePaymentInstructionsInput(body);
    if (!parsed.ok) return NextResponse.json({ error: parsed.error }, { status: 400 });

    const centre = await prisma.center.findUnique({ where: { id: centreId }, select: { settings: true } });
    const current = asObject(centre?.settings ?? null);
    const payment = parsed.value;
    await prisma.center.update({ where: { id: centreId }, data: { settings: { ...current, payment: { ...payment } } } });

    await auditUpdate(
      session.user.id,
      session.user.name ?? "Unknown",
      session.user.role as Role,
      "CenterSettings",
      centreId,
      { payment: readPaymentInstructions(current) },
      { payment },
      centreId,
      clientIp(request),
    );
    return NextResponse.json({ payment });
  } catch (error) {
    const tenancy = tenancyErrorResponse(error);
    if (tenancy) return tenancy;
    console.error("Error updating payment instructions:", error);
    return NextResponse.json({ error: "Failed to update settings" }, { status: 500 });
  }
}
