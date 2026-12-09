// @featuretrace:people — R2-5a: edit a parent or student (name, email, phone, birth date, school year) or deactivate / reactivate them.
// Layer: router
// Data flow: PATCH body → familyRequest → person (same centre, PARENT/STUDENT) → personFields + active → prisma.user.update → auditUpdate (centre-scoped)
// Related: lib/people.ts, lib/people-db.ts, lib/auth.ts (signInBlocked), app/admin/users/[id]/page.tsx
// Tests: tests/api/people.test.ts
import { NextResponse } from "next/server";
import type { Prisma, Role } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { auditUpdate } from "@/lib/audit";
import { clientIp } from "@/lib/request-ip";
import { isUniqueViolation } from "@/lib/academic/route-helpers";
import { FAMILY_ROLES, personFields, type FamilyRole } from "@/lib/people";
import { familyRequest } from "@/lib/people-db";

const EDITABLE = new Set(["name", "email", "phone", "dateOfBirth", "schoolYear", "active"]);

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const r = await familyRequest(request);
  if ("res" in r) return r.res;
  const { user, body, todayKey } = r.ok;
  const { id } = await params;

  const unknown = Object.keys(body).filter((k) => !EDITABLE.has(k));
  if (unknown.length) return NextResponse.json({ error: `These can't be changed here: ${unknown.join(", ")}.` }, { status: 400 });

  const person = await prisma.user.findUnique({
    where: { id },
    select: { id: true, role: true, centerId: true, name: true, email: true, phone: true, dateOfBirth: true, foundationYear: true, deactivatedAt: true },
  });
  if (!person || person.centerId !== user.centerId) return NextResponse.json({ error: "Person not found." }, { status: 404 });
  if (!(FAMILY_ROLES as readonly string[]).includes(person.role)) {
    return NextResponse.json({ error: "Staff accounts are managed by a centre admin." }, { status: 403 });
  }

  const f = personFields(body, person.role as FamilyRole, todayKey, false);
  if ("error" in f) return NextResponse.json({ error: f.error }, { status: 400 });
  const data: Prisma.UserUpdateInput = { ...f.data };
  if ("active" in body) {
    if (typeof body.active !== "boolean") return NextResponse.json({ error: "Invalid request." }, { status: 400 });
    if (person.id === user.id) return NextResponse.json({ error: "You can't deactivate your own account." }, { status: 400 });
    // Deactivating keeps the record and its history; it only stops sign-in and drops them from pickers.
    if (body.active === !!person.deactivatedAt) data.deactivatedAt = body.active ? null : new Date();
  }
  const keys = Object.keys(data) as (keyof typeof person)[];
  if (keys.length === 0) return NextResponse.json({ data: { id: person.id } });

  if (typeof data.email === "string" && data.email !== person.email && (await prisma.user.findUnique({ where: { email: data.email }, select: { id: true } }))) {
    return NextResponse.json({ error: "Someone already uses that email address." }, { status: 409 });
  }
  try {
    const updated = await prisma.user.update({ where: { id: person.id }, data, select: { id: true, name: true, email: true, deactivatedAt: true } });
    const before = Object.fromEntries(keys.map((k) => [k, person[k]]));
    await auditUpdate(user.id, user.name ?? "", user.role as Role, "User", person.id, before, data, user.centerId, clientIp(request));
    return NextResponse.json({ data: updated });
  } catch (e) {
    if (isUniqueViolation(e)) return NextResponse.json({ error: "Someone already uses that email address." }, { status: 409 });
    throw e;
  }
}
