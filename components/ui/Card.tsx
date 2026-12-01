// @featuretrace:ui-card — One card primitive: static Card, LinkCard (stretched title link + secondary actions), StatTile.
// Layer: frontend
// Data flow: props → <article> with one primary <a> (title) stretched over the card; actions layered above it (global)
// Related: components/dashboard/ActionCardsSection.tsx, components/help/HelpRequestList.tsx, app/dashboard/tutor/my-day/MyDayClient.tsx
// Tests: tests/api/card.test.tsx
//
// Pattern: Heydon Pickering / Adrian Roselli "block links" and Chrome's card guidance — the title is the only
// primary link (so its accessible name is the title, not the whole card), its ::after covers the card,
// and secondary controls sit above it (relative z-10). No translate/scale on hover (it moves the tap target).
import Link from "next/link";
import type { ReactNode } from "react";

const SURFACE = "border-gray-200 bg-white dark:border-gray-700 dark:bg-gray-800";
const BOX = "rounded-xl border p-4 shadow-sm";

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

const LINK_BOX =
  "relative transition-shadow hover:shadow-md active:shadow-none has-[.card-link:focus-visible]:ring-4 has-[.card-link:focus-visible]:ring-blue-500 dark:has-[.card-link:focus-visible]:ring-blue-300";
const STRETCH = "card-link focus:outline-none after:absolute after:inset-0 after:rounded-xl after:content-['']";

export function LinkCard({
  href, title, description, icon, badge, actions, children, className = "", surface = SURFACE,
  titleClassName = "text-lg font-semibold text-gray-900 dark:text-white", as: Heading = "h3",
}: LinkCardProps) {
  return (
    <article
      className={`${LINK_BOX} ${BOX} ${surface} ${className}`}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          {icon && <div className="mb-2 text-blue-700 dark:text-blue-300" aria-hidden="true">{icon}</div>}
          <Heading className={`break-words ${titleClassName}`}>
            <Link href={href} className={STRETCH}>
              {title}
            </Link>
          </Heading>
          {description && <div className="mt-1 text-sm text-gray-700 dark:text-gray-300">{description}</div>}
          {children}
        </div>
        {badge && (
          <span className="whitespace-nowrap rounded-full bg-blue-100 px-3 py-1 text-xs font-semibold text-blue-900 dark:bg-blue-900/40 dark:text-blue-100">
            {badge}
          </span>
        )}
      </div>
      {actions && <div className="relative z-10 mt-3 flex flex-wrap gap-2">{actions}</div>}
    </article>
  );
}

/** A number with its label. With `href` it is a LinkCard (name = label); without, a static Card with no hover. */
export function StatTile({
  value, label, href, icon, valueClassName = "text-gray-900 dark:text-white", className = "", surface,
  labelClassName = "text-gray-700 dark:text-gray-300",
}: {
  value: ReactNode;
  label: string;
  href?: string;
  icon?: ReactNode;
  valueClassName?: string;
  labelClassName?: string;
  className?: string;
  surface?: string;
}) {
  const body = (
    <div className="flex items-center justify-between gap-2">
      {icon && <span className="text-3xl" aria-hidden="true">{icon}</span>}
      <span className={`text-3xl font-bold ${valueClassName}`}>{value}</span>
    </div>
  );
  const labelCls = `mt-1 text-sm font-medium ${labelClassName}`;
  return href ? (
    <article className={`${LINK_BOX} ${BOX} ${surface ?? SURFACE} ${className}`}>
      {body}
      <p className={labelCls}>
        <Link href={href} className={STRETCH}>{label}</Link>
      </p>
    </article>
  ) : (
    <Card className={className} surface={surface}>
      {body}
      <p className={labelCls}>{label}</p>
    </Card>
  );
}
