// @featuretrace:list-toolkit — One toolbar for record lists: search, filters, sort + order, Apply/Clear, announced count.
// Layer: frontend
// Data flow: ListParams → GET form (works without JS) → URL → server page re-queries (global)
// Related: components/list/SearchBox.tsx, components/list/Pager.tsx, lib/list-params.ts
import Link from "next/link";
import type { ReactNode } from "react";
import SearchBox from "./SearchBox";

export const field = "min-h-11 rounded-[10px] border border-line bg-white px-3 py-2 text-sm text-ink dark:border-gray-600 dark:bg-gray-900 dark:text-white";
export const fieldLabel = "block text-[13px] font-medium text-ink-2 dark:text-gray-200";
// Inline links use the role ink (≥ 4.5:1 on paper and white for every role).
export const textLink = "inline-flex min-h-11 items-center font-semibold text-[var(--role-ink,#0E6E78)] underline underline-offset-4 dark:text-blue-300";

export interface SelectDef {
  name: string;
  label: string;
  value: string | undefined;
  options: readonly (readonly [string, string])[];
  /** Label for the empty option ("Any"); omit when a value is always set. */
  any?: string;
}

export default function ListToolbar({
  id, label, searchLabel, selects = [], children, clearHref, filtered, total, noun, stateKey,
}: {
  /** Prefix for field ids. */
  id: string;
  /** Accessible name of the search landmark. */
  label: string;
  searchLabel: string;
  selects?: SelectDef[];
  /** Extra fields (e.g. date inputs). */
  children?: ReactNode;
  clearHref: string;
  filtered: boolean;
  total: number;
  noun: readonly [singular: string, plural: string];
  /** Changes whenever the URL's filters change, so the uncontrolled fields re-mount with the new values. */
  stateKey: string;
}) {
  return (
    <>
      <form
        key={stateKey}
        method="get"
        role="search"
        aria-label={label}
        className="flex flex-wrap items-end gap-3 rounded-card border border-line bg-white p-4 dark:border-gray-700 dark:bg-gray-800"
      >
        <SearchBox id={`${id}-q`} label={searchLabel} />
        {selects.map((s) => (
          <div key={s.name}>
            <label htmlFor={`${id}-${s.name}`} className={fieldLabel}>{s.label}</label>
            <select id={`${id}-${s.name}`} name={s.name} defaultValue={s.value ?? ""} className={field}>
              {s.any && <option value="">{s.any}</option>}
              {s.options.map(([v, t]) => <option key={v} value={v}>{t}</option>)}
            </select>
          </div>
        ))}
        {children}
        <button type="submit" className="min-h-11 rounded-[10px] bg-ink px-4 py-2 text-sm font-semibold text-white hover:bg-[#10161F] dark:bg-white dark:text-ink">
          Apply
        </button>
        {filtered && <Link href={clearHref} className={textLink}>Clear</Link>}
      </form>
      <p role="status" className="text-[13px] font-medium text-ink-2 dark:text-gray-200">
        {total} {total === 1 ? noun[0] : noun[1]}
      </p>
    </>
  );
}
