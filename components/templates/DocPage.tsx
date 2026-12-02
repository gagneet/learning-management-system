// @featuretrace:page-templates — Template H (document): printable page (reports, invoices, labels, legal) with an optional contents sidebar.
// Layer: frontend
// Related: components/Header.tsx, components/Footer.tsx (public pages)
// Tests: tests/api/page-templates.test.ts
import type { ReactNode } from "react";

export function DocPage({
  title, eyebrow, meta, actions, contents, children,
}: {
  title: ReactNode;
  eyebrow?: ReactNode;
  meta?: ReactNode;
  /** Print / Share buttons; hidden when printing. */
  actions?: ReactNode;
  /** Long documents: [{ id, label }] linking to section ids. */
  contents?: { id: string; label: string }[];
  children: ReactNode;
}) {
  return (
    <main id="main-content" className="flex-1 px-4 pb-12 pt-8 print:p-0 sm:px-8">
      <div className={`mx-auto flex w-full max-w-[1176px] gap-8 ${contents?.length ? "lg:grid lg:grid-cols-[220px_minmax(0,1fr)]" : ""}`}>
        {contents && contents.length > 0 && (
          <nav aria-label="Contents" className="hidden self-start lg:sticky lg:top-24 lg:block print:hidden">
            <p className="mb-2 font-mono text-[11px] uppercase tracking-[0.06em] text-ink-3 dark:text-gray-400">Contents</p>
            <ol className="flex flex-col gap-0.5 text-[13px]">
              {contents.map((c) => (
                <li key={c.id}>
                  <a href={`#${c.id}`} className="flex min-h-9 items-center rounded-md px-2 text-ink-2 hover:bg-subtle hover:text-ink dark:text-gray-300 dark:hover:bg-gray-800">
                    {c.label}
                  </a>
                </li>
              ))}
            </ol>
          </nav>
        )}
        <article className="mx-auto w-full max-w-[880px] rounded-card border border-line bg-white px-6 py-8 print:max-w-none print:border-0 print:px-0 sm:px-10 dark:border-gray-700 dark:bg-gray-800">
          <header className="mb-6 flex flex-col gap-3 border-b border-line-soft pb-5 sm:flex-row sm:items-end dark:border-gray-700">
            <div className="min-w-0 flex-1">
              {eyebrow && <p className="font-mono text-xs uppercase tracking-[0.04em] text-ink-3 dark:text-gray-400">{eyebrow}</p>}
              <h1 className="mt-1 text-[28px] font-semibold tracking-[-0.02em] text-ink dark:text-white">{title}</h1>
              {meta && <p className="mt-1 text-[13px] text-ink-2 dark:text-gray-300">{meta}</p>}
            </div>
            {actions && <div className="flex gap-2 print:hidden">{actions}</div>}
          </header>
          <div className="prose-doc flex flex-col gap-5 text-[15px] leading-relaxed text-ink dark:text-gray-100 [&_h2]:mt-4 [&_h2]:scroll-mt-24 [&_h2]:text-lg [&_h2]:font-semibold [&_p]:max-w-[68ch]">{children}</div>
        </article>
      </div>
    </main>
  );
}
