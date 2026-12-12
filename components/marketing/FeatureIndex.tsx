// @featuretrace:marketing-site — /features: every feature page as a card, then a demo call to action.
// Layer: frontend
// Data flow: lib/marketing/features.ts FEATURES → cards (pure view) ← app/features/page.tsx
// Related: components/marketing/FeatureTemplate.tsx
// Tests: tests/api/marketing-pages.test.ts
import Link from "next/link";
import { LinkCard } from "@/components/ui/Card";
import { FEATURES } from "@/lib/marketing/features";
import { Column, Eyebrow, MarketingMain, pillPrimary } from "./MarketingShell";
import { FeatureIcon } from "./FeatureIcon";
import { DemoBand } from "./DemoBand";

export function FeatureIndex() {
  return (
    <MarketingMain>
      <Column className="flex flex-col gap-12 pb-20 pt-12 sm:pt-16">
        <header className="flex max-w-[720px] flex-col gap-4">
          <Eyebrow>Features</Eyebrow>
          <h1 className="text-[34px] font-semibold leading-tight tracking-[-0.02em] text-ink sm:text-[44px] dark:text-white">
            What the AetherLearn software does
          </h1>
          <p className="text-lg leading-relaxed text-ink-2 dark:text-gray-300">
            Our centres run on it: hybrid sessions, levels by ability, rewards for mastery, fees and the controls around them. Each page says what the
            feature does today. Other tutoring centres can use it too, by arrangement.
          </p>
          <div>
            <Link href="/for-centres" className={pillPrimary}>
              Use it at your centre
            </Link>
          </div>
        </header>
        <ul className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {FEATURES.map((f) => (
            <li key={f.slug} className="flex">
              <LinkCard
                className="w-full"
                href={`/features/${f.slug}`}
                title={f.title}
                as="h2"
                titleClassName="text-lg font-semibold text-ink dark:text-white"
                description={f.summary}
                icon={<FeatureIcon name={f.icon} />}
              />
            </li>
          ))}
        </ul>
      </Column>
      <DemoBand />
    </MarketingMain>
  );
}
