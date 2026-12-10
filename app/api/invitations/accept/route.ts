// @featuretrace:people — R2-5c: accept an invitation (no sign-in): the token's hash finds it; unused, unexpired, account active;
// the password is set and the link is used in one atomic step.
// Layer: router
// Data flow: POST { token, password } → hashToken → Invitation → passwordProblem → $transaction(updateMany usedAt null → user.password) → auditUpdate (centre-scoped)
// Related: lib/invitations.ts, app/invite/[token]/page.tsx, app/api/v1/people/[id]/invite/route.ts, lib/password-reset.ts (OPS-11 reset links)
// Tests: tests/api/invitations.test.ts
import bcrypt from "bcryptjs";
import { NextResponse } from "next/server";
import type { Role } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { auditUpdate } from "@/lib/audit";
import { clientIp } from "@/lib/request-ip";
import { signInBlocked } from "@/lib/people";
import { hashToken, INVITE_GONE, passwordProblem } from "@/lib/invitations";

const gone = () => NextResponse.json({ error: INVITE_GONE }, { status: 410 });

export async function POST(request: Request) {
  const body = (await request.json().catch(() => null)) as { token?: unknown; password?: unknown } | null;
  const token = typeof body?.token === "string" ? body.token : "";
  const password = typeof body?.password === "string" ? body.password : "";
  if (!token) return gone();

  // The lookup compares hashes: the token itself is never stored.
  const inv = await prisma.invitation.findUnique({
    where: { tokenHash: hashToken(token) },
    select: { id: true, userId: true, centreId: true, createdById: true, expiresAt: true, usedAt: true, user: { select: { name: true, email: true, role: true, deactivatedAt: true } } },
  });
  const now = new Date();
  if (!inv || inv.usedAt || inv.expiresAt <= now || signInBlocked(inv.user)) return gone();

  const problem = passwordProblem(password, inv.user.email);
  if (problem) return NextResponse.json({ error: problem }, { status: 400 });
  const hash = await bcrypt.hash(password, 10);

  const used = await prisma.$transaction(async (tx) => {
    // Single-use: only the request that flips usedAt from null sets the password.
    const { count } = await tx.invitation.updateMany({ where: { id: inv.id, usedAt: null, expiresAt: { gt: now } }, data: { usedAt: now } });
    if (!count) return false;
    // OPS-11: stamping the change ends the person's other sessions at their next refresh (lib/auth.ts).
    await tx.user.update({ where: { id: inv.userId }, data: { password: hash, passwordChangedAt: now } });
    return true;
  });
  if (!used) return gone();

  await auditUpdate(inv.userId, inv.user.name, inv.user.role as Role, "User", inv.userId, { invitation: inv.id }, { passwordSetBy: inv.createdById === inv.userId ? "forgot-password" : "invitation", invitation: inv.id }, inv.centreId, clientIp(request));
  return NextResponse.json({ ok: true });
}
