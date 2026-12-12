"use client";
// @featuretrace:wayfinding — Back pill + breadcrumb trail in three sizes: full (staff, teen, parent), short (9–13), young (5–8: one big Back).
// Layer: frontend
// Data flow: usePathname + role + NavigationProvider names → crumbsFor/backFor/collapseCrumbs (lib/navigation.ts) → pill + trail (global)
// Related: lib/navigation.ts
//          components/navigation/NavigationProvider.tsx
//          components/shell/TopBar.tsx
// Tests: tests/api/app-shell.test.ts, tests/navigation-wayfinding.spec.ts
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ArrowLeft, ChevronLeft, ChevronRight, Home } from "lucide-react";
import { backFor, collapseCrumbs, crumbsFor, type Crumb } from "@/lib/navigation";
import { useNavigationNames } from "@/components/navigation/NavigationProvider";

const crumbLink =
  "flex min-h-11 min-w-0 max-w-[200px] items-center gap-1.5 rounded-md px-1.5 text-ink-2 hover:text-ink hover:underline underline-offset-4 dark:text-gray-300 dark:hover:text-white";

const Sep = () => <ChevronRight className="h-3.5 w-3.5 shrink-0 text-[#B8BCC4] dark:text-gray-500" aria-hidden="true" />;

function CrumbLink({ c, first }: { c: Crumb; first: boolean }) {
  return (
    <Link href={c.href} title={c.label} className={crumbLink}>
      {first && <Home className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />}
      <span className="truncate">{c.label}</span>
    </Link>
  );
}

/** The trail itself (pure; no hooks). Every crumb but the last is a link; 5+ levels fold the middle into "…". */
export function BreadcrumbTrail({ crumbs }: { crumbs: Crumb[] }) {
  const { head, hidden, tail } = collapseCrumbs(crumbs);
  const last = crumbs[crumbs.length - 1];
  const linked = [...head, ...tail].filter((c) => c !== last);
  const before = head.filter((c) => c !== last);
  const after = tail.filter((c) => c !== last);
  return (
    <nav aria-label="Breadcrumb" className="min-w-0">
      <ol className="flex min-w-0 items-center gap-1 text-[13px]">
        {before.map((c, i) => (
          <li key={c.href} className="flex min-w-0 shrink items-center gap-1">
            {i > 0 && <Sep />}
            <CrumbLink c={c} first={c === crumbs[0]} />
          </li>
        ))}
        {hidden.length > 0 && (
          <li className="relative flex items-center gap-1">
            <Sep />
            <details className="group relative">
              <summary className="flex min-h-11 cursor-pointer list-none items-center rounded-md px-2 text-ink-2 hover:text-ink dark:text-gray-300 [&::-webkit-details-marker]:hidden">
                <span aria-hidden="true">…</span>
                <span className="sr-only">Show {hidden.length} more levels</span>
              </summary>
              <ul className="absolute left-0 top-full z-50 mt-1 min-w-48 rounded-[14px] border border-line bg-white p-2 shadow-popover dark:border-gray-700 dark:bg-gray-800">
                {hidden.map((c) => (
                  <li key={c.href}>
                    <Link href={c.href} className="flex min-h-11 items-center rounded-lg px-3 text-sm text-ink hover:bg-subtle dark:text-gray-100 dark:hover:bg-gray-700">
                      {c.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </details>
          </li>
        )}
        {after.map((c) => (
          <li key={c.href} className="flex min-w-0 shrink items-center gap-1">
            <Sep />
            <CrumbLink c={c} first={false} />
          </li>
        ))}
        {linked.length + hidden.length > 0 && <li aria-hidden="true" className="flex items-center"><Sep /></li>}
        <li className="flex min-w-0 items-center">
          <span aria-current="page" title={last.label} className="truncate px-1.5 font-semibold text-ink dark:text-white">
            {last.label}
          </span>
        </li>
      </ol>
    </nav>
  );
}

/** Role-tinted back pill, named after the page it returns to. */
export function BackPill({ href, label, size = "md" }: { href: string; label: string; size?: "md" | "young" }) {
  if (size === "young") {
    return (
      <Link
        href={href}
        data-testid="wayfinding-back"
        data-primary
        className="inline-flex h-16 shrink-0 items-center gap-2 self-start rounded-full border-[3px] border-role-student bg-white pl-3 pr-6 text-xl font-semibold text-[#0E6E78] dark:border-teal-400 dark:bg-gray-800 dark:text-teal-200"
      >
        <ArrowLeft className="h-7 w-7" aria-hidden="true" />
        Back<span className="sr-only"> to {label}</span>
      </Link>
    );
  }
  return (
    <Link
      href={href}
      data-testid="wayfinding-back"
      className="inline-flex h-11 min-w-0 max-w-[60vw] shrink-0 items-center gap-1 rounded-full bg-[var(--role-pill)] pl-2 pr-3.5 text-[13px] font-semibold text-[var(--role-ink)] transition-colors duration-150 hover:brightness-95 sm:[@media(pointer:fine)]:h-9 sm:max-w-[16rem] dark:bg-gray-700 dark:text-white"
    >
      <ChevronLeft className="h-4 w-4 shrink-0" aria-hidden="true" />
      <span className="sr-only">Back to </span>
      <span className="truncate">{label}</span>
    </Link>
  );
}

export type WayfindingVariant = "full" | "short" | "young";

/** Hook: the current trail and back target. Null back = a role's Home (no pill, no trail). */
export function useTrail(role: string) {
  const pathname = usePathname();
  const { names } = useNavigationNames();
  const crumbs = crumbsFor(pathname, role, names);
  return { crumbs, back: backFor(crumbs) };
}

/**
 * full: back pill + whole trail (phones: pill + page name). short (9–13): back pill + the page name only.
 * young (5–8): one big Back button, no trail.
 */
export default function Wayfinding({ role, variant = "full" }: { role: string; variant?: WayfindingVariant }) {
  const { crumbs, back } = useTrail(role);
  if (!back) return null;
  const current = crumbs[crumbs.length - 1];
  if (variant === "young") return <BackPill href={back.href} label={back.label} size="young" />;
  if (variant === "short") {
    return (
      <nav aria-label="Breadcrumb" className="flex min-w-0 items-center gap-3">
        <BackPill href={back.href} label={back.label} />
        <span aria-current="page" className="truncate text-[15px] font-semibold text-ink dark:text-white">
          {current.label}
        </span>
      </nav>
    );
  }
  return (
    <div className="flex min-w-0 flex-1 items-center gap-3">
      <BackPill href={back.href} label={back.label} />
      <div className="hidden min-w-0 sm:block">
        <BreadcrumbTrail crumbs={crumbs} />
      </div>
      <span className="min-w-0 truncate text-sm font-semibold text-ink dark:text-white sm:hidden" aria-hidden="true">
        {current.label}
      </span>
    </div>
  );
}
