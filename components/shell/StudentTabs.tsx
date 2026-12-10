"use client";
// @featuretrace:app-shell — Ages 9–13: 76 px top bar (logo, icon+text tabs, Ask for help, account) and a short trail row.
// Layer: frontend
// Data flow: getNavForRole(STUDENT) + crumbsFor (active tab) → tabs; Wayfinding variant "short" → back pill + page name
// Related: components/shell/AppShellFrame.tsx
//          components/shell/Breadcrumbs.tsx
import Image from "next/image";
import Link from "next/link";
import { Hand, MoreHorizontal } from "lucide-react";
import { getNavForRole, type NavItem } from "@/components/dashboard/config/dashboardActions";
import AccountMenu, { AWARDS_HREF, showsNavItem, type ShellUser } from "./AccountMenu";
import Wayfinding, { useTrail } from "./Breadcrumbs";
import { activeHref } from "./SideNav";

const HELP = "/dashboard/student/help";

/** Tabs: Today (Home), the student's shortcuts and awards; the rest under More. Help is its own red button. */
export function studentTabs(user: Pick<ShellUser, "rewards"> = {}): { tabs: NavItem[]; more: NavItem[] } {
  const all = getNavForRole("STUDENT").filter((n) => n.href !== HELP && showsNavItem(user, n.href));
  const isTab = (n: NavItem) => n.primary || n.href === AWARDS_HREF;
  return {
    tabs: all.filter(isTab).map((n) => (n.title === "Home" ? { ...n, title: "Today" } : n)),
    more: all.filter((n) => !isTab(n)),
  };
}

export function HelpButton({ className = "" }: { className?: string }) {
  return (
    <Link
      href={HELP}
      className={`inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-full border-2 border-[#E5484D] bg-white px-3 sm:px-4 text-sm font-semibold text-need-help hover:bg-[#FDECEA] dark:bg-gray-800 dark:text-red-300 ${className}`}
    >
      <Hand className="h-4 w-4" aria-hidden="true" />
      <span className="hidden sm:inline">Ask for </span>Help
    </Link>
  );
}

export default function StudentTabs({ user }: { user: ShellUser }) {
  const { tabs, more } = studentTabs(user);
  const { crumbs, back } = useTrail(user.role);
  const current = activeHref([...tabs, ...more], crumbs.map((c) => c.href));
  // Review 3 (M-8): below 640 px every tab sits under "Menu" (the strip used to scroll sideways with More off screen).
  const tab = (n: NavItem) => {
    const on = n.href === current;
    return (
      <li key={n.href} className="shrink-0 hidden sm:block">
        <Link
          href={n.href}
          aria-current={on ? "page" : undefined}
          className={`flex h-11 items-center gap-2 rounded-xl px-3.5 text-[15px] transition-colors duration-150 ${
            on ? "bg-[#E1F2F1] font-semibold text-[#0E6E78] dark:bg-teal-900/50 dark:text-teal-100" : "text-ink-2 hover:bg-subtle hover:text-ink dark:text-gray-300 dark:hover:bg-gray-700"
          }`}
        >
          <n.Icon className="h-[18px] w-[18px]" aria-hidden />
          {n.title}
        </Link>
      </li>
    );
  };
  return (
    <header className="sticky top-0 z-40 print:hidden">
      <div className="flex min-h-[76px] items-center gap-2 sm:gap-4 border-b border-[#E2E8E6] bg-white px-4 sm:px-8 dark:border-gray-700 dark:bg-gray-800">
        <Link href="/dashboard/student" aria-label="AetherLearn home" className="flex min-h-11 shrink-0 items-center">
          <Image src="/aetherlearn-header-logo.png" alt="AetherLearn" width={144} height={36} className="hidden h-9 w-auto sm:block" priority />
          <Image src="/aetherlearn-favicon.png" alt="AetherLearn" width={36} height={36} className="h-9 w-9 sm:hidden" priority />
        </Link>
        <nav aria-label="Main" className="min-w-0 flex-1 overflow-x-auto">
          <ul className="flex items-center gap-1">
            {tabs.map(tab)}
            {/* On a phone the menu carries the tabs too, so it renders whenever there is anything to list. */}
            {tabs.length + more.length > 0 && (
              <li className={`relative shrink-0 ${more.length > 0 ? "" : "sm:hidden"}`}>
                <details className="group">
                  <summary className="flex h-11 cursor-pointer list-none items-center gap-2 rounded-xl px-3.5 text-[15px] text-ink-2 hover:bg-subtle dark:text-gray-300 [&::-webkit-details-marker]:hidden">
                    <MoreHorizontal className="h-[18px] w-[18px]" aria-hidden="true" />
                    <span className="sm:hidden">Menu</span>
                    <span className="hidden sm:inline">More</span>
                  </summary>
                  <ul className="fixed z-50 mt-1 min-w-52 rounded-[14px] border border-line bg-white p-2 shadow-popover dark:border-gray-700 dark:bg-gray-800">
                    {[...tabs, ...more].map((n) => (
                      <li key={n.href} className={tabs.includes(n) ? "sm:hidden" : undefined}>
                        <Link href={n.href} className="flex min-h-11 items-center gap-2.5 rounded-lg px-3 text-sm text-ink hover:bg-subtle dark:text-gray-100 dark:hover:bg-gray-700">
                          <n.Icon className="h-4 w-4" aria-hidden />
                          {n.title}
                        </Link>
                      </li>
                    ))}
                  </ul>
                </details>
              </li>
            )}
          </ul>
        </nav>
        <HelpButton />
        <AccountMenu user={user} variant="compact" />
      </div>
      {back && (
        <div className="flex min-h-[52px] items-center gap-3 border-b border-[#E2E8E6] bg-white px-4 sm:px-8 dark:border-gray-700 dark:bg-gray-800">
          <Wayfinding role={user.role} variant="short" />
        </div>
      )}
    </header>
  );
}
