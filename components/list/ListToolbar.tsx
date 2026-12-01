// @featuretrace:list-toolkit — One toolbar for record lists: search, filters, sort + order, Apply/Clear, announced count.
// Layer: frontend
// Data flow: ListParams → GET form (works without JS) → URL → server page re-queries (global)
// Related: components/list/SearchBox.tsx, components/list/Pager.tsx, lib/list-params.ts
import Link from "next/link";
import type { ReactNode } from "react";
import SearchBox from "./SearchBox";

export const field = "min-h-11 rounded-lg border border-gray-300 bg-white px-3 py-2 text-gray-900 dark:border-gray-600 dark:bg-gray-900 dark:text-white";
export const fieldLabel = "block text-sm font-medium text-gray-700 dark:text-gray-200";
export const textLink = "inline-flex min-h-11 items-center font-semibold text-blue-700 underline dark:text-blue-300";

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
        className="flex flex-wrap items-end gap-3 rounded-xl border border-gray-200 bg-white p-4 shadow-sm dark:border-gray-700 dark:bg-gray-800"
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
        <button type="submit" className="min-h-11 rounded-lg bg-blue-700 px-4 py-2 font-semibold text-white hover:bg-blue-800 focus:outline-none focus-visible:ring-4 focus-visible:ring-blue-400">
          Apply
        </button>
        {filtered && <Link href={clearHref} className={textLink}>Clear</Link>}
      </form>
      <p role="status" className="font-medium text-gray-800 dark:text-gray-200">
        {total} {total === 1 ? noun[0] : noun[1]}
      </p>
    </>
  );
}
