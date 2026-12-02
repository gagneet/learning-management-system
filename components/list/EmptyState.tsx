// @featuretrace:list-toolkit — "Nothing yet" vs "no matches" (with Clear), so an empty list never looks broken.
// Layer: frontend
import Link from "next/link";
import type { ReactNode } from "react";
import { textLink } from "./ListToolbar";

export default function EmptyState({ filtered, clearHref, none, noneAction }: {
  filtered: boolean; clearHref: string; none: ReactNode; noneAction?: ReactNode;
}) {
  return (
    <div className="rounded-card border border-line bg-white px-6 py-8 text-center dark:border-gray-700 dark:bg-gray-800">
      {filtered ? (
        <>
          <p className="text-base text-ink dark:text-white">No matches.</p>
          <Link href={clearHref} className={textLink}>Clear search and filters</Link>
        </>
      ) : (
        <>
          <p className="text-base text-ink dark:text-white">{none}</p>
          {noneAction}
        </>
      )}
    </div>
  );
}
