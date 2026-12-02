// @featuretrace:marketing-site — /features: index of the seven feature pages.
// Layer: frontend
// Related: components/marketing/FeatureIndex.tsx, app/features/[slug]/page.tsx
import type { Metadata } from "next";
import { MarketingShell } from "@/components/marketing/MarketingShell";
import { FeatureIndex } from "@/components/marketing/FeatureIndex";

export const metadata: Metadata = {
  title: "Features | AetherLearn",
  description: "What AetherLearn does for a tutoring centre: hybrid sessions, levels by ability, rewards for mastery, fees and access control.",
};

export default function FeaturesPage() {
  return (
    <MarketingShell>
      <FeatureIndex />
    </MarketingShell>
  );
}
