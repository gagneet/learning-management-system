// @featuretrace:marketing-site — Home (/): the public marketing page in the redesign system.
// Layer: frontend
// Related: components/marketing/HomeContent.tsx, components/marketing/MarketingShell.tsx
// Tests: tests/home.spec.ts
import type { Metadata } from "next";
import { MarketingShell } from "@/components/marketing/MarketingShell";
import { HomeContent } from "@/components/marketing/HomeContent";

export const metadata: Metadata = {
  title: "AetherLearn | Small-group tutoring that your child looks forward to",
  description:
    "AetherLearn centres: small-group English and Maths tutoring, Foundation to Year 10. Each child on their own lesson, help when they are stuck, and session reports for parents. Book a demo.",
};

export default function Home() {
  return (
    <MarketingShell>
      <HomeContent />
    </MarketingShell>
  );
}
