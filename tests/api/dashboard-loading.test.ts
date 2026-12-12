// @featuretrace:wayfinding — AUD-performance-8 (P-M8): the dashboard's loading shell while a page renders on the server.
// Layer: test
// Data flow: app/dashboard/loading.tsx → static markup (global)
// Related: app/dashboard/loading.tsx
import { createElement as h } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import Loading from "@/app/dashboard/loading";

const html = renderToStaticMarkup(h(Loading));

describe("dashboard loading shell (AUD-performance-8)", () => {
  it("negative: no data, no heading and no links: it is a placeholder only", () => {
    expect(html).not.toMatch(/<h1|<a /);
  });
  it("positive: announced to screen readers as a busy status with a text label", () => {
    expect(html).toMatch(/role="status"/);
    expect(html).toMatch(/aria-busy="true"/);
    expect(html).toMatch(/<span class="sr-only">Loading…<\/span>/);
    expect(html).toContain('id="main-content"');
  });
  it("edge: the pulse runs only when motion is allowed; colours come from the design tokens", () => {
    expect(html).toContain("motion-safe:animate-pulse");
    expect(html).not.toMatch(/(^|\s)animate-pulse/);
    expect(html).toContain("bg-line-soft");
    expect(html).not.toMatch(/bg-gray-(1|2)00\b/);
  });
});
