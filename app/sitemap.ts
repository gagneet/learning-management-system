// @featuretrace:marketing-site — WEB-7: /sitemap.xml — every public page, feature page and role guide.
// Layer: router
// Data flow: FEATURE_SLUGS + GUIDES + fixed public routes → MetadataRoute.Sitemap (global)
// Related: lib/marketing/features.ts, lib/guides.ts
// Tests: tests/api/seo.test.ts
import type { MetadataRoute } from "next";
import { FEATURE_SLUGS } from "@/lib/marketing/features";
import { GUIDES } from "@/lib/guides";
import { siteUrl } from "@/lib/marketing/site";

const PAGES = ["", "/contact", "/features", "/for-centres", "/about", "/support", "/docs", "/privacy", "/terms"];

export default function sitemap(): MetadataRoute.Sitemap {
  const base = siteUrl();
  return [
    ...PAGES.map((p) => ({ url: `${base}${p}`, priority: p === "" ? 1 : p === "/contact" ? 0.9 : 0.6 })),
    ...FEATURE_SLUGS.map((s) => ({ url: `${base}/features/${s}`, priority: 0.7 })),
    ...GUIDES.map((g) => ({ url: `${base}/docs/${g.slug}`, priority: 0.4 })),
  ];
}
