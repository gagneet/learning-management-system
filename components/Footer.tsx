// @featuretrace:wayfinding — Footer: a slim strip inside the signed-in app (app / student / teen), the full site map on public pages.
// Layer: frontend
// Data flow: AppShell → <Footer variant="app">; public pages → <Footer> (site map) (global)
// Shows the application version (lib/version.ts).
// Related: components/navigation/AppShell.tsx
//          lib/version.ts
//          components/Header.tsx
import Link from "next/link";
import Image from "next/image";
import { ShieldCheck } from "lucide-react";
import { APP_VERSION } from "@/lib/version";

const SITE_COLUMNS: { heading: string; links: { label: string; href: string }[] }[] = [
  {
    heading: "AetherLearn",
    links: [
      { label: "About us", href: "/about" },
      { label: "Features", href: "/features" },
      { label: "For tutoring centres", href: "/for-centres" },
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
      { label: "Your privacy rights", href: "/privacy#rights" },
    ],
  },
];

const APP_LINKS = [
  { label: "Help & support", href: "/support" },
  { label: "Privacy", href: "/privacy" },
  { label: "Terms", href: "/terms" },
];

const year = (): number => new Date().getFullYear();

const appLink = "inline-flex min-h-11 min-w-11 items-center justify-center underline-offset-4 hover:text-ink hover:underline dark:hover:text-white";

/**
 * `app`: staff and parent pages (48 px, under the content column only). `student`: ages 9–13 (says who sees their work).
 * `teen`: ages 14+ (links what's shared). `site` (default): public pages, dark with the site map. Ages 5–8 have no footer.
 */
export function Footer({ variant = "site" }: { variant?: "app" | "student" | "teen" | "site" }) {
  if (variant !== "site") {
    return (
      <footer className="mt-auto border-t border-line bg-white text-xs text-ink-2 print:hidden dark:border-gray-700 dark:bg-gray-800 dark:text-gray-300">
        <div className="flex min-h-12 flex-col gap-x-5 gap-y-1 px-4 py-1 sm:px-7 md:flex-row md:items-center">
          <nav aria-label="Footer" className="flex flex-wrap items-center gap-x-5">
            {variant !== "student" && <span>&copy; {year()} AetherLearn · v{APP_VERSION}</span>}
            {(variant === "app" ? APP_LINKS : APP_LINKS.slice(0, 2)).map((l) => (
              <Link key={l.href} href={l.href} prefetch={false} className={appLink}>
                {l.label}
              </Link>
            ))}
          </nav>
          <p className="flex items-center gap-1.5 md:ml-auto">
            {variant === "app" && (
              <>
                <ShieldCheck className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>
                  Changes you make are recorded in the audit log.{" "}
                  <Link href="/privacy" prefetch={false} className="text-ink underline underline-offset-4 dark:text-white">
                    How we protect your data
                  </Link>
                </span>
              </>
            )}
            {variant === "student" && <span>Your tutor and parent can see your progress.</span>}
            {variant === "teen" && (
              <Link href="/privacy" prefetch={false} className={appLink}>
                See what&apos;s shared with your parent
              </Link>
            )}
          </p>
        </div>
      </footer>
    );
  }

  return (
    <footer className="mt-auto bg-[#17202A] text-[#C9CED6]">
      <div className="mx-auto max-w-[1328px] px-6 pb-7 pt-12 lg:px-14">
        <div className="grid grid-cols-1 gap-10 md:grid-cols-[1.4fr_repeat(3,1fr)]">
          <div className="flex max-w-[300px] flex-col gap-3.5">
            <Link href="/" prefetch={false} className="self-start rounded-[10px] bg-white px-2.5 py-1.5">
              <Image src="/aetherlearn-header-logo.png" alt="AetherLearn" width={120} height={30} className="block h-[30px] w-auto" />
            </Link>
            <p className="text-sm leading-relaxed">Small-group English and Maths tutoring at our centres, on software we built to run them.</p>
          </div>
          {SITE_COLUMNS.map((col) => (
            <nav key={col.heading} aria-label={col.heading}>
              <h2 className="mb-2.5 text-sm font-semibold text-white">{col.heading}</h2>
              <ul className="space-y-1 text-sm">
                {col.links.map((l) => (
                  <li key={l.href}>
                    <Link href={l.href} prefetch={false} className="inline-flex min-h-9 items-center underline-offset-4 transition-colors hover:text-white hover:underline">
                      {l.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
          ))}
        </div>
        <div className="mt-9 flex flex-col gap-2 border-t border-[#2E3845] pt-5 text-[13px] md:flex-row md:items-center md:justify-between">
          <p>&copy; {year()} AetherLearn. All rights reserved. Version {APP_VERSION}</p>
          <p className="flex items-center gap-1.5">
            <ShieldCheck className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            Every change is recorded for security and compliance.
          </p>
        </div>
      </div>
    </footer>
  );
}
