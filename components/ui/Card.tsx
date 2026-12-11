// @featuretrace:ui-card — One card primitive: static Card, LinkCard (stretched title link + secondary actions), StatTile.
// Layer: frontend
// Data flow: props → <article> with one primary <a> (title) stretched over the card; actions layered above it (global)
// Related: components/dashboard/ActionCardsSection.tsx, components/help/HelpRequestList.tsx, app/dashboard/tutor/_home/MyDayClient.tsx
// Tests: tests/api/card.test.tsx
//
// Pattern: Heydon Pickering / Adrian Roselli "block links" and Chrome's card guidance — the title is the only
// primary link (so its accessible name is the title, not the whole card), its ::after covers the card,
// and secondary controls sit above it (relative z-10). No translate/scale on hover (it moves the tap target).
import Link from "next/link";
import type { ReactNode } from "react";

// Redesign: white card, 1 px warm line, 16 px radius, no shadow (design_handoff_aetherlearn README §Spacing).
const SURFACE = "border-line bg-white dark:border-gray-700 dark:bg-gray-800";
const BOX = "rounded-card border p-5";

export function Card({ children, className = "", surface = SURFACE }: { children: ReactNode; className?: string; surface?: string }) {
  return <div className={`${BOX} ${surface} ${className}`}>{children}</div>;
}

export interface LinkCardProps {
  href: string;
  title: ReactNode;
  description?: ReactNode;
  icon?: ReactNode;
  badge?: ReactNode;
  /** Secondary controls (buttons/links); they stay clickable on their own, above the stretched link. */
  actions?: ReactNode;
  /** Extra body content under the description (not part of the link's name). */
  children?: ReactNode;
  className?: string;
  surface?: string;
  titleClassName?: string;
  as?: "h2" | "h3" | "h4" | "p";
}

// Hover: the border darkens (#D9D4CA); focus: a 3 px ring in the role colour (no lift, no shadow).
const LINK_BOX =
  "relative transition-colors duration-150 ease-out hover:border-line-hover has-[.card-link:focus-visible]:ring-[3px] has-[.card-link:focus-visible]:ring-[var(--role-ink)] dark:has-[.card-link:focus-visible]:ring-[var(--role-pill)] dark:hover:border-gray-500";
const STRETCH = "card-link focus:outline-none after:absolute after:inset-0 after:rounded-card after:content-['']";

export function LinkCard({
  href, title, description, icon, badge, actions, children, className = "", surface = SURFACE,
  titleClassName = "text-base font-semibold text-ink dark:text-white", as: Heading = "h3",
}: LinkCardProps) {
  return (
    <article
      className={`${LINK_BOX} ${BOX} ${surface} ${className}`}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          {icon && <div className="mb-2 text-[var(--role-ink,#0E6E78)] dark:text-gray-200" aria-hidden="true">{icon}</div>}
          <Heading className={`break-words ${titleClassName}`}>
            <Link href={href} className={STRETCH}>
              {title}
            </Link>
          </Heading>
          {description && <div className="mt-1 text-sm text-ink-2 dark:text-gray-300">{description}</div>}
          {children}
        </div>
        {badge && (
          <span className="whitespace-nowrap rounded-full bg-subtle px-2.5 py-0.5 text-xs font-semibold text-ink-2 dark:bg-gray-700 dark:text-gray-100">
            {badge}
          </span>
        )}
      </div>
      {actions && <div className="relative z-10 mt-3 flex flex-wrap gap-2">{actions}</div>}
    </article>
  );
}

type StatTone = "default" | "alert" | "warning";

const TONE: Record<StatTone, { surface: string; label: string; value: string; delta: string }> = {
  default: { surface: SURFACE, label: "text-ink-2 dark:text-gray-300", value: "text-ink dark:text-white", delta: "text-ink-3 dark:text-gray-400" },
  // Help requests and other "act now" counts.
  alert: {
    surface: "border-[#F4C7C2] bg-[#FDECEA] dark:border-red-800 dark:bg-red-950/40",
    label: "text-[#9B2A20] dark:text-red-200",
    value: "text-[#9B2A20] dark:text-red-100",
    delta: "text-[#9B2A20] dark:text-red-200",
  },
  warning: { surface: SURFACE, label: "text-ink-2 dark:text-gray-300", value: "text-ink dark:text-white", delta: "text-amber-700 dark:text-amber-300" },
};

/**
 * Label (13, with an optional 16 px icon), value 34/600, optional delta line (12). `tone="alert"` tints it red.
 * With `href` it is a LinkCard (name = label); without, a static card with no hover.
 */
export function StatTile({
  value, label, href, icon, delta, tone = "default", valueClassName, className = "", surface, labelClassName,
}: {
  value: ReactNode;
  label: string;
  href?: string;
  icon?: ReactNode;
  /** The line under the number ("1 live now · next at 6:00 PM", "2 past 48 h"). */
  delta?: ReactNode;
  tone?: StatTone;
  valueClassName?: string;
  labelClassName?: string;
  className?: string;
  surface?: string;
}) {
  const t = TONE[tone];
  const labelCls = `flex items-center gap-2 text-[13px] ${labelClassName ?? t.label}`;
  const iconEl = icon ? <span className="inline-flex text-base leading-none [&>svg]:h-4 [&>svg]:w-4" aria-hidden="true">{icon}</span> : null;
  const rest = (
    <>
      <span className={`block text-[34px] font-semibold leading-tight ${valueClassName ?? t.value}`}>{value}</span>
      {delta && <span className={`block text-xs ${t.delta}`}>{delta}</span>}
    </>
  );
  const box = `flex flex-col gap-1.5 rounded-card border px-5 py-[18px] ${surface ?? t.surface} ${className}`;
  return href ? (
    <article className={`${LINK_BOX} ${box}`}>
      <p className={labelCls}>
        {iconEl}
        <Link href={href} className={STRETCH}>{label}</Link>
      </p>
      {rest}
    </article>
  ) : (
    <div className={box}>
      <p className={labelCls}>
        {iconEl}
        {label}
      </p>
      {rest}
    </div>
  );
}
