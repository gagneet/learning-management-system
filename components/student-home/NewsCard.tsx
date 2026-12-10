// @featuretrace:student-news — NOT-6: the News card. Ages 5–8: a picture per notice, large type, "Well done!" on good news. Ages 9–13: a plain list.
// Layer: frontend
// Data flow: takeStudentNews (own unread rows, already marked read) → NewsCard → each notice links to its in-app `link` (global)
// Related: lib/student-news.ts
//          components/notification-icons.ts (iconFor, the bell's icons)
//          components/student-home/YoungHome.tsx
//          components/student-home/MiddleHome.tsx
// Tests: tests/api/student-news.test.ts
import Link from "next/link";
import { createElement, type ReactNode } from "react";
import { iconFor } from "@/components/notification-icons";
import type { NewsItem } from "@/lib/student-news";
import type { StudentTier } from "@/lib/student-band";

/** Good news gets a cheer on the 5–8 card (UI only; the stored text stays plain). */
const CHEER_TYPES = new Set(["ACHIEVEMENT_EARNED", "ASSESSMENT_PROMOTED"]);

/** Only in-app paths become links. */
const href = (link: string | null) => (link && link.startsWith("/") && !link.startsWith("//") ? link : null);

function Item({ n, className, children }: { n: NewsItem; className: string; children: ReactNode }) {
  const to = href(n.link);
  return to ? (
    <Link href={to} className={className}>
      {children}
    </Link>
  ) : (
    <div className={className}>{children}</div>
  );
}

export default function NewsCard({ items, tier }: { items: NewsItem[]; tier: StudentTier }) {
  if (items.length === 0) return null;

  if (tier === "tier1") {
    return (
      <section aria-labelledby="news-young" className="flex flex-col gap-4 rounded-card-young border-[3px] border-[#F3E4C6] bg-white px-8 py-7 dark:border-gray-700 dark:bg-gray-800">
        <h2 id="news-young" className="text-[30px] font-semibold leading-tight text-[#2A2340] dark:text-white">News</h2>
        <ul className="flex flex-col gap-4">
          {items.map((n) => (
            <li key={n.id}>
              <Item n={n} className="flex items-center gap-5 rounded-[20px] bg-[#FFF6E5] px-5 py-4 text-[#2A2340] transition-colors duration-150 hover:bg-[#FDEBC8] dark:bg-gray-700 dark:text-white">
                <span className="flex h-16 w-16 shrink-0 items-center justify-center rounded-full bg-owl text-[#2A2340]" aria-hidden="true">
                  {createElement(iconFor(n.type), { className: "h-9 w-9", "aria-hidden": true })}
                </span>
                <span className="flex min-w-0 flex-col gap-1">
                  {CHEER_TYPES.has(n.type) && <strong className="text-[28px] font-bold leading-tight">Well done!</strong>}
                  <span className="font-read text-2xl">{n.message}</span>
                </span>
              </Item>
            </li>
          ))}
        </ul>
      </section>
    );
  }

  return (
    <section aria-labelledby="news-middle" className="flex flex-col gap-3.5 rounded-card-student border border-[#E2E8E6] bg-white px-6 py-[22px] dark:border-gray-700 dark:bg-gray-800">
      <h2 id="news-middle" className="text-lg font-semibold text-ink dark:text-white">News</h2>
      <ul className="flex flex-col divide-y divide-line dark:divide-gray-700">
        {items.map((n) => (
          <li key={n.id}>
            <Item n={n} className="flex items-start gap-3 py-2.5 text-ink hover:underline dark:text-gray-100 [@media(pointer:coarse)]:min-h-11">
              {createElement(iconFor(n.type), { className: "mt-0.5 h-5 w-5 shrink-0 text-ink-2 dark:text-gray-300", "aria-hidden": true })}
              <span className="flex min-w-0 flex-col">
                <strong className="font-semibold">{n.title}</strong>
                <span className="font-read text-ink-2 dark:text-gray-300">{n.message}</span>
              </span>
            </Item>
          </li>
        ))}
      </ul>
    </section>
  );
}
