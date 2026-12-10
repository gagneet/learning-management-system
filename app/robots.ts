// @featuretrace:marketing-site — WEB-7: /robots.txt — the public site is open to search engines; the app, API and invites are not.
// Layer: router
// Data flow: siteUrl → MetadataRoute.Robots (global)
// Tests: tests/api/seo.test.ts
import type { MetadataRoute } from "next";
import { siteUrl } from "@/lib/marketing/site";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: "*", allow: "/", disallow: ["/dashboard", "/admin", "/api", "/invite", "/login"] },
    sitemap: `${siteUrl()}/sitemap.xml`,
  };
}
