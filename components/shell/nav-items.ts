// @featuretrace:app-shell — The sidebar's items: the role's nav plus what depends on live data (a running session,
// the centre's D5 money switch, the rewards switch). Pure, so the server-fetched facts arrive as ShellUser fields.
// Layer: frontend
// Shared and client-safe.
// Data flow: AppShell (server: live session, supervisorMoneyFor, gamificationFor) → ShellUser → shellNavItems → SideNav, PageSearch
// Related: components/dashboard/config/dashboardActions.ts, lib/supervisor-money.ts
// Tests: tests/api/supervisor-money.test.ts
import { CreditCard, FileText, Radio } from "lucide-react";
import type { Role } from "@prisma/client";
import { getNavForRole, type NavItem } from "@/components/dashboard/config/dashboardActions";

export interface NavFacts {
  role: string;
  /** Students: the centre's rewards switch. false hides the awards link. */
  rewards?: boolean;
  /** Tutors: the session they are running now, if any. */
  liveSession?: { href: string; title: string } | null;
  /** Supervisors: the centre lets them see money (D5), so the money pages open for them. */
  supervisorMoney?: boolean;
}

export const AWARDS_HREF = "/dashboard/student/gamification";

export function shellNavItems(u: NavFacts): NavItem[] {
  const items = getNavForRole(u.role as Role).filter((n) => u.rewards !== false || n.href !== AWARDS_HREF);
  if (u.liveSession) {
    items.splice(1, 0, { title: "Live session", href: u.liveSession.href, Icon: Radio, primary: true, badge: "LIVE" });
  }
  if (u.role === "CENTER_SUPERVISOR" && u.supervisorMoney) {
    for (const extra of [
      { title: "Fees & Invoices", href: "/dashboard/supervisor/fees", Icon: CreditCard, primary: false },
      { title: "Transactions", href: "/dashboard/supervisor/transactions", Icon: FileText, primary: false },
    ]) {
      if (!items.some((n) => n.href === extra.href)) items.push(extra);
    }
  }
  return items;
}
