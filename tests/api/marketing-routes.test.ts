// @featuretrace:marketing-site — Every public page renders one main and one h1 in the public shell; doc pages' contents link to real sections.
// Layer: test
// Related: app/{page,features,about,contact,support,docs,privacy,terms}, components/marketing/MarketingShell.tsx
import { createElement as h, type ReactElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";

// The public header reads the session (client hook); stub it so the pages render on the server.
vi.mock("@/components/Header", () => ({ default: () => h("header", { role: "banner" }, "header") }));
vi.mock("@/components/marketing/MarketingSession", () => ({ MarketingSession: ({ children }: { children: unknown }) => children })); // WEB-9: async server session; tested in marketing-session.test.ts
vi.mock("next-auth/react", () => ({ useSession: () => ({ status: "unauthenticated", data: null }) })); // WEB-9: pages rendered signed out

const count = (html: string, re: RegExp) => (html.match(re) ?? []).length;

type PageModule = { default: (props: never) => ReactElement | Promise<ReactElement> };
const PAGES: Record<string, () => Promise<PageModule>> = {
  "/": () => import("@/app/page"),
  "/features": () => import("@/app/features/page"),
  "/about": () => import("@/app/about/page"),
  "/contact": () => import("@/app/contact/page"),
  "/support": () => import("@/app/support/page"),
  "/docs": () => import("@/app/docs/page"),
  "/privacy": () => import("@/app/privacy/page"),
  "/terms": () => import("@/app/terms/page"),
};

async function render(route: string): Promise<string> {
  const mod = await PAGES[route]();
  const el = await (mod.default as () => ReactElement | Promise<ReactElement>)();
  return renderToStaticMarkup(el);
}

describe("public pages", () => {
  for (const route of Object.keys(PAGES)) {
    it(`${route}: header, one main, one h1, site footer, no emoji, no back link`, async () => {
      const html = await render(route);
      expect(html).toContain('role="banner"');
      expect(count(html, /<main\b/g)).toBe(1);
      expect(count(html, /<h1\b/g)).toBe(1);
      expect(html).toContain("<footer");
      expect(html).not.toMatch(/\p{Emoji_Presentation}/u);
      expect(html).not.toMatch(/Back to Home/i);
      expect(html).not.toContain("555");
    });
  }

  for (const route of ["/about", "/support", "/docs", "/privacy", "/terms"]) {
    it(`${route}: every contents link points at a section on the page`, async () => {
      const html = await render(route);
      const anchors = [...html.matchAll(/href="#([^"]+)"/g)].map((m) => m[1]);
      expect(anchors.length).toBeGreaterThan(1);
      for (const id of anchors) expect(html).toContain(`id="${id}"`);
    });
  }

  it("/features/[slug] renders each feature and 404s unknown slugs", async () => {
    const mod = await import("@/app/features/[slug]/page");
    expect(mod.dynamicParams).toBe(false);
    expect(mod.generateStaticParams()).toHaveLength(7);
    const html = renderToStaticMarkup(await mod.default({ params: Promise.resolve({ slug: "gamification" }) }));
    expect(html).toMatch(/<h1[^>]*>Gamification<\/h1>/);
    await expect(mod.default({ params: Promise.resolve({ slug: "pricing" }) })).rejects.toThrow();
  });
});
