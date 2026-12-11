"use client";
// @featuretrace:app-shell — 64 px top bar (staff, teen): back pill + trail, jump-to-page search ("/"), help, notifications.
// Layer: frontend
// Data flow: role → Wayfinding (full) · getNavForRole → PageSearch · NotificationBell
// Related: components/shell/Breadcrumbs.tsx
//          components/shell/SideNav.tsx
//          components/NotificationBell.tsx
import Link from "next/link";
import { CircleHelp, Menu } from "lucide-react";
import NotificationBell from "@/components/NotificationBell";
import Wayfinding from "./Breadcrumbs";
import PageSearch from "./PageSearch";
import { useShellUI } from "./ShellUI";

export const iconButton =
  "flex h-[38px] w-[38px] [@media(pointer:coarse)]:h-11 [@media(pointer:coarse)]:w-11 shrink-0 items-center justify-center rounded-[10px] border border-line bg-white text-ink-2 transition-colors duration-150 hover:text-ink dark:border-gray-600 dark:bg-gray-800 dark:text-gray-300 dark:hover:text-white";

export default function TopBar({ role }: { role: string }) {
  const { navOpen, setNavOpen } = useShellUI();
  return (
    <header className="sticky top-0 z-40 flex min-h-16 shrink-0 items-center gap-3.5 border-b border-line bg-white px-4 print:hidden sm:px-7 dark:border-gray-700 dark:bg-gray-800">
      <button type="button" onClick={() => setNavOpen(true)} className={`${iconButton} lg:hidden`} aria-label="Open menu" aria-haspopup="dialog" aria-expanded={navOpen}>
        <Menu className="h-[18px] w-[18px]" aria-hidden="true" />
      </button>
      <div className="flex min-w-0 flex-1 items-center">
        <Wayfinding role={role} variant="full" />
      </div>
      <PageSearch role={role} />
      <Link href="/support" className={iconButton} aria-label="Help and support" title="Help and support">
        <CircleHelp className="h-[18px] w-[18px]" aria-hidden="true" />
      </Link>
      <NotificationBell />
    </header>
  );
}
