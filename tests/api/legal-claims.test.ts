// @featuretrace:marketing-site — WEB-8: the legal pages make no claims the product does not back (no FERPA, no promised retention period).
// Layer: test
// Related: app/privacy/page.tsx, app/terms/page.tsx
import { createElement as h, type ReactElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";

vi.mock("@/components/Header", () => ({ default: () => h("header", null, "header") }));

const PAGES = { privacy: () => import("@/app/privacy/page"), terms: () => import("@/app/terms/page") };

describe.each(Object.entries(PAGES))("/%s", (_name, load) => {
  it("does not cite FERPA or promise a 7-year retention", async () => {
    const html = renderToStaticMarkup(((await load()).default as () => ReactElement)());
    expect(html).not.toMatch(/FERPA/);
    expect(html).not.toMatch(/7 years/);
    expect((html.match(/<h1\b/g) ?? []).length).toBe(1);
  });
});
