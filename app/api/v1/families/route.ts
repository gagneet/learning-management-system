// @featuretrace:people — R2-5a: "Add family": a parent account in the caller's centre (centre admin, supervisor), audited.
// Layer: router
// Data flow: POST body → familyRequest → personFields(PARENT) → prisma.user.create (centre from the session) → auditCreate (centre-scoped)
// Related: lib/people.ts, lib/people-db.ts, app/admin/users/families/new/page.tsx
// Tests: tests/api/people.test.ts
import { NextResponse } from "next/server";
import type { Role } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { auditCreate } from "@/lib/audit";
import { clientIp } from "@/lib/request-ip";
import { isUniqueViolation } from "@/lib/academic/route-helpers";
import { personFields } from "@/lib/people";
import { familyRequest, unusablePassword } from "@/lib/people-db";

export async function POST(request: Request) {
  const r = await familyRequest(request);
  if ("res" in r) return r.res;
  const { user, body, todayKey } = r.ok;
  const f = personFields(body, "PARENT", todayKey, true);
  if ("error" in f) return NextResponse.json({ error: f.error }, { status: 400 });
  const { name, email, phone } = f.data as { name: string; email: string; phone?: string | null };

  if (await prisma.user.findUnique({ where: { email }, select: { id: true } })) {
    return NextResponse.json({ error: "Someone already uses that email address." }, { status: 409 });
  }
  try {
    const parent = await prisma.user.create({
      data: { name, email, phone: phone ?? null, role: "PARENT", centerId: user.centerId, password: await unusablePassword() },
      select: { id: true, name: true, email: true, phone: true, role: true, centerId: true },
    });
    await auditCreate(user.id, user.name ?? "", user.role as Role, "User", parent.id, { name, email, phone: phone ?? null, role: "PARENT" }, user.centerId, clientIp(request));
    return NextResponse.json({ data: parent }, { status: 201 });
  } catch (e) {
    if (isUniqueViolation(e)) return NextResponse.json({ error: "Someone already uses that email address." }, { status: 409 });
    throw e;
  }
}
