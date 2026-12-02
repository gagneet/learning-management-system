// @featuretrace:list-toolkit — Previous / "Page x of y" / Next, built from the current URL state.
// Layer: frontend
// Related: lib/list-params.ts
import Link from "next/link";
import { listHref } from "@/lib/list-params";
import { textLink } from "./ListToolbar";

export default function Pager({ base, current, page, total, pageSize }: {
  base: string; current: Record<string, string | undefined>; page: number; total: number; pageSize: number;
}) {
  const pages = Math.max(1, Math.ceil(total / pageSize));
  if (pages <= 1) return null;
  return (
    <nav aria-label="Pages" className="flex items-center justify-between gap-4">
      {page > 1 ? <Link href={listHref(base, current, { page: String(page - 1) })} className={textLink}>← Previous</Link> : <span />}
      <span className="font-mono text-xs text-ink-2 dark:text-gray-200">Page {Math.min(page, pages)} of {pages}</span>
      {page < pages ? <Link href={listHref(base, current, { page: String(page + 1) })} className={textLink}>Next →</Link> : <span />}
    </nav>
  );
}
