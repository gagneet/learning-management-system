// @featuretrace:people — R2-5c: send an invitation link (first password, or "send a new link" as the reset); older unused links stop working.
// Layer: router
// Data flow: POST → familyRequest → person (same centre, accountBlock, active) → Invitation (sha256 only) → sendEmail | link back once → auditCreate (centre-scoped)
// Related: lib/invitations.ts, lib/staff.ts (accountBlock), app/api/invitations/accept/route.ts, app/admin/users/PeopleForms.tsx (InviteButton)
// Tests: tests/api/invitations.test.ts
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { auditCreate } from "@/lib/audit";
import { clientIp } from "@/lib/request-ip";
import { sendEmail } from "@/lib/email";
import { familyRequest } from "@/lib/people-db";
import { accountBlock } from "@/lib/staff";
import { INVITE_DAYS, newInviteToken } from "@/lib/invitations";

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const r = await familyRequest(request);
  if ("res" in r) return r.res;
  const { user } = r.ok;
  const { id } = await params;

  const person = await prisma.user.findUnique({ where: { id }, select: { id: true, role: true, centerId: true, name: true, email: true, deactivatedAt: true } });
  if (!person || person.centerId !== user.centerId) return NextResponse.json({ error: "Person not found." }, { status: 404 });
  const blocked = accountBlock(user, person);
  if (blocked) return NextResponse.json({ error: blocked }, { status: 403 });
  if (person.deactivatedAt) return NextResponse.json({ error: "Reactivate them first." }, { status: 409 });

  const now = new Date();
  const { token, tokenHash } = newInviteToken();
  const invitation = await prisma.$transaction(async (tx) => {
    // A new link replaces any unused one: only the latest works.
    await tx.invitation.updateMany({ where: { userId: person.id, usedAt: null, expiresAt: { gt: now } }, data: { expiresAt: now } });
    return tx.invitation.create({
      data: { userId: person.id, centreId: person.centerId, tokenHash, expiresAt: new Date(now.getTime() + INVITE_DAYS * 86_400_000), createdById: user.id },
      select: { id: true, expiresAt: true },
    });
  });

  const link = `${process.env.NEXTAUTH_URL ?? new URL(request.url).origin}/invite/${token}`;
  const emailed = await sendEmail({
    to: person.email,
    subject: "Set your password for AetherLearn",
    text: `Hello ${person.name},\n\nYour centre has set up your AetherLearn account (${person.email}). Choose your password here:\n\n${link}\n\nThe link works once and expires in ${INVITE_DAYS} days. If it has expired, ask your centre for a new one.`,
  });
  await auditCreate(user.id, user.name ?? "", user.role, "Invitation", invitation.id, { userId: person.id, expiresAt: invitation.expiresAt, emailed }, person.centerId, clientIp(request));
  // The link is shown to staff only when it wasn't emailed, so they can pass it on themselves.
  return NextResponse.json({ data: { id: invitation.id, expiresAt: invitation.expiresAt, emailed, ...(emailed ? {} : { link }) } }, { status: 201 });
}
