"use client";
// @featuretrace:app-shell — Parent shell: 72 px top nav (logo, text tabs, child switcher, account) and a 48 px trail row.
// Layer: frontend
// Data flow: getNavForRole(PARENT) + crumbsFor → tabs; children (server) → ChildSwitcher; Wayfinding "full"
// Related: components/shell/ChildSwitcher.tsx
//          components/shell/AppShellFrame.tsx
import Image from "next/image";
import Link from "next/link";
import { getNavForRole } from "@/components/dashboard/config/dashboardActions";
import NotificationBell from "@/components/NotificationBell";
import type { ChildRef } from "@/lib/parent-child";
import AccountMenu, { type ShellUser } from "./AccountMenu";
import Wayfinding, { useTrail } from "./Breadcrumbs";
import ChildSwitcher from "./ChildSwitcher";
import { activeHref } from "./SideNav";

export default function ParentNav({ user, kids, selectedId }: { user: ShellUser; kids: ChildRef[]; selectedId: string | null }) {
  const items = getNavForRole("PARENT").map((n) => (n.title === "Home" ? { ...n, title: "Overview" } : n));
  const { crumbs, back } = useTrail(user.role);
  const current = activeHref(items, crumbs.map((c) => c.href));
  return (
    <header className="sticky top-0 z-40 print:hidden">
      <div className="flex min-h-[72px] items-center gap-1.5 border-b border-line bg-white px-4 sm:px-10 dark:border-gray-700 dark:bg-gray-800">
        <Link href="/dashboard/parent" aria-label="AetherLearn home" className="mr-4 flex min-h-11 shrink-0 items-center lg:mr-7">
          <Image src="/aetherlearn-header-logo.png" alt="AetherLearn" width={152} height={38} className="h-[38px] w-auto" priority />
        </Link>
        <nav aria-label="Main" className="min-w-0 flex-1 overflow-x-auto">
          <ul className="flex items-center gap-1">
            {items.map((n) => {
              const on = n.href === current;
              return (
                <li key={n.href} className="shrink-0">
                  <Link
                    href={n.href}
                    aria-current={on ? "page" : undefined}
                    className={`flex h-10 [@media(pointer:coarse)]:h-11 items-center whitespace-nowrap rounded-[10px] px-3.5 text-sm transition-colors duration-150 ${
                      on ? "bg-[var(--role-pill)] font-semibold text-[var(--role-ink)] dark:bg-gray-700 dark:text-white" : "text-ink-2 hover:text-ink dark:text-gray-300 dark:hover:text-white"
                    }`}
                  >
                    {n.title}
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>
        <ChildSwitcher kids={kids} selectedId={selectedId} />
        <NotificationBell />
        <AccountMenu user={user} variant="compact" />
      </div>
      {back && (
        <div className="flex min-h-12 items-center border-b border-line bg-white px-4 sm:px-10 dark:border-gray-700 dark:bg-gray-800">
          <Wayfinding role={user.role} variant="full" />
        </div>
      )}
    </header>
  );
}
