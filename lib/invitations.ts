// @featuretrace:people — R2-5c: invitation rules (pure): a 256-bit token whose sha256 alone is stored, its life, the password rule.
// Layer: domain
// Data flow: invite route → newInviteToken → Invitation.tokenHash; /invite/[token] + accept route → hashToken lookup, passwordProblem (centre-scoped)
// Related: app/api/v1/people/[id]/invite/route.ts, app/api/invitations/accept/route.ts, app/invite/[token]/page.tsx
// Tests: tests/api/invitations.test.ts
import { createHash, randomBytes } from "node:crypto";

/** Days an invitation link works. */
export const INVITE_DAYS = 7;
export const PASSWORD_MIN = 10;
/** One calm answer for an unknown, used or expired link, or a deactivated account: no detail on which. */
export const INVITE_GONE = "This link has expired or has already been used. Ask your centre to send a new one.";

export const hashToken = (token: string): string => createHash("sha256").update(token).digest("hex");

/** The token goes in the link (once); only its hash is saved. */
export function newInviteToken(): { token: string; tokenHash: string } {
  const token = randomBytes(32).toString("base64url");
  return { token, tokenHash: hashToken(token) };
}

/** Why this password can't be used, or null. */
export function passwordProblem(password: string, email: string): string | null {
  if (password.length < PASSWORD_MIN) return `Use at least ${PASSWORD_MIN} characters.`;
  if (password.trim().toLowerCase() === email.trim().toLowerCase()) return "Don't use your email address as your password.";
  return null;
}
