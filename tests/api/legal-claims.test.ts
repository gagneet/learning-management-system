// @featuretrace:marketing-site — WEB-8 / decisions 9–10 (2026-12-10): the legal pages make no claims the product does not back
// (no FERPA, no GDPR page); /privacy states the Australian access and correction rights and a 7-year minimum for audit logs.
// Layer: test
// Related: app/privacy/page.tsx, app/terms/page.tsx, components/Footer.tsx, app/sitemap.ts
import { existsSync } from "node:fs";
import { join } from "node:path";
import { createElement as h, type ReactElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import sitemap from "@/app/sitemap";
import { Footer } from "@/components/Footer";

vi.mock("@/components/Header", () => ({ default: () => h("header", null, "header") }));
vi.mock("@/components/marketing/MarketingSession", () => ({ MarketingSession: ({ children }: { children: unknown }) => children })); // WEB-9: async server session; tested in marketing-session.test.ts

const PAGES = { privacy: () => import("@/app/privacy/page"), terms: () => import("@/app/terms/page") };
const render = async (load: () => Promise<{ default: unknown }>) => renderToStaticMarkup(((await load()).default as () => ReactElement)());

describe.each(Object.entries(PAGES))("/%s", (_name, load) => {
  it("negative: does not cite FERPA, GDPR or link to /gdpr", async () => {
    const html = await render(load);
    expect(html).not.toMatch(/FERPA/);
    expect(html).not.toMatch(/GDPR/);
    expect(html).not.toContain('href="/gdpr"');
    expect((html.match(/<h1\b/g) ?? []).length).toBe(1);
  });
});

describe("/privacy", () => {
  it("positive: 'Your rights' covers access (APP 12) and correction (APP 13) and how to ask", async () => {
    const html = await render(PAGES.privacy);
    const rights = html.slice(html.indexOf('id="rights"'), html.indexOf('id="children"'));
    expect(rights).toMatch(/Your rights/i);
    expect(rights).toMatch(/Privacy Act 1988/);
    expect(rights).toMatch(/APP 12/);
    expect(rights).toMatch(/APP 13/);
    expect(rights).toContain('href="/contact"');
  });

  it("positive: audit logs are kept for at least 7 years", async () => {
    expect(await render(PAGES.privacy)).toMatch(/at least 7 years/);
  });
});

describe("/gdpr is gone", () => {
  it("edge: no page, not in the sitemap; the footer's privacy-rights link goes to /privacy#rights", () => {
    expect(existsSync(join(process.cwd(), "app/gdpr"))).toBe(false);
    expect(sitemap().some((e) => e.url.endsWith("/gdpr"))).toBe(false);
    const footer = renderToStaticMarkup(h(Footer));
    expect(footer).not.toContain('href="/gdpr"');
    expect(footer).toContain('href="/privacy#rights"');
  });
});
