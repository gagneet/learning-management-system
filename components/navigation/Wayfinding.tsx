"use client";
// @featuretrace:wayfinding — The header's second row: a named back pill and the breadcrumb trail, same on every page.
// Layer: frontend
// Data flow: usePathname + role + NavigationProvider names → crumbsFor/backFor (lib/navigation.ts) → back pill + trail (global)
// Related: lib/navigation.ts
//          components/Header.tsx
//          components/navigation/NavigationProvider.tsx
// Tests: tests/api/navigation.test.ts, tests/navigation-wayfinding.spec.ts
import Link from "next/link";
import { usePathname } from "next/navigation";
import { backFor, crumbsFor } from "@/lib/navigation";
import { useNavigationNames } from "./NavigationProvider";
import { roleTint } from "./roleTint";

const Chevron = ({ className }: { className: string }) => (
  <svg className={className} viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
    <path fillRule="evenodd" d="M7.21 14.77a.75.75 0 0 1 .02-1.06L11.17 10 7.23 6.29a.75.75 0 1 1 1.04-1.08l4.5 4.25a.75.75 0 0 1 0 1.08l-4.5 4.25a.75.75 0 0 1-1.06-.02Z" clipRule="evenodd" />
  </svg>
);

const HomeIcon = () => (
  <svg className="h-4 w-4 shrink-0" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
    <path fillRule="evenodd" d="M9.29 2.29a1 1 0 0 1 1.42 0l7 7A1 1 0 0 1 17 11h-1v6a1 1 0 0 1-1 1h-3v-4H8v4H5a1 1 0 0 1-1-1v-6H3a1 1 0 0 1-.71-1.71l7-7Z" clipRule="evenodd" />
  </svg>
);

export default function Wayfinding({ role }: { role: string }) {
  const pathname = usePathname();
  const { names } = useNavigationNames();
  const crumbs = crumbsFor(pathname, role, names);
  const back = backFor(crumbs);
  if (!back) return null; // a role's own Home needs no trail
  const current = crumbs[crumbs.length - 1];
  const tint = roleTint(role);

  return (
    <div className="border-t border-gray-200 dark:border-gray-700">
      <div className="container mx-auto flex min-h-12 items-center gap-3 px-4 py-1">
        <Link
          href={back.href}
          data-testid="wayfinding-back"
          className={`inline-flex h-11 min-w-0 max-w-[60vw] shrink-0 items-center gap-1 rounded-full py-1 pl-2 pr-3.5 text-sm font-semibold ring-1 ring-inset transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 dark:focus-visible:ring-offset-gray-800 sm:max-w-[16rem] ${tint.pill}`}
        >
          <Chevron className="h-4 w-4 shrink-0 rotate-180" />
          <span className="sr-only">Back to </span>
          <span className="truncate">{back.label}</span>
        </Link>

        <nav aria-label="Breadcrumb" className="hidden min-w-0 sm:block">
          <ol className="flex min-w-0 items-center gap-1 text-sm text-gray-600 dark:text-gray-300">
            {crumbs.map((c, i) => {
              const last = i === crumbs.length - 1;
              return (
                <li key={c.href} className={`flex min-w-0 items-center gap-1 ${last ? "" : "shrink"}`}>
                  {i > 0 && <Chevron className="h-4 w-4 shrink-0 text-gray-400 dark:text-gray-500" />}
                  {last ? (
                    <span aria-current="page" title={c.label} className="truncate font-semibold text-gray-900 dark:text-white">
                      {c.label}
                    </span>
                  ) : (
                    <Link
                      href={c.href}
                      title={c.label}
                      className="flex min-h-11 min-w-0 max-w-[12rem] items-center gap-1.5 truncate rounded px-1 underline-offset-4 hover:text-gray-900 hover:underline focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 dark:hover:text-white"
                    >
                      {i === 0 && <HomeIcon />}
                      <span className="truncate">{c.label}</span>
                    </Link>
                  )}
                </li>
              );
            })}
          </ol>
        </nav>

        {/* Phones: the back pill plus where you are. */}
        <span className="min-w-0 truncate text-sm font-semibold text-gray-900 dark:text-white sm:hidden" aria-hidden="true">
          {current.label}
        </span>
      </div>
    </div>
  );
}
