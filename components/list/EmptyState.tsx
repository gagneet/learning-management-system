// @featuretrace:list-toolkit — "Nothing yet" vs "no matches" (with Clear), so an empty list never looks broken.
// Layer: frontend
import Link from "next/link";
import type { ReactNode } from "react";
import { textLink } from "./ListToolbar";

export default function EmptyState({ filtered, clearHref, none, noneAction }: {
  filtered: boolean; clearHref: string; none: ReactNode; noneAction?: ReactNode;
}) {
  return (
    <div className="rounded-xl border border-gray-200 bg-white p-6 text-center dark:border-gray-700 dark:bg-gray-800">
      {filtered ? (
        <>
          <p className="text-lg text-gray-900 dark:text-white">No matches.</p>
          <Link href={clearHref} className={textLink}>Clear search and filters</Link>
        </>
      ) : (
        <>
          <p className="text-lg text-gray-900 dark:text-white">{none}</p>
          {noneAction}
        </>
      )}
    </div>
  );
}
