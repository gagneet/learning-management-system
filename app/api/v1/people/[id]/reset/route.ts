// @featuretrace:people — AUD-security-10: the super admin's password reset. A set-password link for someone who already has a
// password, shown once to the super admin (email or not), older unused links cancelled, audited, the person told in the app.
// Layer: router
// Data flow: POST → auth (SUPER_ADMIN only) → person (any centre; accountBlock, active, ownPasswordSet) → Invitation (sha256 only) → auditCreate → notify PASSWORD_RESET_ISSUED → link back once (global)
// Related: app/api/v1/people/[id]/invite/route.ts (staff invitations), lib/invitations.ts, app/admin/users/[id]/page.tsx (ResetButton)
// Tests: tests/api/super-admin-reset.test.ts
import { NextResponse } from "next/server";
import type { Role } from "@prisma/client";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { auditCreate } from "@/lib/audit";
import { clientIp } from "@/lib/request-ip";
import { notify } from "@/lib/notifications-db";
import { ownPasswordSet } from "@/lib/people-db";
import { accountBlock } from "@/lib/staff";
import { INVITE_DAYS, newInviteToken } from "@/lib/invitations";

const json = (body: object, status: number) => NextResponse.json(body, { status });

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth();
  if (!session?.user) return json({ error: "Unauthorized" }, 401);
  const user = { ...session.user, role: session.user.role as Role };
  if (user.role !== "SUPER_ADMIN") return json({ error: "Only a super admin can do this." }, 403);
  const { id } = await params;

  // The platform administrator acts across centres, so the person may be in any centre.
  const person = await prisma.user.findUnique({ where: { id }, select: { id: true, role: true, centerId: true, name: true, deactivatedAt: true, passwordChangedAt: true } });
  if (!person) return json({ error: "Person not found." }, 404);
  // A super admin's own account (and another super admin's) isn't reset here: accountBlock refuses SUPER_ADMIN targets.
  const blocked = accountBlock(user, person);
  if (blocked) return json({ error: blocked }, 403);
  if (person.deactivatedAt) return json({ error: "Reactivate them first." }, 409);
  if (!(await ownPasswordSet(person))) return json({ error: `${person.name} hasn't set a password yet. Send them an invitation instead.` }, 409);

  const now = new Date();
  const { token, tokenHash } = newInviteToken();
  const invitation = await prisma.$transaction(async (tx) => {
    // Only the newest link works.
    await tx.invitation.updateMany({ where: { userId: person.id, usedAt: null, expiresAt: { gt: now } }, data: { expiresAt: now } });
    return tx.invitation.create({
      data: { userId: person.id, centreId: person.centerId, tokenHash, expiresAt: new Date(now.getTime() + INVITE_DAYS * 86_400_000), createdById: user.id },
      select: { id: true, expiresAt: true },
    });
  });
  await auditCreate(user.id, user.name ?? "", user.role, "Invitation", invitation.id, { userId: person.id, expiresAt: invitation.expiresAt, superAdminReset: true }, person.centerId, clientIp(request));
  await notify("PASSWORD_RESET_ISSUED", person.id, {});

  const link = `${process.env.NEXTAUTH_URL ?? new URL(request.url).origin}/invite/${token}`;
  return json({ data: { id: invitation.id, expiresAt: invitation.expiresAt, link } }, 201);
}
