"use client";
// @featuretrace:wayfinding — The one app header: brand + centre, role shortcuts, account; role bar; wayfinding row (back + trail).
// Layer: frontend
// Data flow: layout (session user) → Header → shortcuts (dashboardActions) + Wayfinding (lib/navigation.ts crumbsFor/backFor) (global)
// Related: components/navigation/Wayfinding.tsx
//          components/navigation/roleTint.ts
//          components/dashboard/config/dashboardActions.ts
//          components/navigation/AppShell.tsx

import Link from "next/link";
import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { signOut, useSession } from "next-auth/react";
import type { Role } from "@prisma/client";
import { Building2, ChevronDown, Home, Loader2, LogOut, Settings, User } from "lucide-react";
import ThemeToggle from "./ThemeToggle";
import NotificationBell from "./NotificationBell";
import Wayfinding from "./navigation/Wayfinding";
import { roleTint } from "./navigation/roleTint";
import { useNavigationNames } from "./navigation/NavigationProvider";
import { getShortcutsForRole } from "./dashboard/config/dashboardActions";
import { crumbsFor, roleHome, roleLabel } from "@/lib/navigation";

interface HeaderProps {
  user?: {
    name: string;
    email: string;
    role: string;
    avatar?: string | null;
    /** The user's centre; not shown for SUPER_ADMIN, who works across centres. */
    centreName?: string | null;
  };
}

const initials = (name: string): string =>
  name
    .split(" ")
    .map((n) => n[0])
    .join("")
    .toUpperCase()
    .slice(0, 2);

const menuItem =
  "flex items-center gap-3 px-4 py-2 text-sm text-gray-700 hover:bg-gray-100 focus:bg-gray-100 focus:outline-none dark:text-gray-200 dark:hover:bg-gray-700 dark:focus:bg-gray-700";

/**
 * Inside the app (AppShell) the user comes from the server and the breadcrumb row shows.
 * Public pages render <Header /> bare: a signed-in visitor still sees their account and shortcuts,
 * but no breadcrumbs (public pages are one level deep).
 */
export default function Header({ user: appUser }: HeaderProps) {
  const { data: session } = useSession();
  const s = session?.user;
  const user: HeaderProps["user"] = appUser ?? (s ? { name: s.name ?? "", email: s.email ?? "", role: s.role, centreName: s.centerName } : undefined);
  const showTrail = Boolean(appUser);
  const [menuOpen, setMenuOpen] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  const pathname = usePathname();
  const { names } = useNavigationNames();

  useEffect(() => {
    if (!menuOpen) return;
    const onClick = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) setMenuOpen(false);
    };
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setMenuOpen(false);
    document.addEventListener("mousedown", onClick);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onClick);
      document.removeEventListener("keydown", onKey);
    };
  }, [menuOpen]);

  const handleSignOut = async () => {
    try {
      setSigningOut(true);
      await signOut({ callbackUrl: "/login" });
    } catch (error) {
      console.error("Sign out failed:", error);
      setSigningOut(false);
    }
  };

  const tint = roleTint(user?.role);
  const shortcuts = user ? getShortcutsForRole(user.role as Role) : [];
  // A shortcut is "current" when the page sits anywhere under it in the trail (e.g. a homework page under Marking Queue).
  const trailHrefs = new Set(user ? crumbsFor(pathname, user.role, names).map((c) => c.href) : []);
  const showCentre = user?.centreName && user.role !== "SUPER_ADMIN";
  const close = () => setMenuOpen(false);

  return (
    <header className="sticky top-0 z-50 bg-white shadow-sm print:hidden dark:bg-gray-800">
      <div className="container mx-auto px-4">
        <div className="flex h-14 items-center gap-3">
          <Link
            href={roleHome(user?.role)}
            className="flex min-h-11 shrink-0 items-center rounded-md transition-opacity hover:opacity-80 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
            aria-label="AetherLearn home"
          >
            <Image src="/aetherlearn-header-logo.svg" alt="AetherLearn" width={240} height={60} className="h-8 w-auto sm:h-9" priority />
          </Link>
          {showCentre && (
            // The organisation's name, not a control: its own typeface and weight, no hover, no pointer.
            <p className="hidden min-w-0 cursor-default select-none items-center gap-2 border-l-2 border-gray-300 pl-3 md:flex dark:border-gray-600" title={user.centreName ?? undefined}>
              <Building2 className="h-5 w-5 shrink-0 text-gray-500 dark:text-gray-400" aria-hidden="true" />
              <span className="sr-only">Centre: </span>
              <span className="max-w-[14rem] truncate font-inter text-lg font-bold tracking-tight text-gray-900 dark:text-white">{user.centreName}</span>
            </p>
          )}

          {shortcuts.length > 0 && (
            <nav aria-label="Shortcuts" className="ml-4 hidden h-full xl:flex">
              <ul className="flex h-full items-stretch gap-1">
                {shortcuts.map((s) => {
                  const active = trailHrefs.has(s.href);
                  return (
                    <li key={s.href} className="relative flex">
                      <Link
                        href={s.href}
                        aria-current={pathname === s.href ? "page" : active ? "true" : undefined}
                        className={`flex items-center whitespace-nowrap rounded-md px-3 text-sm font-medium transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-blue-500 ${
                          active ? "text-gray-900 dark:text-white" : "text-gray-600 hover:text-gray-900 dark:text-gray-300 dark:hover:text-white"
                        }`}
                      >
                        {s.title}
                      </Link>
                      {/* The active shortcut sits on the role bar below, like a tab. */}
                      {active && <span className={`absolute inset-x-2 -bottom-px h-[3px] rounded-t ${tint.bar}`} aria-hidden="true" />}
                    </li>
                  );
                })}
              </ul>
            </nav>
          )}

          <div className="ml-auto flex items-center gap-2 sm:gap-3">
            {/* On phones the theme switch lives in the account menu, so the logo keeps its room. */}
            <div className={user ? "hidden sm:block" : undefined}>
              <ThemeToggle />
            </div>
            {user && <NotificationBell />}

            {user ? (
              <div className="relative" ref={menuRef}>
                <button
                  type="button"
                  onClick={() => setMenuOpen((o) => !o)}
                  className="flex items-center gap-2.5 rounded-lg px-2 py-1.5 transition-colors hover:bg-gray-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2 dark:hover:bg-gray-700 dark:focus-visible:ring-offset-gray-900"
                  aria-expanded={menuOpen}
                  aria-haspopup="true"
                >
                  <span className="sr-only md:hidden">{user.name}</span>
                  <span className="flex h-8 w-8 items-center justify-center overflow-hidden rounded-full bg-blue-600 text-sm font-semibold text-white">
                    {user.avatar ? (
                      // eslint-disable-next-line @next/next/no-img-element -- user-supplied avatar URL; next/image needs a fixed remote host
                      <img src={/^(https?:\/\/|\/[^/])/i.test(user.avatar) ? user.avatar : undefined} alt="" className="h-full w-full object-cover" />
                    ) : (
                      initials(user.name)
                    )}
                  </span>
                  <span className="hidden flex-col items-start leading-tight md:flex">
                    <span className="whitespace-nowrap text-sm font-medium text-gray-900 dark:text-white">{user.name}</span>
                    <span className={`mt-0.5 rounded-full px-2 py-px text-xs ${tint.badge}`}>{roleLabel(user.role)}</span>
                  </span>
                  <span className="sr-only">, account menu</span>
                  <ChevronDown className={`h-4 w-4 text-gray-500 transition-transform ${menuOpen ? "rotate-180" : ""}`} aria-hidden="true" />
                </button>

                {menuOpen && (
                  <div className="absolute right-0 z-50 mt-2 w-72 rounded-lg border border-gray-200 bg-white py-2 shadow-lg dark:border-gray-700 dark:bg-gray-800">
                    <div className="border-b border-gray-200 px-4 py-3 dark:border-gray-700 md:hidden">
                      <div className="font-medium text-gray-900 dark:text-white">{user.name}</div>
                      <div className="text-sm text-gray-600 dark:text-gray-300">{user.email}</div>
                      <div className="mt-2 flex flex-wrap items-center gap-2">
                        <span className={`rounded-full px-2 py-0.5 text-xs ${tint.badge}`}>{roleLabel(user.role)}</span>
                        {showCentre && <span className="text-xs text-gray-600 dark:text-gray-300">{user.centreName}</span>}
                      </div>
                    </div>
                    <div className="border-b border-gray-200 px-4 py-3 dark:border-gray-700 sm:hidden">
                      <ThemeToggle />
                    </div>

                    {shortcuts.length > 0 && (
                      <ul className="border-b border-gray-200 py-1 dark:border-gray-700 xl:hidden" aria-label="Shortcuts">
                        {shortcuts.map((s) => (
                          <li key={s.href}>
                            <Link href={s.href} className={menuItem} onClick={close} aria-current={pathname === s.href ? "page" : undefined}>
                              {s.title}
                            </Link>
                          </li>
                        ))}
                      </ul>
                    )}

                    <div className="py-1">
                      <Link href={roleHome(user.role)} className={menuItem} onClick={close}>
                        <Home className="h-4 w-4" aria-hidden="true" /> Home
                      </Link>
                      <Link href="/dashboard/profile" className={menuItem} onClick={close}>
                        <User className="h-4 w-4" aria-hidden="true" /> My Profile
                      </Link>
                      <Link href="/dashboard/settings" className={menuItem} onClick={close}>
                        <Settings className="h-4 w-4" aria-hidden="true" /> Settings
                      </Link>
                    </div>

                    <div className="border-t border-gray-200 pt-1 dark:border-gray-700">
                      <button
                        type="button"
                        onClick={handleSignOut}
                        disabled={signingOut}
                        className={`${menuItem} w-full text-red-700 disabled:cursor-not-allowed disabled:opacity-50 dark:text-red-400`}
                      >
                        {signingOut ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : <LogOut className="h-4 w-4" aria-hidden="true" />}
                        {signingOut ? "Signing Out..." : "Sign Out"}
                      </button>
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <Link href="/login" className="rounded-lg bg-blue-600 px-5 py-2 font-semibold text-white transition hover:bg-blue-700">
                Sign In
              </Link>
            )}
          </div>
        </div>
      </div>
      {user && <div className={`h-[3px] ${tint.bar}`} aria-hidden="true" />}
      {user && showTrail && <Wayfinding role={user.role} />}
    </header>
  );
}
