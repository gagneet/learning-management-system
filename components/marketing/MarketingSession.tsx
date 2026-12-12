// @featuretrace:wayfinding — WEB-9: the public site renders the visitor's state on the server (no flash, works without JS).
// Layer: frontend
// Data flow: visitorSession() → SessionProvider(session) → Header, DashboardOr (useSession has data on first render) (global)
// Related: components/marketing/MarketingShell.tsx, lib/visitor-session.ts, components/Header.tsx
import type { ReactNode } from "react";
import { SessionProvider } from "next-auth/react";
import { visitorSession } from "@/lib/visitor-session";

/**
 * Nested inside the root SessionProvider. Reading the cookie makes every public page dynamic: kept on purpose
 * (AUD-performance-8, P-M8). Static pages would show a signed-in visitor the signed-out header until JS loads,
 * and could not hide a deactivated user's old cookie. The cost is 46–80 ms of server time with no database
 * query unless a cookie is present.
 */
export async function MarketingSession({ children }: { children: ReactNode }) {
  return <SessionProvider session={await visitorSession()}>{children}</SessionProvider>;
}
