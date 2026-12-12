// @featuretrace:charts — AUD-wcag-2 (WCAG 1.4.10 Reflow): shared tables, charts and the Segmented filter fit a 320 px screen.
// Layer: test
// Data flow: tests → DataTable · StackedBars · BarChart · DivergingBars · Segmented (renderToStaticMarkup) + Tailwind CSS → headless Chromium at 320 px (global)
// Related: components/templates/DataTable.tsx, components/charts/*, components/ui/Segmented.tsx
import { existsSync } from "node:fs";
import { createElement as h, type ReactElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import postcss from "postcss";
import tailwindcss from "tailwindcss";
import { chromium, type Browser } from "@playwright/test";
import tailwindConfig from "@/tailwind.config";
import { DataTable, TD, TH } from "@/components/templates";
import { StackedBars } from "@/components/charts/StackedBars";
import { BarChart } from "@/components/charts/BarChart";
import { DivergingBars } from "@/components/charts/DivergingBars";
import { Segmented } from "@/components/ui/Segmented";
import { compactAud } from "@/lib/supervisor-analytics";

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const hasChromium = existsSync(chromium.executablePath());

let browser: Browser;
beforeAll(async () => {
  if (hasChromium) browser = await chromium.launch();
}, 30_000);
afterAll(async () => browser?.close());

/** Page-like padding (16 px each side), the real Tailwind build for this markup, measured at 320 px. */
async function measure(el: ReactElement, width = 320) {
  const body = renderToStaticMarkup(h("main", { className: "flex flex-col gap-5 p-4" }, el));
  const { css } = await postcss([tailwindcss({ ...tailwindConfig, content: [{ raw: body, extension: "html" }] })]).process(
    "@tailwind base; @tailwind components; @tailwind utilities;",
    { from: undefined },
  );
  const page = await browser.newPage({ viewport: { width, height: 800 } });
  await page.setContent(`<!doctype html><html><head><style>${css}</style></head><body>${body}</body></html>`);
  const out = await page.evaluate(() => {
    const region = document.querySelector<HTMLElement>('[role="region"]');
    return {
      page: document.scrollingElement?.scrollWidth ?? 0,
      region: region ? { scroll: region.scrollWidth, client: region.clientWidth } : null,
    };
  });
  await page.close();
  return out;
}

const wideTable = () =>
  h(DataTable, { caption: "Sessions", minWidth: 860 },
    h("thead", null, h("tr", null, ...["Session", "Tutor", "When", "Status"].map((c) => h("th", { key: c, scope: "col", className: TH }, c)))),
    h("tbody", null, h("tr", null,
      h("td", { className: TD }, "Maths group"),
      h("td", { className: TD }, "Priya Nair"),
      h("td", { className: TD }, "Mon 3:30 pm"),
      h("td", { className: TD }, h("a", { href: "#" }, "Open", h("span", { className: "sr-only" }, ": Maths group, Monday")))),
    ));

describe.skipIf(!hasChromium)("Reflow at 320 px (AUD-wcag-2, WCAG 1.4.10)", () => {
  it("negative: sr-only text in a wide table's cells does not widen the page", async () => {
    expect((await measure(wideTable())).page).toBeLessThanOrEqual(320);
  }, 30_000);

  it("positive: the wide table still scrolls inside its own region", async () => {
    const { region } = await measure(wideTable());
    expect(region).not.toBeNull();
    expect(region!.scroll).toBeGreaterThan(region!.client);
  }, 30_000);

  it("positive: a chart's sr-only data table stays inside the page", async () => {
    const rows = ["Year 3", "Year 4", "Year 5"].map((label) => ({ label, value: -0.5 }));
    expect((await measure(h(DivergingBars, { title: "Level vs age", rows }))).page).toBeLessThanOrEqual(320);
  }, 30_000);

  it("negative: a five-series chart's sr-only data table does not widen the page (supervisor overview)", async () => {
    const series = ["Behind 2+ yrs", "Behind 1–2 yrs", "Within 1 yr", "Ahead", "Not placed yet"].map((label, i) => ({ key: `s${i}`, label, color: "#888" }));
    const rows = ["Foundation–Year 2", "Years 3–6", "Years 7–10"].map((label) => ({ label, values: { s0: 1, s1: 2, s2: 3, s3: 4, s4: 5 } }));
    expect((await measure(h(StackedBars, { title: "Level vs school year", series, rows }))).page).toBeLessThanOrEqual(320);
  }, 30_000);

  it("positive: the level-vs-age axis does not force a grid track wider than the screen (Tutor Home)", async () => {
    const rows = ["Jane Student", "Sophia Patel"].map((label) => ({ label, value: 1.5 }));
    expect((await measure(h("div", { className: "grid gap-5" }, h(DivergingBars, { title: "My students: level vs age", rows })))).page).toBeLessThanOrEqual(320);
  }, 30_000);

  it("edge: the 12-month revenue chart fits", async () => {
    const chart = h(StackedBars, {
      title: "Revenue & outstanding fees", orientation: "vertical", mode: "absolute", height: 196, format: compactAud,
      series: [{ key: "collected", label: "Collected", color: "#C0601A" }, { key: "outstanding", label: "Outstanding", color: "#888" }],
      rows: MONTHS.map((label) => ({ label, values: { collected: 12_400, outstanding: 3_150 } })),
    });
    expect((await measure(chart)).page).toBeLessThanOrEqual(320);
  }, 30_000);

  it("edge: the fees ageing chart with five dollar values fits", async () => {
    const data = ["Current", "1–30 days", "31–60 days", "61–90 days", "90+ days"].map((label) => ({ label: `${label} (3)`, value: 12_345.67 }));
    expect((await measure(h(BarChart, { title: "How late are unpaid balances?", data, format: compactAud, height: 180 }))).page).toBeLessThanOrEqual(320);
  }, 30_000);

  it("edge: a Segmented filter with five options wraps instead of widening the page", async () => {
    const options = ["All students", "Behind 2+ years", "Behind 1 year", "At level", "Ahead"].map((label, i) => ({ value: `v${i}`, label, href: `?v=${i}` }));
    expect((await measure(h(Segmented, { label: "Risk", value: "v0", options }))).page).toBeLessThanOrEqual(320);
  }, 30_000);
});
