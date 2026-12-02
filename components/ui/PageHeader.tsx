// @featuretrace:ui-primitives — Page header: mono eyebrow, H1 (30/600, −0.02em), optional description, actions on the right.
// Layer: frontend
// Related: components/ui/Segmented.tsx
// Tests: tests/api/ui-primitives.test.ts
import type { ReactNode } from "react";

export function PageHeader({
  eyebrow, title, description, actions, size = "staff", className = "",
}: {
  eyebrow?: ReactNode;
  title: ReactNode;
  description?: ReactNode;
  /** One primary button at most, top right. */
  actions?: ReactNode;
  /** staff 30 px · tier2 34 px · tier1 48 px/700. */
  size?: "staff" | "tier2" | "tier1";
  className?: string;
}) {
  const h1 =
    size === "tier1" ? "text-[40px] font-bold sm:text-[48px]" : size === "tier2" ? "text-[30px] font-semibold sm:text-[34px]" : "text-[26px] font-semibold sm:text-[30px]";
  return (
    <header className={`flex flex-col gap-4 sm:flex-row sm:items-end ${className}`}>
      <div className="min-w-0 flex-1">
        {eyebrow && <p className="font-mono text-xs uppercase tracking-[0.04em] text-ink-3 dark:text-gray-400">{eyebrow}</p>}
        <h1 className={`mt-1.5 leading-tight tracking-[-0.02em] text-ink dark:text-white ${h1}`}>{title}</h1>
        {description && <p className="mt-1.5 max-w-3xl text-sm text-ink-2 dark:text-gray-300">{description}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </header>
  );
}
