// @featuretrace:forgot-password — OPS-11: the work behind "Forgot password?", run after the response so the answer and its
// timing are the same for every address. Rate limits count stored rows (they hold across PM2 processes).
// Layer: service
// Data flow: route after() → PasswordResetRequest (limits; no address kept) → User (active) → Invitation (sha256, 30 min, older revoked)
//            → sendEmail → auditCreate (global request; the invitation is centre-scoped)
// Related: app/api/auth/forgot-password/route.ts, lib/invitations.ts, app/api/invitations/accept/route.ts, app/forgot-password/page.tsx
// Tests: tests/api/forgot-password.test.ts
import type { Role } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { auditCreate } from "@/lib/audit";
import { sendEmail } from "@/lib/email";
import { signInBlocked } from "@/lib/people";
import { newInviteToken } from "@/lib/invitations";

/** Minutes a reset link works. */
export const RESET_MINUTES = 30;
export const PER_ADDRESS_PER_HOUR = 3;
export const PER_IP_PER_HOUR = 10;
/** The one answer, whatever the address. */
export const FORGOT_SENT = `If that address has an account, we've emailed a link to set a new password. It works once, for ${RESET_MINUTES} minutes.`;

/** Off until outgoing email is set up: the link is hidden and the route answers 404. NEXTAUTH_URL is needed too: the
 * emailed link is built from it, never from the request's Host header (which a caller controls). */
export const forgotPasswordEnabled = (): boolean => Boolean(process.env.EMAIL_SERVER_HOST && process.env.NEXTAUTH_URL);

/** The address as typed (trimmed), or null when it can't be one: no lookup is done for it. */
export function resetAddress(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const email = value.trim().toLowerCase(); // stored addresses are lower-case
  return email.length <= 254 && /^[^\s@]+@[^\s@]+$/.test(email) ? email : null;
}

/**
 * One request: always recorded (that's what the limits count); a link is issued only for an active account under both
 * limits. Nothing about the outcome reaches the person who asked.
 */
export async function issuePasswordReset(email: string, ip: string | undefined, origin: string): Promise<void> {
  const now = new Date();
  const hourAgo = new Date(now.getTime() - 3_600_000);
  const ipAddress = ip ?? null; // no proxy-set IP: one shared bucket (fails closed)
  await prisma.passwordResetRequest.deleteMany({ where: { createdAt: { lt: new Date(now.getTime() - 86_400_000) } } });

  const user = await prisma.user.findUnique({ where: { email }, select: { id: true, name: true, email: true, role: true, centerId: true, deactivatedAt: true } });
  // ponytail: count-then-insert isn't atomic, so a burst of parallel requests can pass a limit by a few; nginx's API limit caps it.
  const [byIp, byAddress] = await Promise.all([
    prisma.passwordResetRequest.count({ where: { ipAddress, createdAt: { gt: hourAgo } } }),
    user ? prisma.passwordResetRequest.count({ where: { userId: user.id, createdAt: { gt: hourAgo } } }) : 0,
  ]);
  await prisma.passwordResetRequest.create({ data: { userId: user?.id ?? null, ipAddress } });
  if (!user || signInBlocked(user) || byIp >= PER_IP_PER_HOUR || byAddress >= PER_ADDRESS_PER_HOUR) return;

  const { token, tokenHash } = newInviteToken();
  const invitation = await prisma.$transaction(async (tx) => {
    // The newest link is the only one that works.
    await tx.invitation.updateMany({ where: { userId: user.id, usedAt: null, expiresAt: { gt: now } }, data: { expiresAt: now } });
    return tx.invitation.create({
      data: { userId: user.id, centreId: user.centerId, tokenHash, expiresAt: new Date(now.getTime() + RESET_MINUTES * 60_000), createdById: user.id },
      select: { id: true, expiresAt: true },
    });
  });
  const emailed = await sendEmail({
    to: user.email,
    subject: "Set a new password for AetherLearn",
    text: `Hello ${user.name},\n\nSomeone asked to set a new password for your AetherLearn account (${user.email}). Choose one here:\n\n${origin}/invite/${token}\n\nThe link works once and expires in ${RESET_MINUTES} minutes. If you didn't ask, ignore this email: your password stays the same.`,
  });
  await auditCreate(user.id, user.name, user.role as Role, "Invitation", invitation.id, { reason: "forgot-password", expiresAt: invitation.expiresAt, emailed }, user.centerId, ip);
}
