// @featuretrace:marketing-site — WEB-7: the public site's own URL for absolute links (sitemap, robots, Open Graph).
// Layer: config
// Data flow: NEXTAUTH_URL (must match the public URL, CLAUDE.md) → siteUrl → app/{layout,robots,sitemap}.ts (global)
// Tests: tests/api/seo.test.ts
export function siteUrl(env: Record<string, string | undefined> = process.env): string {
  return (env.NEXTAUTH_URL || "https://lms.gagneet.com").replace(/\/+$/, "");
}
