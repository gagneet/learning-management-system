"use client";
// @featuretrace:wayfinding — Public-site header: logo, site nav, Sign in + Book a demo; a signed-in visitor sees their account instead.
// Layer: frontend
// Data flow: useSession → signed out: Sign in / Book a demo · signed in: Dashboard link + AccountMenu · loading: placeholder, so a signed-in visitor never sees Sign In flash (WEB-9) (global)
// Related: components/Footer.tsx
//          components/shell/AccountMenu.tsx
//          components/navigation/AppShell.tsx (signed-in pages use the app shell, not this header)
import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { useSession } from "next-auth/react";
import { Menu } from "lucide-react";
import AccountMenu, { type ShellUser } from "./shell/AccountMenu";
import { roleTintVars } from "./navigation/roleTint";
import { roleHome } from "@/lib/navigation";

/** Built pages only (no placeholder navigation). "For centres" / "For families" wait for content sign-off. */
const SITE_NAV = [
  { label: "Features", href: "/features" },
  { label: "About", href: "/about" },
  { label: "Support", href: "/support" },
  { label: "Contact", href: "/contact" },
];

export default function Header() {
  const { data: session, status } = useSession();
  const pathname = usePathname();
  const s = session?.user;
  const user: ShellUser | null = s ? { name: s.name ?? "", email: s.email ?? "", role: s.role, centreName: s.centerName } : null;
  const navLink = (href: string) =>
    `inline-flex min-h-11 items-center text-[15px] underline-offset-4 hover:text-ink hover:underline dark:hover:text-white ${
      pathname === href || pathname.startsWith(`${href}/`) ? "font-semibold text-ink dark:text-white" : "text-[#33394A] dark:text-gray-300"
    }`;

  return (
    <header className="sticky top-0 z-50 border-b border-line bg-paper/95 backdrop-blur print:hidden dark:border-gray-700 dark:bg-gray-900/95" style={roleTintVars(user?.role)}>
      <div className="mx-auto flex min-h-[76px] max-w-[1328px] items-center gap-7 px-4 sm:px-6 lg:px-14">
        <Link href="/" aria-label="AetherLearn home" className="flex min-h-11 shrink-0 items-center">
          <Image src="/aetherlearn-header-logo.png" alt="AetherLearn" width={168} height={42} className="h-[34px] w-auto sm:h-[42px]" priority />
        </Link>
        <nav aria-label="Site" className="hidden md:block">
          <ul className="flex items-center gap-[26px]">
            {SITE_NAV.map((l) => (
              <li key={l.href}>
                <Link href={l.href} className={navLink(l.href)} aria-current={pathname === l.href ? "page" : undefined}>
                  {l.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
        <div className="ml-auto flex items-center gap-3 sm:gap-5">
          <details className="relative md:hidden">
            <summary className="flex h-11 w-11 cursor-pointer list-none items-center justify-center rounded-[10px] border border-line text-ink-2 [&::-webkit-details-marker]:hidden">
              <Menu className="h-5 w-5" aria-hidden="true" />
              <span className="sr-only">Site menu</span>
            </summary>
            <ul className="absolute right-0 top-full z-50 mt-2 w-56 rounded-[14px] border border-line bg-white p-2 shadow-popover dark:border-gray-700 dark:bg-gray-800">
              {SITE_NAV.map((l) => (
                <li key={l.href}>
                  <Link href={l.href} className="flex min-h-11 items-center rounded-lg px-3 text-sm text-ink hover:bg-subtle dark:text-gray-100 dark:hover:bg-gray-700">
                    {l.label}
                  </Link>
                </li>
              ))}
              {user && (
                <li>
                  {/* WEB-9: the header link is hidden on phones, so the way back to the dashboard lives here too. */}
                  <Link href={roleHome(user.role)} className="flex min-h-11 items-center rounded-lg px-3 text-sm font-semibold text-ink hover:bg-subtle dark:text-white dark:hover:bg-gray-700">
                    Go to dashboard
                  </Link>
                </li>
              )}
              {status === "unauthenticated" && (
                <li>
                  {/* WEB-2: the header pill is hidden on phones, so the demo link lives here too. */}
                  <Link href="/contact#book" className="flex min-h-11 items-center rounded-lg px-3 text-sm font-semibold text-ink hover:bg-subtle dark:text-white dark:hover:bg-gray-700">
                    Book a demo
                  </Link>
                </li>
              )}
            </ul>
          </details>
          {status === "loading" ? (
            // WEB-9: no session yet; hold the space instead of flashing the signed-out buttons. Keeps the page static.
            <span data-session="loading" aria-hidden="true" className="h-11 w-[60px] sm:w-[200px]" />
          ) : user ? (
            <>
              <Link href={roleHome(user.role)} className="hidden min-h-11 items-center text-[15px] text-ink underline-offset-4 hover:underline sm:inline-flex dark:text-white">
                Go to dashboard
              </Link>
              <AccountMenu user={user} variant="compact" home />
            </>
          ) : (
            <>
              <Link href="/login" className="inline-flex min-h-11 items-center text-[15px] text-ink underline-offset-4 hover:underline dark:text-white">
                Sign In
              </Link>
              <Link
                href="/contact#book"
                className="hidden h-11 items-center rounded-full bg-ink px-5 text-[15px] font-medium text-white transition-colors duration-150 hover:bg-[#10161F] sm:inline-flex dark:bg-white dark:text-ink"
              >
                Book a demo
              </Link>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
