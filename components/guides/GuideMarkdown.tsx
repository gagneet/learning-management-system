// @featuretrace:user-guides — GD-2: renders a parsed guide as React elements (text is escaped by React; no HTML is injected).
// Layer: frontend
// Data flow: parseMarkdown blocks → headings, lists, tables (wide tables scroll in their own box) (global)
// Related: lib/guides.ts
//          app/docs/[role]/page.tsx
// Tests: tests/api/user-guides.test.ts
import Link from "next/link";
import { Fragment, type ReactNode } from "react";
import { parseInline, type Block, type Inline, type List } from "@/lib/guides";
import { proseLink } from "@/components/marketing/Prose";

const CODE = "rounded bg-subtle px-1.5 py-0.5 font-mono text-[13px] text-ink dark:bg-gray-900 dark:text-gray-100";

function Inlines({ nodes }: { nodes: Inline[] }): ReactNode {
  return nodes.map((n, i) => {
    if (n.kind === "text") return <Fragment key={i}>{n.text}</Fragment>;
    if (n.kind === "code") return <code key={i} className={CODE}>{n.text}</code>;
    if (n.kind === "strong") return <strong key={i}><Inlines nodes={n.children} /></strong>;
    if (!n.href) return <Fragment key={i}><Inlines nodes={n.children} /></Fragment>;
    return n.href.startsWith("/") ? (
      <Link key={i} href={n.href} className={proseLink}><Inlines nodes={n.children} /></Link>
    ) : (
      <a key={i} href={n.href} className={proseLink}><Inlines nodes={n.children} /></a>
    );
  });
}

const md = (text: string) => <Inlines nodes={parseInline(text)} />;

function ListView({ list }: { list: List }) {
  const Tag = list.ordered ? "ol" : "ul";
  return (
    <Tag className={`flex max-w-[68ch] flex-col gap-1.5 pl-5 ${list.ordered ? "list-decimal" : "list-disc"} marker:text-ink-3 dark:marker:text-gray-400`}>
      {list.items.map((it, i) => (
        <li key={i}>
          {md(it.text)}
          {it.lists.map((l, j) => (
            <div key={j} className="mt-1.5">
              <ListView list={l} />
            </div>
          ))}
        </li>
      ))}
    </Tag>
  );
}

export default function GuideMarkdown({ blocks }: { blocks: Block[] }) {
  return blocks.map((b, i) => {
    if (b.kind === "h") {
      if (b.level === 1) return <h1 key={i} id={b.id} className="text-[28px] font-semibold tracking-[-0.02em] text-ink dark:text-white">{b.text}</h1>;
      if (b.level === 2) return <h2 key={i} id={b.id} className="text-ink dark:text-white">{md(b.text)}</h2>;
      return <h3 key={i} id={b.id} className="mt-1 scroll-mt-24 text-base font-semibold text-ink dark:text-white">{md(b.text)}</h3>;
    }
    if (b.kind === "p") return <p key={i}>{md(b.text)}</p>;
    if (b.kind === "list") return <ListView key={i} list={b} />;
    return (
      <div key={i} className="relative max-w-full overflow-x-auto rounded-[12px] border border-line dark:border-gray-700">
        <table className="w-full min-w-[480px] border-collapse text-left text-sm">
          <thead className="bg-subtle dark:bg-gray-900">
            <tr>{b.head.map((c, j) => <th key={j} scope="col" className="px-3 py-2 font-semibold">{md(c)}</th>)}</tr>
          </thead>
          <tbody>
            {b.rows.map((r, j) => (
              <tr key={j} className="border-t border-line-soft dark:border-gray-700">
                {r.map((c, k) => <td key={k} className="px-3 py-2 align-top">{md(c)}</td>)}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    );
  });
}
