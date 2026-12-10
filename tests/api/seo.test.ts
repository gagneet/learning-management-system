// @featuretrace:marketing-site — WEB-7: robots.txt, sitemap.xml and the root metadata (Open Graph) for the public site.
// Layer: test
// Related: app/robots.ts, app/sitemap.ts, app/layout.tsx, lib/marketing/site.ts
vi.mock("@/app/fonts", () => ({ lexend: { variable: "" }, inter: { variable: "" }, atkinson: { variable: "" }, jetbrains: { variable: "" } }));
import robots from "@/app/robots";
import sitemap from "@/app/sitemap";
import { metadata } from "@/app/layout";
import { FEATURE_SLUGS } from "@/lib/marketing/features";
import { siteUrl } from "@/lib/marketing/site";

describe("robots.txt", () => {
  it("allows the public site, keeps the app out, and points at the sitemap", () => {
    const r = robots();
    const rule = Array.isArray(r.rules) ? r.rules[0] : r.rules;
    expect(rule.allow).toBe("/");
    for (const path of ["/dashboard", "/admin", "/api", "/invite", "/login"]) expect(rule.disallow).toContain(path);
    expect(r.sitemap).toBe(`${siteUrl()}/sitemap.xml`);
  });
});

describe("sitemap.xml", () => {
  const urls = sitemap().map((e) => e.url);
  it("lists the public pages, every feature page and the role guides as absolute URLs", () => {
    for (const path of ["", "/contact", "/features", "/about", "/support", "/docs", "/privacy", "/terms"]) expect(urls).toContain(`${siteUrl()}${path}`);
    for (const slug of FEATURE_SLUGS) expect(urls).toContain(`${siteUrl()}/features/${slug}`);
    expect(urls).toContain(`${siteUrl()}/docs/parent`);
  });
  it("never lists app, admin, API, sign-in or invite URLs", () => {
    expect(urls.filter((u) => /\/(dashboard|admin|api|invite|login)\b/.test(u))).toEqual([]);
  });
});

describe("root metadata", () => {
  it("has a base URL, an honest description and Open Graph / Twitter cards", () => {
    expect(String(metadata.metadataBase)).toBe(`${siteUrl()}/`);
    expect(String(metadata.description)).not.toMatch(/comprehensive LMS/i);
    expect(metadata.openGraph).toMatchObject({ siteName: "AetherLearn", locale: "en_AU", type: "website" });
    expect(metadata.twitter).toMatchObject({ card: "summary_large_image" });
  });
  it("siteUrl drops a trailing slash and falls back to production", () => {
    expect(siteUrl({ NEXTAUTH_URL: "https://example.test/" })).toBe("https://example.test");
    expect(siteUrl({})).toBe("https://lms.gagneet.com");
  });
});
