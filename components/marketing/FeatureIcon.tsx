// @featuretrace:marketing-site — Lucide icon for each feature page (decorative).
// Layer: frontend
// Related: lib/marketing/features.ts
import { Award, BookOpen, Brain, Building2, Receipt, ShieldCheck, Video, type LucideIcon } from "lucide-react";
import type { FeatureIcon as IconName } from "@/lib/marketing/features";

const ICONS: Record<IconName, LucideIcon> = {
  building: Building2,
  shield: ShieldCheck,
  brain: Brain,
  book: BookOpen,
  video: Video,
  award: Award,
  receipt: Receipt,
};

export function FeatureIcon({ name, className = "h-5 w-5" }: { name: IconName; className?: string }) {
  const Icon = ICONS[name];
  return <Icon className={className} aria-hidden="true" />;
}
