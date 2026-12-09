// @featuretrace:people — R2-5a: "Add student" under a family: the student joins the parent's centre and links to the parent, audited.
// Layer: router
// Data flow: POST body → familyRequest → parent (same centre, PARENT) → personFields(STUDENT) → prisma.user.create → auditCreate (centre-scoped)
// Related: lib/people.ts, lib/people-db.ts, app/admin/users/[id]/page.tsx
// Tests: tests/api/people.test.ts
import { NextResponse } from "next/server";
import type { AgeTier, Role } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { auditCreate } from "@/lib/audit";
import { clientIp } from "@/lib/request-ip";
import { isUniqueViolation } from "@/lib/academic/route-helpers";
import { getAgeTierFromDateOfBirth } from "@/lib/design/age-tiers";
import { personFields } from "@/lib/people";
import { familyRequest, unusablePassword } from "@/lib/people-db";

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const r = await familyRequest(request);
  if ("res" in r) return r.res;
  const { user, body, todayKey } = r.ok;
  const { id } = await params;

  // Every student is added under a parent, so no student exists without one (R2-5 acceptance).
  const parent = await prisma.user.findUnique({ where: { id }, select: { id: true, role: true, centerId: true, deactivatedAt: true } });
  if (!parent || parent.role !== "PARENT" || parent.centerId !== user.centerId) return NextResponse.json({ error: "Family not found." }, { status: 404 });
  if (parent.deactivatedAt) return NextResponse.json({ error: "This family is deactivated. Reactivate it first." }, { status: 409 });

  const f = personFields(body, "STUDENT", todayKey, true);
  if ("error" in f) return NextResponse.json({ error: f.error }, { status: 400 });
  const { name, email, dateOfBirth, foundationYear = null } = f.data as { name: string; email: string; dateOfBirth: Date; foundationYear?: number | null };

  if (await prisma.user.findUnique({ where: { email }, select: { id: true } })) {
    return NextResponse.json({ error: "Someone already uses that email address." }, { status: 409 });
  }
  try {
    const ageTier = getAgeTierFromDateOfBirth(dateOfBirth).toUpperCase() as AgeTier;
    const student = await prisma.user.create({
      data: { name, email, dateOfBirth, foundationYear, ageTier, role: "STUDENT", parentId: parent.id, centerId: user.centerId, password: await unusablePassword() },
      select: { id: true, name: true, email: true, role: true, parentId: true, centerId: true },
    });
    await auditCreate(
      user.id, user.name ?? "", user.role as Role, "User", student.id,
      { name, email, dateOfBirth: dateOfBirth.toISOString().slice(0, 10), foundationYear, role: "STUDENT", parentId: parent.id },
      user.centerId, clientIp(request),
    );
    return NextResponse.json({ data: student }, { status: 201 });
  } catch (e) {
    if (isUniqueViolation(e)) return NextResponse.json({ error: "Someone already uses that email address." }, { status: 409 });
    throw e;
  }
}
