// @featuretrace:user-guides — GD-2: /docs/<role> renders that role's guide from docs/user-guides/roles/<role>.md. Public: no private data.
// Layer: router
// Data flow: slug (whitelist; unknown → 404) → read Markdown at build → parseMarkdown → DocPage + GuideMarkdown (global)
// GD-3: the parent and student guides offer "Take the tour" (replay).
// Related: lib/guides.ts
//          components/guides/GuideMarkdown.tsx
//          app/docs/page.tsx
// Tests: tests/api/user-guides.test.ts
import { readFile } from "node:fs/promises";
import path from "node:path";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { DocPage } from "@/components/templates";
import { MarketingShell } from "@/components/marketing/MarketingShell";
import { proseLink } from "@/components/marketing/Prose";
import GuideMarkdown from "@/components/guides/GuideMarkdown";
import { GUIDES, isGuideSlug, parseMarkdown, type GuideSlug } from "@/lib/guides";

type Props = { params: Promise<{ role: string }> };

export const dynamicParams = false; // only the known guides; anything else is a 404
export const generateStaticParams = () => GUIDES.map((g) => ({ role: g.slug }));

async function load(slug: string) {
  if (!isGuideSlug(slug)) notFound();
  const src = await readFile(path.join(process.cwd(), "docs/user-guides/roles", `${slug}.md`), "utf8");
  const blocks = parseMarkdown(src);
  const h1 = blocks.find((b) => b.kind === "h" && b.level === 1);
  return { slug: slug as GuideSlug, blocks: blocks.filter((b) => b !== h1), title: h1?.kind === "h" ? h1.text : GUIDES.find((g) => g.slug === slug)!.title };
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { title } = await load((await params).role);
  return { title: `${title} | AetherLearn` };
}

/** GD-3: the tour can be replayed from its role's guide (it never runs during a live session). */
const TOUR: Partial<Record<GuideSlug, string>> = { parent: "/dashboard/parent?tour=1", student: "/dashboard/student?tour=1" };

export default async function GuidePage({ params }: Props) {
  const { slug, title, blocks } = await load((await params).role);
  const contents = blocks.flatMap((b) => (b.kind === "h" && b.level === 2 ? [{ id: b.id, label: b.text.replace(/\*\*|`/g, "") }] : []));
  return (
    <MarketingShell>
      <DocPage
        eyebrow="User guide"
        title={title}
        meta={<Link href="/docs" className={proseLink}>All guides</Link>}
        actions={TOUR[slug] && <Link href={TOUR[slug]} className={proseLink}>Take the tour</Link>}
        contents={contents}
      >
        <GuideMarkdown blocks={blocks} />
      </DocPage>
    </MarketingShell>
  );
}
