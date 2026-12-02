// @featuretrace:page-templates — Template C (record detail): avatar or icon, name, meta line, chips, actions; names the record in the trail.
// Layer: frontend
// Related: components/navigation/PageCrumb.tsx
// Tests: tests/api/page-templates.test.ts
import type { ReactNode } from "react";
import PageCrumb from "@/components/navigation/PageCrumb";

const initialsOf = (name: string) =>
  name.split(" ").filter(Boolean).map((p) => p[0]).join("").slice(0, 2).toUpperCase() || "?";

export function RecordHeader({
  name, eyebrow, meta, chips, actions, icon, avatar = true, crumb = true,
}: {
  name: string;
  eyebrow?: ReactNode;
  /** "Year 5 · Numeracy L7 · Reading L6". */
  meta?: ReactNode;
  chips?: ReactNode;
  actions?: ReactNode;
  /** An icon instead of initials (sessions, invoices, classes). */
  icon?: ReactNode;
  avatar?: boolean;
  /** Replace the generic noun in the breadcrumb with this record's name. */
  crumb?: boolean;
}) {
  return (
    <header className="flex flex-col gap-4 rounded-card border border-line bg-white px-6 py-5 dark:border-gray-700 dark:bg-gray-800 sm:flex-row sm:items-center">
      {crumb && <PageCrumb label={name} />}
      {(icon || avatar) && (
        <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-[var(--role-pill,#F3F1EC)] text-lg font-semibold text-[var(--role-ink,#1C2430)] dark:bg-gray-700 dark:text-white" aria-hidden="true">
          {icon ?? initialsOf(name)}
        </span>
      )}
      <div className="min-w-0 flex-1">
        {eyebrow && <p className="font-mono text-xs uppercase tracking-[0.04em] text-ink-3 dark:text-gray-400">{eyebrow}</p>}
        <h1 className="truncate text-[26px] font-semibold tracking-[-0.02em] text-ink dark:text-white">{name}</h1>
        {meta && <p className="mt-0.5 text-[13px] text-ink-2 dark:text-gray-300">{meta}</p>}
        {chips && <div className="mt-2 flex flex-wrap gap-1.5">{chips}</div>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </header>
  );
}
