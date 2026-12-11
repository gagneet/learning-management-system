"use client";
// @featuretrace:app-shell — 232 px sidebar (staff; dark for students 14+): logo, role · centre, the role's destinations, account.
// Layer: frontend
// Data flow: ShellUser → shellNavItems (role nav + live session + D5 money) + crumbsFor (active item) → links; ShellUI.navOpen → phone drawer
// Phone / 200 % zoom drawer (AUD-wcag-3): a native <dialog> opened with showModal(): focus moves in, the page behind is inert,
// Escape or the backdrop closes it, and focus returns to "Open menu".
// Related: components/dashboard/config/dashboardActions.ts
//          components/shell/AccountMenu.tsx
//          components/shell/ShellUI.tsx
import { useEffect, useRef } from "react";
import Image from "next/image";
import Link from "next/link";
import { X } from "lucide-react";
import type { NavItem } from "@/components/dashboard/config/dashboardActions";
import { shellNavItems } from "./nav-items";
import { roleHome, roleLabel } from "@/lib/navigation";
import AccountMenu, { type ShellUser } from "./AccountMenu";
import { useTrail } from "./Breadcrumbs";
import { useShellUI } from "./ShellUI";

/** The nav item the current page sits under: the deepest one in the trail. */
export function activeHref(items: NavItem[], trailHrefs: string[]): string | null {
  let best: string | null = null;
  let depth = -1;
  for (const it of items) {
    const i = trailHrefs.lastIndexOf(it.href);
    if (i > depth) {
      depth = i;
      best = it.href;
    }
  }
  return best;
}

function NavLinks({ items, current, dark }: { items: NavItem[]; current: string | null; dark: boolean }) {
  const row = (n: NavItem) => {
    const on = n.href === current;
    const tone = dark
      ? on
        ? "bg-[#2A313C] font-semibold text-white"
        : "text-[#C9CED6] hover:bg-[#232933] hover:text-white"
      : on
        ? "bg-[var(--role-pill)] font-semibold text-[var(--role-ink)] dark:bg-gray-700 dark:text-white"
        : "text-ink-2 hover:bg-subtle hover:text-ink dark:text-gray-300 dark:hover:bg-gray-700 dark:hover:text-white";
    return (
      <li key={n.href}>
        <Link
          href={n.href}
          aria-current={on ? "page" : undefined}
          className={`flex min-h-10 items-center gap-3 rounded-[10px] px-3 py-2.5 text-sm transition-colors duration-150 ease-out ${tone}`}
        >
          <n.Icon className="h-[18px] w-[18px] shrink-0" aria-hidden />
          <span className="truncate">{n.title}</span>
          {n.badge && (
            <span className="ml-auto rounded-full bg-[#C2362B] px-1.5 py-px font-mono text-[10px] font-semibold tracking-[0.06em] text-white">{n.badge}</span>
          )}
        </Link>
      </li>
    );
  };
  const primary = items.filter((n) => n.primary);
  const more = items.filter((n) => !n.primary);
  return (
    <>
      <ul className="flex flex-col gap-0.5">{primary.map(row)}</ul>
      {more.length > 0 && (
        <>
          <p className={`mb-1 mt-5 px-3 font-mono text-[11px] uppercase tracking-[0.06em] ${dark ? "text-[#9AA3AF]" : "text-ink-3 dark:text-gray-400"}`}>More</p>
          <ul className="flex flex-col gap-0.5">{more.map(row)}</ul>
        </>
      )}
    </>
  );
}

export default function SideNav({ user, dark = false }: { user: ShellUser; dark?: boolean }) {
  const items = shellNavItems(user);
  const { crumbs } = useTrail(user.role);
  const current = activeHref(items, crumbs.map((c) => c.href));
  const { navOpen, setNavOpen } = useShellUI();
  const drawer = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = drawer.current;
    if (navOpen && d && !d.open) d.showModal();
    if (!navOpen && d?.open) d.close();
  }, [navOpen]);
  const showCentre = user.centreName && user.role !== "SUPER_ADMIN";

  const body = (
    <>
      <div className={`flex items-center justify-between ${dark ? "focus-light" : ""}`}>
        <Link href={roleHome(user.role)} aria-label="AetherLearn home" className={`mx-2 mb-1.5 inline-flex min-h-11 items-center rounded-md ${dark ? "rounded-lg bg-white px-2 py-1" : ""}`}>
          <Image src="/aetherlearn-header-logo.png" alt="AetherLearn" width={152} height={38} className="h-[38px] w-auto" priority />
        </Link>
        <button type="button" onClick={() => setNavOpen(false)} className={`rounded-lg p-2 lg:hidden ${dark ? "text-white" : "text-ink-2"}`} aria-label="Close menu">
          <X className="h-5 w-5" aria-hidden="true" />
        </button>
      </div>
      <p className={`mx-2 mb-[18px] mt-2.5 flex items-center gap-2 text-xs ${dark ? "text-[#C9CED6]" : "text-ink-2 dark:text-gray-300"}`}>
        <span className="h-2 w-2 shrink-0 rounded-full bg-[var(--role)]" aria-hidden="true" />
        <span className="truncate">
          {roleLabel(user.role)}
          {showCentre ? ` · ${user.centreName}` : ""}
        </span>
      </p>
      <nav aria-label="Main" className={`-mx-1 min-h-0 flex-1 overflow-y-auto px-1 ${dark ? "focus-light" : ""}`}>
        <NavLinks items={items} current={current} dark={dark} />
      </nav>
      <div className={`mt-2 border-t pt-1 ${dark ? "border-[#2A313C]" : "border-line dark:border-gray-700"}`}>
        <AccountMenu user={user} variant="sidebar" dark={dark} />
      </div>
    </>
  );

  const surface = dark ? "bg-[#1A1F27]" : "border-r border-line bg-white dark:border-gray-700 dark:bg-gray-800";
  return (
    <>
      <aside aria-label="Sidebar" className={`sticky top-0 hidden h-screen w-[232px] shrink-0 flex-col px-3 py-5 print:hidden lg:flex ${surface}`}>
        {body}
      </aside>
      <dialog
        ref={drawer}
        aria-label="Menu"
        onClose={() => setNavOpen(false)}
        onClick={(e) => e.target === e.currentTarget && setNavOpen(false)}
        className={`m-0 h-dvh max-h-dvh w-[264px] max-w-[85vw] p-0 shadow-popover backdrop:bg-black/30 print:hidden ${dark ? "bg-[#1A1F27]" : "bg-white dark:bg-gray-800"}`}
      >
        {navOpen && <div className="flex h-full flex-col px-3 py-5">{body}</div>}
      </dialog>
    </>
  );
}
