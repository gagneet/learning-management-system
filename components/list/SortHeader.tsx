// @featuretrace:list-toolkit — Sortable table header: a link that flips asc/desc; aria-sort only on the sorted column.
// Layer: frontend
// Related: lib/list-params.ts
import Link from "next/link";
import { listHref, type SortDir } from "@/lib/list-params";

export default function SortHeader({ label, sortKey, sort, dir, base, current, defaultDir = "asc", className = "" }: {
  label: string; sortKey: string; sort: string; dir: SortDir; base: string; current: Record<string, string | undefined>;
  defaultDir?: SortDir; className?: string;
}) {
  const active = sort === sortKey;
  const next: SortDir = active ? (dir === "asc" ? "desc" : "asc") : defaultDir;
  return (
    <th scope="col" aria-sort={active ? (dir === "asc" ? "ascending" : "descending") : undefined} className={className}>
      <Link href={listHref(base, current, { sort: sortKey, dir: next })} className="inline-flex min-h-11 min-w-11 items-center gap-1 underline-offset-2 hover:underline">
        {label}
        {active && <span aria-hidden="true">{dir === "asc" ? "▲" : "▼"}</span>}
      </Link>
    </th>
  );
}
