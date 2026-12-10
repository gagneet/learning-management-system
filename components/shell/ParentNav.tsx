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

/**
 * Review 3 (mobile): below 768 px every tab sits under "Menu"; from 768 px Overview and Sessions show and the rest sit
 * under "More"; from 1200 px every tab shows. Four tabs did not fit beside the child switcher on a tablet or a phone.
 */
const SHOWN = 2;
const TAB = "flex h-10 [@media(pointer:coarse)]:h-11 items-center whitespace-nowrap rounded-[10px] px-3.5 text-sm transition-colors duration-150";
const ON = "bg-[var(--role-pill)] font-semibold text-[var(--role-ink)] dark:bg-gray-700 dark:text-white";
const OFF = "text-ink-2 hover:text-ink dark:text-gray-300 dark:hover:text-white";

function Tab({ href, title, on }: { href: string; title: string; on: boolean }) {
  return (
    <Link href={href} aria-current={on ? "page" : undefined} className={`${TAB} ${on ? ON : OFF}`}>
      {title}
    </Link>
  );
}

export default function ParentNav({ user, kids, selectedId }: { user: ShellUser; kids: ChildRef[]; selectedId: string | null }) {
  const items = getNavForRole("PARENT").map((n) => (n.title === "Home" ? { ...n, title: "Overview" } : n));
  const { crumbs, back } = useTrail(user.role);
  const current = activeHref(items, crumbs.map((c) => c.href));
  return (
    <header className="sticky top-0 z-40 print:hidden">
      <div className="flex min-h-[72px] items-center gap-1.5 border-b border-line bg-white px-4 sm:px-10 dark:border-gray-700 dark:bg-gray-800">
        <Link href="/dashboard/parent" aria-label="AetherLearn home" className="mr-1 flex min-h-11 shrink-0 items-center sm:mr-4 lg:mr-7">
          <Image src="/aetherlearn-header-logo.png" alt="AetherLearn" width={152} height={38} className="hidden h-[38px] w-auto sm:block" priority />
          <Image src="/aetherlearn-favicon.png" alt="AetherLearn" width={36} height={36} className="h-9 w-9 sm:hidden" priority />
        </Link>
        <nav aria-label="Main" className="min-w-0 flex-1">
          {/* R2-10 + review 3: tabs that do not fit fold into "More" ("Menu" on a phone), so nothing is cut off or scrolls sideways. */}
          <ul className="flex items-center gap-1">
            {items.map((n, i) => (
              <li key={n.href} className={`shrink-0 hidden ${i >= SHOWN ? "min-[1200px]:block" : "md:block"}`}>
                <Tab href={n.href} title={n.title} on={n.href === current} />
              </li>
            ))}
            {items.length > SHOWN && (
              <li className="shrink-0 min-[1200px]:hidden">
                <details className="relative min-[1200px]:hidden">
                  <summary
                    aria-current={items.slice(SHOWN).some((n) => n.href === current) ? "page" : undefined}
                    className={`${TAB} cursor-pointer list-none ${items.slice(SHOWN).some((n) => n.href === current) ? ON : OFF}`}
                  >
                    <span className="md:hidden">Menu</span>
                    <span className="hidden md:inline">More</span>
                  </summary>
                  <ul className="absolute left-0 z-50 mt-1 flex md:left-auto md:right-0 min-w-[200px] flex-col gap-1 rounded-[12px] border border-line bg-white p-2 shadow-lg dark:border-gray-700 dark:bg-gray-800">
                    {items.map((n, i) => (
                      <li key={n.href} className={i < SHOWN ? "md:hidden" : ""}>
                        <Tab href={n.href} title={n.title} on={n.href === current} />
                      </li>
                    ))}
                  </ul>
                </details>
              </li>
            )}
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
