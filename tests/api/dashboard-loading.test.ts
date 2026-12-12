// @featuretrace:area-guards — The dashboard areas' loading screen (AUD-performance-8): a placeholder that is accessible.
// Layer: test
// Data flow: components/dashboard/DashboardLoading.tsx → static markup (global)
// Related: components/dashboard/DashboardLoading.tsx, app/dashboard/*/loading.tsx
import { createElement as h } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import Loading from "@/components/dashboard/DashboardLoading";

const html = renderToStaticMarkup(h(Loading));

describe("dashboard loading screen", () => {
  it("negative: no data, no heading and no links: it is a placeholder only", () => {
    expect(html).not.toMatch(/<h1|<a /);
  });
  it("negative: the status is not marked busy, which would hold back its announcement (WCAG 4.1.3)", () => {
    expect(html).not.toContain("aria-busy");
  });
  it("positive: one status message with a text label; the skip link keeps its target; the shapes are hidden", () => {
    expect(html.match(/role="status"/g)).toHaveLength(1);
    expect(html).toMatch(/<span class="sr-only">Loading…<\/span>/);
    expect(html).toContain('id="main-content"');
    expect(html).toMatch(/aria-hidden="true"/);
  });
  it("edge: the pulse runs only when motion is allowed; colours come from the design tokens", () => {
    expect(html).toContain("motion-safe:animate-pulse");
    expect(html).not.toMatch(/(^|\s)animate-pulse/);
    expect(html).toContain("bg-line-soft");
    expect(html).not.toMatch(/bg-gray-(1|2)00\b/);
  });
});
