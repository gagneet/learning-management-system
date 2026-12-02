// @featuretrace:marketing-site — /features/{slug}: the seven feature pages, one shared template (intro, screenshot slot, 3 points, related).
// Layer: frontend
// Data flow: params.slug → featureBySlug (lib/marketing/features.ts) → FeatureTemplate; unknown slugs 404 (static params only)
// Related: components/marketing/FeatureTemplate.tsx
// Tests: tests/api/marketing-pages.test.ts
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { MarketingShell } from "@/components/marketing/MarketingShell";
import { FeatureTemplate } from "@/components/marketing/FeatureTemplate";
import { FEATURE_SLUGS, featureBySlug } from "@/lib/marketing/features";

export const dynamicParams = false;

export function generateStaticParams(): { slug: string }[] {
  return FEATURE_SLUGS.map((slug) => ({ slug }));
}

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const feature = featureBySlug((await params).slug);
  return feature ? { title: `${feature.title} | AetherLearn`, description: feature.summary } : {};
}

export default async function FeaturePage({ params }: Props) {
  const feature = featureBySlug((await params).slug);
  if (!feature) notFound();
  return (
    <MarketingShell>
      <FeatureTemplate feature={feature} />
    </MarketingShell>
  );
}
