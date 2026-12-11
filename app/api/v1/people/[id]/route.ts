// @featuretrace:people — R2-5a: edit a parent or student (name, email, phone, birth date, school year) or deactivate / reactivate them.
// Layer: router
// R2-5b: staff too (centre admin): details, role (upward → ROLE_CHANGE approval), deactivate once nothing is held.
// AUD-security-10: staff below super admin can't change the email of someone else who has their own password (ownPasswordSet):
// a new address plus a set-password link or Forgot password? would hand them the account.
// Data flow: PATCH body → familyRequest → person (same centre, PARENT/STUDENT) → personFields + active → email lock (ownPasswordSet) → prisma.user.update → auditUpdate (centre-scoped)
// Related: lib/people.ts, lib/people-db.ts, lib/auth.ts (signInBlocked), app/admin/users/[id]/page.tsx
// Tests: tests/api/people.test.ts
import { NextResponse } from "next/server";
import type { Prisma, Role } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { auditCreate, auditUpdate } from "@/lib/audit";
import { clientIp } from "@/lib/request-ip";
import { isUniqueViolation } from "@/lib/academic/route-helpers";
import { FAMILY_ROLES, personFields, type FamilyRole } from "@/lib/people";
import { familyRequest, ownPasswordSet, type FamilyRequest } from "@/lib/people-db";
import { accountBlock, canAssignRole, isStaffRole, ROLE_CHANGE_DAYS, roleChange } from "@/lib/staff";
import { heldWork, isLastCentreAdmin } from "@/lib/staff-db";

const EDITABLE = new Set(["name", "email", "phone", "dateOfBirth", "schoolYear", "active", "role"]);
const json = (body: object, status = 200) => NextResponse.json(body, { status });

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const r = await familyRequest(request);
  if ("res" in r) return r.res;
  const { user, body, todayKey } = r.ok;
  const { id } = await params;

  const unknown = Object.keys(body).filter((k) => !EDITABLE.has(k));
  if (unknown.length) return json({ error: `These can't be changed here: ${unknown.join(", ")}.` }, 400);

  const person = await prisma.user.findUnique({
    where: { id },
    select: { id: true, role: true, centerId: true, name: true, email: true, phone: true, dateOfBirth: true, foundationYear: true, deactivatedAt: true, passwordChangedAt: true },
  });
  if (!person || person.centerId !== user.centerId) return json({ error: "Person not found." }, 404);
  const family = (FAMILY_ROLES as readonly string[]).includes(person.role);
  const staff = isStaffRole(person.role);
  // R2-5b: staff are managed by a centre admin (a super admin's account by nobody here); a centre admin's role and account
  // by a super admin only (accountBlock, shared with the R2-5c invite route).
  const blocked = accountBlock(user, person);
  if (blocked) return json({ error: blocked }, 403);

  if ("role" in body) {
    if (Object.keys(body).length > 1) return json({ error: "Change the role on its own." }, 400);
    return changeRole(request, user, person, body.role);
  }

  const f = personFields(body, family ? (person.role as FamilyRole) : "STAFF", todayKey, false);
  if ("error" in f) return json({ error: f.error }, 400);
  const data: Prisma.UserUpdateInput = { ...f.data };
  if ("active" in body) {
    if (typeof body.active !== "boolean") return json({ error: "Invalid request." }, 400);
    if (person.id === user.id) return json({ error: "You can't deactivate your own account." }, 400);
    if (body.active === !!person.deactivatedAt) {
      if (!body.active && staff) {
        if (person.role === "CENTER_ADMIN" && (await isLastCentreAdmin(prisma, person.centerId))) {
          return json({ error: "This is the centre's only centre admin. Make someone else centre admin first." }, 409);
        }
        // Nothing may be stranded: upcoming sessions and claimed marking are handed over first.
        const held = await heldWork(prisma, person.id, person.centerId, new Date());
        if (held.sessions || held.marking) {
          return json({ error: "Hand over their upcoming sessions and marking first.", held }, 409);
        }
      }
      // Deactivating keeps the record and its history; it only stops sign-in and drops them from pickers.
      data.deactivatedAt = body.active ? null : new Date();
    }
  }
  const keys = Object.keys(data) as (keyof typeof person)[];
  if (keys.length === 0) return json({ data: { id: person.id } });

  const newEmail = typeof data.email === "string" && data.email !== person.email ? data.email : null;
  if (newEmail && user.role !== "SUPER_ADMIN" && person.id !== user.id && (await ownPasswordSet(person))) {
    return json({ error: `${person.name} has their own password, so only a super admin can change their email.` }, 409);
  }
  if (newEmail && (await prisma.user.findUnique({ where: { email: newEmail }, select: { id: true } }))) {
    return json({ error: "Someone already uses that email address." }, 409);
  }
  try {
    const updated = await prisma.user.update({ where: { id: person.id }, data, select: { id: true, name: true, email: true, deactivatedAt: true } });
    const before = Object.fromEntries(keys.map((k) => [k, person[k]]));
    await auditUpdate(user.id, user.name ?? "", user.role, "User", person.id, before, data, user.centerId, clientIp(request));
    return json({ data: updated });
  } catch (e) {
    if (isUniqueViolation(e)) return json({ error: "Someone already uses that email address." }, 409);
    throw e;
  }
}

/** R2-5b: down or sideways applies now; up becomes a ROLE_CHANGE approval someone else decides. */
async function changeRole(
  request: Request,
  user: FamilyRequest["user"],
  person: { id: string; role: Role; centerId: string; name: string; deactivatedAt: Date | null },
  to: unknown,
) {
  if (!isStaffRole(person.role)) return json({ error: "Family accounts don't change role: add the person as staff instead." }, 400);
  if (person.id === user.id) return json({ error: "You can't change your own role." }, 400);
  if (typeof to !== "string" || !isStaffRole(to)) return json({ error: "Pick a staff role." }, 400);
  if (!canAssignRole(user.role, to) || (person.role === "CENTER_ADMIN" && user.role !== "SUPER_ADMIN")) {
    return json({ error: "You can't give or take that role." }, 403);
  }
  if (person.deactivatedAt) return json({ error: "Reactivate them first." }, 409);
  if (to === person.role) return json({ data: { id: person.id } });
  if (person.role === "CENTER_ADMIN" && (await isLastCentreAdmin(prisma, person.centerId))) {
    return json({ error: "This is the centre's only centre admin. Make someone else centre admin first." }, 409);
  }

  if (roleChange(person.role, to) === "down") {
    await prisma.user.update({ where: { id: person.id }, data: { role: to } });
    await auditUpdate(user.id, user.name ?? "", user.role, "User", person.id, { role: person.role }, { role: to }, person.centerId, clientIp(request));
    return json({ data: { id: person.id, role: to } });
  }

  const pending = await prisma.approvalRequest.findFirst({
    where: { type: "ROLE_CHANGE", resourceType: "User", resourceId: person.id, status: "PENDING", expiresAt: { gt: new Date() } },
    select: { id: true },
  });
  if (pending) return json({ error: "A role change for them is already waiting for approval." }, 409);
  const approval = await prisma.approvalRequest.create({
    data: {
      type: "ROLE_CHANGE",
      requestedById: user.id,
      requestedByName: user.name || user.email || "Unknown",
      resourceType: "User",
      resourceId: person.id,
      metadata: { from: person.role, to, name: person.name },
      centreId: person.centerId,
      expiresAt: new Date(Date.now() + ROLE_CHANGE_DAYS * 86_400_000),
    },
    select: { id: true },
  });
  await auditCreate(user.id, user.name ?? "", user.role, "ApprovalRequest", approval.id, { type: "ROLE_CHANGE", userId: person.id, from: person.role, to }, person.centerId, clientIp(request));
  return json({ pending: approval.id }, 202);
}
