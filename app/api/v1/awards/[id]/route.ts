// @featuretrace:awards-catalogue — AUD-ui-3: read, change, archive or delete one prize (rbac, centre from the session, audited).
// Layer: router
// Data flow: GET → catalogueWhere (+ shelf only for students and parents) → Award (+ redemptions by redemptionWhere for deciders)
//            PATCH → rbac REWARD_CATALOGUE_MANAGE → catalogueWhere (else 404) → parseAward → update → auditUpdate
//            DELETE → rbac → catalogueWhere (else 404) → 409 once chosen (archive instead) → delete → auditDelete (centre-scoped)
// Related: lib/rewards/catalogue.ts, lib/rewards/redemptions.ts
// Tests: tests/api/awards-catalogue.test.ts
import { clientIp } from "@/lib/request-ip";
import { NextRequest, NextResponse } from "next/server";
import type { Role } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/auth";
import { hasPermission, Permissions } from "@/lib/rbac";
import { auditDelete, auditUpdate } from "@/lib/audit";
import { catalogueWhere, parseAward } from "@/lib/rewards/catalogue";
import { redemptionWhere } from "@/lib/rewards/redemptions";

type Ctx = { params: Promise<{ id: string }> };
const fail = (error: string, status: number) => NextResponse.json({ success: false, error }, { status });
const NOT_FOUND = "Award not found";

// GET /api/v1/awards/:id - One prize; students and parents only see it while it is on the shelf.
export async function GET(_request: NextRequest, { params }: Ctx) {
  const session = await auth();
  if (!session) return fail("Unauthorized", 401);
  const { user } = session;
  const { id } = await params;
  const family = user.role === "STUDENT" || user.role === "PARENT";
  const decider = hasPermission(session, Permissions.REWARD_REDEMPTION_DECIDE);

  const award = await prisma.award.findFirst({
    where: { id, ...catalogueWhere(user), ...(family && { isActive: true }) },
    include: {
      centre: { select: { id: true, name: true } },
      redemptions: decider && {
        where: await redemptionWhere(user),
        include: { student: { select: { id: true, name: true, email: true } } },
        orderBy: { redeemedAt: "desc" },
        take: 10,
      },
      _count: { select: { redemptions: true } },
    },
  });
  if (!award) return fail(NOT_FOUND, 404);
  return NextResponse.json({ success: true, data: award });
}

// PATCH /api/v1/awards/:id - Change a prize; { isActive: false } archives it, { isActive: true } puts it back.
export async function PATCH(request: NextRequest, { params }: Ctx) {
  const session = await auth();
  if (!session) return fail("Unauthorized", 401);
  if (!hasPermission(session, Permissions.REWARD_CATALOGUE_MANAGE)) return fail("Forbidden", 403);
  const { user } = session;
  const { id } = await params;

  const existing = await prisma.award.findFirst({ where: { id, ...catalogueWhere(user) } });
  if (!existing) return fail(NOT_FOUND, 404);
  const parsed = parseAward(await request.json().catch(() => null), true);
  if (!parsed.ok) return fail(parsed.error, 400);

  try {
    const updated = await prisma.award.update({ where: { id }, data: parsed.value });
    const before = Object.fromEntries(Object.keys(parsed.value).map((k) => [k, existing[k as keyof typeof parsed.value]]));
    await auditUpdate(user.id, user.name ?? "", user.role as Role, "Award", id, before, parsed.value, existing.centreId, clientIp(request));
    return NextResponse.json({ success: true, data: updated });
  } catch (error) {
    console.error("Error updating award:", error);
    return fail("Failed to update award", 500);
  }
}

// DELETE /api/v1/awards/:id - Only a prize nobody has chosen; one with redemptions keeps its history and is archived instead.
export async function DELETE(request: NextRequest, { params }: Ctx) {
  const session = await auth();
  if (!session) return fail("Unauthorized", 401);
  if (!hasPermission(session, Permissions.REWARD_CATALOGUE_MANAGE)) return fail("Forbidden", 403);
  const { user } = session;
  const { id } = await params;

  const existing = await prisma.award.findFirst({ where: { id, ...catalogueWhere(user) } });
  if (!existing) return fail(NOT_FOUND, 404);
  const chosen = () => fail("Students have chosen this prize, so it can't be deleted. Archive it instead.", 409);
  if ((await prisma.awardRedemption.count({ where: { awardId: id } })) > 0) return chosen();

  try {
    await prisma.award.delete({ where: { id } });
  } catch (error) {
    // A redemption made since the count: the foreign key refuses the delete.
    console.error("Error deleting award:", error);
    return chosen();
  }
  await auditDelete(user.id, user.name ?? "", user.role as Role, "Award", id, { name: existing.name, xpCost: existing.xpCost }, existing.centreId, clientIp(request));
  return NextResponse.json({ success: true, data: null, message: "Award deleted" });
}
