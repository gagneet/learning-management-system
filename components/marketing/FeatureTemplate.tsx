// @featuretrace:marketing-site — The one feature template (page plan H): intro, screenshot slot, three points, related features.
// Layer: frontend
// Data flow: lib/marketing/features.ts Feature → this view (pure, no hooks) ← app/features/[slug]/page.tsx
// Related: components/marketing/MarketingShell.tsx, components/marketing/ScreenshotSlot.tsx
// Tests: tests/api/marketing-pages.test.ts
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { LinkCard } from "@/components/ui/Card";
import { relatedFeatures, type Feature } from "@/lib/marketing/features";
import { Column, Eyebrow, MarketingMain, pillPrimary, pillSecondary, textLink } from "./MarketingShell";
import { ScreenshotSlot } from "./ScreenshotSlot";
import { FeatureIcon } from "./FeatureIcon";

export function FeatureTemplate({ feature }: { feature: Feature }) {
  const related = relatedFeatures(feature.slug);
  return (
    <MarketingMain>
      <Column className="flex flex-col gap-16 pb-20 pt-12 sm:pt-16">
        <section className="grid items-center gap-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]" aria-labelledby="feature-title">
          <div className="flex flex-col gap-5">
            <span className="flex h-11 w-11 items-center justify-center rounded-[12px] border border-line bg-white text-ink dark:border-gray-700 dark:bg-gray-800 dark:text-white">
              <FeatureIcon name={feature.icon} />
            </span>
            <Eyebrow>Feature</Eyebrow>
            <h1 id="feature-title" className="-mt-3 text-[34px] font-semibold leading-tight tracking-[-0.02em] text-ink sm:text-[44px] dark:text-white">
              {feature.title}
            </h1>
            <p className="max-w-[56ch] text-lg leading-relaxed text-ink-2 dark:text-gray-300">{feature.intro}</p>
            <div className="flex flex-wrap gap-3">
              <Link href="/contact#book" className={pillPrimary}>
                Book a demo
              </Link>
              <Link href="/login" className={pillSecondary}>
                Sign in
              </Link>
            </div>
          </div>
          <ScreenshotSlot caption={feature.screenshot} />
        </section>

        <section aria-labelledby="points-title" className="flex flex-col gap-6">
          <h2 id="points-title" className="text-2xl font-semibold tracking-[-0.01em] text-ink dark:text-white">
            What it does
          </h2>
          <ol className="grid gap-5 md:grid-cols-3">
            {feature.points.map((p, i) => (
              <li key={p.title} data-point className="flex flex-col gap-2 rounded-card border border-line bg-white p-6 dark:border-gray-700 dark:bg-gray-800">
                <span className="font-mono text-xs text-ink-2 dark:text-gray-300" aria-hidden="true">
                  {String(i + 1).padStart(2, "0")}
                </span>
                <h3 className="text-lg font-semibold text-ink dark:text-white">{p.title}</h3>
                <p className="text-[15px] leading-relaxed text-ink-2 dark:text-gray-300">{p.body}</p>
              </li>
            ))}
          </ol>
        </section>

        <section aria-labelledby="related-title" className="flex flex-col gap-6">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <h2 id="related-title" className="text-2xl font-semibold tracking-[-0.01em] text-ink dark:text-white">
              Related features
            </h2>
            <Link href="/features" className={`inline-flex min-h-11 items-center gap-1.5 text-[15px] ${textLink}`}>
              All features
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
          <div className="grid gap-5 md:grid-cols-3">
            {related.map((r) => (
              <LinkCard key={r.slug} href={`/features/${r.slug}`} title={r.title} description={r.summary} icon={<FeatureIcon name={r.icon} />} />
            ))}
          </div>
        </section>
      </Column>
    </MarketingMain>
  );
}
