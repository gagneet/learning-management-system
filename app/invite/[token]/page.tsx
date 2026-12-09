// @featuretrace:people — R2-5c: /invite/[token] (no sign-in): a valid link shows "Choose your password"; anything else one calm message.
// Layer: frontend
// Data flow: token → hashToken → Invitation (unused, unexpired, account active) → InviteForm → POST /api/invitations/accept → /login?password=set (centre-scoped)
// Related: lib/invitations.ts, app/api/invitations/accept/route.ts, app/invite/[token]/InviteForm.tsx, app/login/page.tsx
// Tests: tests/api/invitations.test.ts (route and rules)
import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { signInBlocked } from "@/lib/people";
import { hashToken, INVITE_GONE, PASSWORD_MIN } from "@/lib/invitations";
import { FormPage, FormSection, primaryButton } from "@/components/templates";
import InviteForm from "./InviteForm";

export const dynamic = "force-dynamic";
export const metadata = { title: "Choose your password", robots: { index: false } };

export default async function InvitePage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const inv = await prisma.invitation.findUnique({
    where: { tokenHash: hashToken(token) },
    select: { expiresAt: true, usedAt: true, user: { select: { name: true, email: true, deactivatedAt: true } } },
  });
  if (!inv || inv.usedAt || inv.expiresAt <= new Date() || signInBlocked(inv.user)) {
    return (
      <FormPage title="This link can't be used">
        <p className="text-ink-2 dark:text-gray-300">{INVITE_GONE}</p>
        <div><Link href="/login" className={primaryButton}>Go to sign in</Link></div>
      </FormPage>
    );
  }
  return (
    <FormPage title={`Welcome, ${inv.user.name.split(" ")[0] || inv.user.name}`} description={`Choose a password for ${inv.user.email}. You'll use it with this email to sign in.`}>
      <FormSection title="Your password">
        <InviteForm token={token} email={inv.user.email} min={PASSWORD_MIN} />
      </FormSection>
    </FormPage>
  );
}
