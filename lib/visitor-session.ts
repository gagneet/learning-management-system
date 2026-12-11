// @featuretrace:wayfinding — WEB-9: the session of a visitor to the public site, or null when signed out or deactivated.
// Layer: service
// Data flow: auth() cookie → User row (deactivatedAt) → session | null (global)
// Related: components/marketing/MarketingSession.tsx, app/login/page.tsx, lib/people.ts (signInBlocked)
import type { Session } from "next-auth";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { signInBlocked } from "@/lib/people";

/**
 * The token re-checks deactivation only every 5 minutes (lib/auth.ts), so this checks the row too:
 * a deactivated user with an old cookie is treated as signed out. One query, only when a cookie is present.
 * Any error (database down, bad cookie) also counts as signed out: a public page must still render.
 */
export async function visitorSession(): Promise<Session | null> {
  try {
    const session = await auth();
    const id = session?.user?.id;
    if (!session || !id) return null;
    const user = await prisma.user.findUnique({ where: { id }, select: { name: true, deactivatedAt: true } });
    if (!user || signInBlocked(user)) return null;
    return { ...session, user: { ...session.user, name: user.name } };
  } catch {
    return null;
  }
}
