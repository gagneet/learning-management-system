// @featuretrace:tutoring-consent — Parents give or withdraw consent for their children; centre staff can enter a signed paper form.
// Layer: router
// Data flow: ConsentSettings → GET/POST /api/v1/consents → GuardianConsent + audit (centre from the student, never the body)
// Related: lib/tutoring/consent.ts
//          components/tutoring/ConsentSettings.tsx
// Tests: tests/api/tutoring-consent.test.ts
// @featuretrace:tutor-student-scope — POST: the student through studentReadWhere (parent: own child; leaders: centre) (AUD-simplify-7).
// Layer: router
// Data flow: POST /api/v1/consents → studentReadWhere → GuardianConsent (centre-scoped)
import { clientIp } from "@/lib/request-ip";
import { NextRequest, NextResponse } from "next/server";
import type { ConsentKind, Role } from "@prisma/client";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { createAuditLog } from "@/lib/audit";
import { isOneOf } from "@/lib/academic/route-helpers";
import { CONSENT_KINDS, CONSENT_POLICY_VERSION, activeConsentWhere } from "@/lib/tutoring/consent";
import { studentReadWhere } from "@/lib/tutor-student-access";

const CENTRE_STAFF = new Set(["CENTER_ADMIN", "CENTER_SUPERVISOR"]);

/** Parent: their children's current consents. */
export async function GET(_request: NextRequest) {
  const session = await auth();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { user } = session;
  if (user.role !== "PARENT") return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const children = await prisma.user.findMany({ where: { parentId: user.id, role: "STUDENT" }, select: { id: true, name: true }, orderBy: { name: "asc" } });
  const active = await prisma.guardianConsent.findMany({
    where: { studentId: { in: children.map((c) => c.id) }, granted: true, withdrawnAt: null, policyVersion: CONSENT_POLICY_VERSION },
    select: { studentId: true, kind: true, recordedAt: true },
  });
  const has = (id: string, kind: ConsentKind) => active.some((a) => a.studentId === id && a.kind === kind);
  return NextResponse.json({
    policyVersion: CONSENT_POLICY_VERSION,
    children: children.map((c) => ({ id: c.id, name: c.name, RECORDING: has(c.id, "RECORDING"), WORK_PHOTOS: has(c.id, "WORK_PHOTOS") })),
  });
}

export async function POST(request: NextRequest) {
  const session = await auth();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { user } = session;
  const staff = CENTRE_STAFF.has(user.role) || user.role === "SUPER_ADMIN";
  if (user.role !== "PARENT" && !staff) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
  if (!body || "centreId" in body || "centerId" in body) return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  const { studentId, kind, granted } = body;
  if (typeof studentId !== "string" || typeof granted !== "boolean") {
    return NextResponse.json({ error: "studentId and granted (true/false) are required" }, { status: 400 });
  }
  if (!isOneOf(CONSENT_KINDS, kind)) return NextResponse.json({ error: `kind must be one of ${CONSENT_KINDS.join(", ")}` }, { status: 400 });

  // A parent their own child; centre leaders their centre's; super admin any (studentReadWhere, AUD-simplify-7).
  const student = await prisma.user.findFirst({
    where: { AND: [await studentReadWhere(user), { id: studentId }] },
    select: { id: true, name: true, parentId: true, centerId: true },
  });
  if (!student || !student.centerId) return NextResponse.json({ error: "Student not found" }, { status: 404 });
  if (!student.parentId) return NextResponse.json({ error: "This student has no parent or guardian on record to give consent" }, { status: 409 });
  const centreId = student.centerId;
  const guardianId = student.parentId;

  const { previous, row } = await prisma.$transaction(async (tx) => {
    const active = await tx.guardianConsent.findMany({ where: { studentId, ...activeConsentWhere(kind) }, select: { id: true, granted: true } });
    if (!granted && active.length) {
      await tx.guardianConsent.updateMany({ where: { studentId, ...activeConsentWhere(kind) }, data: { withdrawnAt: new Date() } });
    }
    if (granted && active.length) return { previous: true, row: null }; // already in force: nothing to record
    const created = await tx.guardianConsent.create({
      data: {
        centreId,
        studentId,
        guardianId,
        kind,
        granted,
        policyVersion: CONSENT_POLICY_VERSION,
        recordedById: user.role === "PARENT" ? null : user.id,
      },
    });
    return { previous: active.length > 0, row: created };
  });
  if (!row) return NextResponse.json({ granted: true, unchanged: true });

  await createAuditLog({
    userId: user.id,
    userName: user.name ?? "",
    userRole: user.role as Role,
    action: granted && !previous ? "CREATE" : "UPDATE",
    resourceType: "GuardianConsent",
    resourceId: row.id,
    beforeState: { granted: previous },
    // guardianId here keeps who consented in the audit trail even if the guardian account (and, by cascade, the row) is later deleted.
    afterState: { studentId, guardianId, kind, granted, policyVersion: CONSENT_POLICY_VERSION, onBehalfOfGuardian: user.role !== "PARENT" },
    centreId,
    ipAddress: clientIp(request),
  });
  return NextResponse.json({ id: row.id, granted }, { status: 201 });
}
