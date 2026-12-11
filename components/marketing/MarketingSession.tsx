// @featuretrace:wayfinding — WEB-9: the public site renders the visitor's state on the server (no flash, works without JS).
// Layer: frontend
// Data flow: visitorSession() → SessionProvider(session) → Header, DashboardOr (useSession has data on first render) (global)
// Related: components/marketing/MarketingShell.tsx, lib/visitor-session.ts, components/Header.tsx
import type { ReactNode } from "react";
import { SessionProvider } from "next-auth/react";
import { visitorSession } from "@/lib/visitor-session";

/** Nested inside the root SessionProvider; scoped to the public pages, which are already dynamic. */
export async function MarketingSession({ children }: { children: ReactNode }) {
  return <SessionProvider session={await visitorSession()}>{children}</SessionProvider>;
}
