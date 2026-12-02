// @featuretrace:marketing-site — Home (/): the public marketing page in the redesign system.
// Layer: frontend
// Related: components/marketing/HomeContent.tsx, components/marketing/MarketingShell.tsx
// Tests: tests/home.spec.ts
import type { Metadata } from "next";
import { MarketingShell } from "@/components/marketing/MarketingShell";
import { HomeContent } from "@/components/marketing/HomeContent";

export const metadata: Metadata = {
  title: "AetherLearn | Small-group tutoring, in the room and online",
  description: "AetherLearn runs a tutoring centre's hybrid sessions, students, families and fees in one place.",
};

export default function Home() {
  return (
    <MarketingShell>
      <HomeContent />
    </MarketingShell>
  );
}
