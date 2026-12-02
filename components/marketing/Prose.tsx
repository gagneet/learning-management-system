// @featuretrace:marketing-site — Building blocks for long-form public pages inside DocPage (sections the contents sidebar links to, lists, callouts).
// Layer: frontend
// Related: components/templates/DocPage.tsx, app/{about,contact,support,docs,privacy,terms,gdpr}/page.tsx
// Tests: tests/api/marketing-pages.test.ts
import type { ReactNode } from "react";

/** A section whose h2 carries the id that DocPage's contents sidebar links to. */
export function DocSection({ id, title, children }: { id: string; title: string; children: ReactNode }) {
  return (
    <section aria-labelledby={id} className="flex flex-col gap-3">
      <h2 id={id} className="text-ink dark:text-white">
        {title}
      </h2>
      {children}
    </section>
  );
}

export function SubHeading({ children }: { children: ReactNode }) {
  return <h3 className="mt-1 text-base font-semibold text-ink dark:text-white">{children}</h3>;
}

export function Bullets({ items }: { items: ReactNode[] }) {
  return (
    <ul className="flex max-w-[68ch] list-disc flex-col gap-1.5 pl-5 marker:text-ink-3 dark:marker:text-gray-400">
      {items.map((item, i) => (
        <li key={i}>{item}</li>
      ))}
    </ul>
  );
}

/** Term + explanation pairs (rights, roles, what is logged). */
export function Terms({ items }: { items: { term: string; detail: ReactNode }[] }) {
  return (
    <dl className="flex max-w-[68ch] flex-col gap-2.5">
      {items.map((it) => (
        <div key={it.term}>
          <dt className="font-semibold text-ink dark:text-white">{it.term}</dt>
          <dd className="text-ink-2 dark:text-gray-300">{it.detail}</dd>
        </div>
      ))}
    </dl>
  );
}

/** A quiet boxed note (no colour-only meaning). */
export function Callout({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="max-w-[68ch] rounded-[12px] border border-line bg-subtle px-4 py-3 dark:border-gray-600 dark:bg-gray-900">
      <p className="font-semibold text-ink dark:text-white">{title}</p>
      <div className="mt-1 text-ink-2 dark:text-gray-300">{children}</div>
    </div>
  );
}

export const proseLink = "font-medium text-ink underline underline-offset-4 hover:no-underline dark:text-white";
