// @featuretrace:people — R2-5b: "Add staff": a tutor, assessor, supervisor or finance admin (centre admin), or a centre admin
// (super admin), in the caller's centre, audited.
// Layer: router
// Data flow: POST body → familyRequest(STAFF_MANAGERS) → canAssignRole → personFields(STAFF) → prisma.user.create → auditCreate (centre-scoped)
// Related: lib/staff.ts, lib/people-db.ts, app/admin/users/staff/new/page.tsx
// Tests: tests/api/staff.test.ts
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { auditCreate } from "@/lib/audit";
import { clientIp } from "@/lib/request-ip";
import { isUniqueViolation } from "@/lib/academic/route-helpers";
import { personFields } from "@/lib/people";
import { familyRequest, unusablePassword } from "@/lib/people-db";
import { canAssignRole, isStaffRole, STAFF_MANAGERS } from "@/lib/staff";

export async function POST(request: Request) {
  const r = await familyRequest(request, STAFF_MANAGERS);
  if ("res" in r) return r.res;
  const { user, body, todayKey } = r.ok;
  const { role, ...rest } = body;
  if (typeof role !== "string" || !isStaffRole(role)) return NextResponse.json({ error: "Pick a staff role." }, { status: 400 });
  if (!canAssignRole(user.role, role)) return NextResponse.json({ error: "Only a super admin can add a centre admin." }, { status: 403 });
  const f = personFields(rest, "STAFF", todayKey, true);
  if ("error" in f) return NextResponse.json({ error: f.error }, { status: 400 });
  const { name, email, phone = null } = f.data as { name: string; email: string; phone?: string | null };

  if (await prisma.user.findUnique({ where: { email }, select: { id: true } })) {
    return NextResponse.json({ error: "Someone already uses that email address." }, { status: 409 });
  }
  try {
    const created = await prisma.user.create({
      data: { name, email, phone, role, centerId: user.centerId, password: await unusablePassword() },
      select: { id: true, name: true, email: true, role: true, centerId: true },
    });
    await auditCreate(user.id, user.name ?? "", user.role, "User", created.id, { name, email, phone, role }, user.centerId, clientIp(request));
    return NextResponse.json({ data: created }, { status: 201 });
  } catch (e) {
    if (isUniqueViolation(e)) return NextResponse.json({ error: "Someone already uses that email address." }, { status: 409 });
    throw e;
  }
}
