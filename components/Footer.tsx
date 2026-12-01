// @featuretrace:wayfinding — Footer: a slim strip inside the signed-in app, the full site map on public pages.
// Layer: frontend
// Data flow: AppShell → <Footer variant="app">; public pages → <Footer> (site map) (global)
// Related: components/navigation/AppShell.tsx
//          components/Header.tsx
import Link from "next/link";
import Image from "next/image";
import { ShieldCheck } from "lucide-react";

const SITE_COLUMNS: { heading: string; links: { label: string; href: string }[] }[] = [
  {
    heading: "AetherLearn",
    links: [
      { label: "About us", href: "/about" },
      { label: "Features", href: "/features" },
      { label: "Contact us", href: "/contact" },
    ],
  },
  {
    heading: "Help",
    links: [
      { label: "Help & support", href: "/support" },
      { label: "Documentation", href: "/docs" },
    ],
  },
  {
    heading: "Legal",
    links: [
      { label: "Privacy policy", href: "/privacy" },
      { label: "Terms of service", href: "/terms" },
      { label: "Privacy & data", href: "/gdpr" },
    ],
  },
];

const APP_LINKS = [
  { label: "Help & support", href: "/support" },
  { label: "Privacy", href: "/privacy" },
  { label: "Terms", href: "/terms" },
];

const year = (): number => new Date().getFullYear();

/** `app`: signed-in pages (quiet, one row). `site` (default): public pages. */
export function Footer({ variant = "site" }: { variant?: "app" | "site" }) {
  if (variant === "app") {
    return (
      <footer className="mt-auto border-t border-gray-200 bg-white text-sm text-gray-600 print:hidden dark:border-gray-700 dark:bg-gray-800 dark:text-gray-300">
        <div className="container mx-auto flex flex-col gap-3 px-4 py-4 md:flex-row md:items-center md:justify-between">
          <nav aria-label="Footer" className="flex flex-wrap items-center gap-x-5 gap-y-1">
            <span>&copy; {year()} AetherLearn</span>
            {APP_LINKS.map((l) => (
              <Link key={l.href} href={l.href} prefetch={false} className="inline-flex min-h-11 min-w-11 items-center justify-center underline-offset-4 hover:text-gray-900 hover:underline dark:hover:text-white">
                {l.label}
              </Link>
            ))}
          </nav>
          <p className="flex items-center gap-2">
            <ShieldCheck className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>
              Changes you make are recorded in the audit log.{" "}
              <Link href="/privacy" prefetch={false} className="underline underline-offset-4 hover:text-gray-900 dark:hover:text-white">
                How we protect your data
              </Link>
            </span>
          </p>
        </div>
      </footer>
    );
  }

  return (
    <footer className="mt-auto bg-gray-900 text-gray-300">
      <div className="container mx-auto px-4 py-12">
        <div className="grid grid-cols-1 gap-10 md:grid-cols-[1.4fr_repeat(3,1fr)]">
          <div className="max-w-xs">
            <Link href="/" prefetch={false} className="inline-block transition-opacity hover:opacity-80">
              <Image src="/aetherlearn-footer-logo.svg" alt="AetherLearn" width={180} height={34} className="h-8 w-auto" />
            </Link>
            <p className="mt-4 text-sm leading-relaxed">
              Tutoring centres run their sessions, students, families and fees in one place.
            </p>
          </div>
          {SITE_COLUMNS.map((col) => (
            <nav key={col.heading} aria-label={col.heading}>
              <h2 className="mb-3 text-sm font-semibold text-white">{col.heading}</h2>
              <ul className="space-y-2 text-sm">
                {col.links.map((l) => (
                  <li key={l.href}>
                    <Link href={l.href} prefetch={false} className="underline-offset-4 transition-colors hover:text-white hover:underline">
                      {l.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
          ))}
        </div>
        <div className="mt-10 flex flex-col gap-2 border-t border-gray-700 pt-6 text-sm md:flex-row md:items-center md:justify-between">
          <p>&copy; {year()} AetherLearn. All rights reserved.</p>
          <p className="flex items-center gap-2">
            <ShieldCheck className="h-4 w-4 shrink-0" aria-hidden="true" />
            Every change is recorded for security and compliance.
          </p>
        </div>
      </div>
    </footer>
  );
}
