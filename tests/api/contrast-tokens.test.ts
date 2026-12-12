// @featuretrace:design-tokens — AUD-wcag-4: text colour pairs meet 4.5:1 (WCAG 1.4.3) in LIGHT, GRAY and DARK.
// Layer: test
// Data flow: tests → lib/design/tokens.ts (contrastRatio, readableOn, SERIES) · components/charts (StackedBars, gapTone) · static scan of young shell (global)
// Related: lib/design/tokens.ts
//          components/charts/StackedBars.tsx
//          components/charts/scale.ts
import { readFileSync } from "node:fs";
import { createElement as h } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import colors from "tailwindcss/colors";
import { GAP_BUCKETS, gapTone } from "@/components/charts/scale";
import { StackedBars } from "@/components/charts/StackedBars";
import { NEED_STATES, ROLE_TINTS, SERIES, contrastRatio, readableOn, tokens } from "@/lib/design/tokens";

const AA = 4.5;
const WHITE = "#FFFFFF";
/** Gray theme: `.theme-gray .bg-white` (cards, the young Back pill) is #ECEEF1 (app/globals.css). */
const GRAY_CARD = "#ECEEF1";
const read = (f: string) => readFileSync(f, "utf8");

/** Inline label colours and backgrounds (every stripe of a hatch) of each labelled StackedBars segment. */
function labelPairs(html: string): { color: string; bgs: string[]; text: string }[] {
  return [...html.matchAll(/<span class="[^"]*font-mono text-\[10px\][^"]*" style="([^"]*)">([^<]*)<\/span>/g)]
    .filter((m) => m[2] !== "")
    .map((m) => ({
      color: /(?:^|;)color:(#[0-9A-Fa-f]{6})/.exec(m[1])?.[1] ?? "none",
      bgs: [.../background:([^;]*)/.exec(m[1])?.[1].matchAll(/#[0-9A-Fa-f]{6}/g) ?? []].map((x) => x[0]),
      text: m[2],
    }));
}

describe("contrastRatio", () => {
  it("matches the WCAG reference values", () => {
    expect(contrastRatio("#000000", WHITE)).toBeCloseTo(21, 5);
    expect(contrastRatio(WHITE, WHITE)).toBeCloseTo(1, 5);
    expect(contrastRatio("#C2362B", WHITE)).toBeCloseTo(5.45, 2);
    expect(contrastRatio(WHITE, "#C2362B")).toBe(contrastRatio("#C2362B", WHITE));
  });
});

describe("negative", () => {
  it("white is never chosen on a light series colour (M4: 2.0–2.2:1)", () => {
    expect(readableOn(SERIES.within)).toBe(tokens.ink);
    expect(readableOn(SERIES.behind1)).toBe(tokens.ink);
  });

  it("StackedBars never puts text under 4.5:1 on any series (GAP_BUCKETS, every row shape)", () => {
    const html = renderToStaticMarkup(
      h(StackedBars, {
        title: "Progress vs level",
        series: GAP_BUCKETS,
        rows: [
          { label: "Year 3", values: { behind2: 3, behind1: 3, within: 3, ahead: 3 } },
          { label: "Year 4", values: { behind2: 1, behind1: 5, within: 10, ahead: 4 } },
        ],
      }),
    );
    const pairs = labelPairs(html);
    expect(pairs.length).toBeGreaterThan(0);
    for (const p of pairs) {
      expect(p.bgs.length).toBeGreaterThan(0);
      for (const bg of p.bgs) expect(contrastRatio(p.color, bg), `${p.text} on ${bg}`).toBeGreaterThanOrEqual(AA);
    }
  });

  it("young band Help is not the 3.91:1 red; the young Back pill and the incorrect answer letter are fixed", () => {
    expect(read("components/shell/YoungRail.tsx")).not.toMatch(/bg-\[#E5484D\]/);
    expect(read("components/shell/Breadcrumbs.tsx")).toMatch(/dark:text-teal-200/);
    expect(read("components/exercises/player/parts.tsx")).not.toMatch(/bg-\[#C0601A\] text-white/);
    expect(read("app/dashboard/assessor/AssessorQueue.tsx")).toMatch(/on \? "text-ink-2/);
  });
});

describe("positive", () => {
  it("every chart series reads at ≥ 4.5:1 under the label colour chosen for it", () => {
    for (const c of Object.values(SERIES)) expect(contrastRatio(readableOn(c), c), c).toBeGreaterThanOrEqual(AA);
  });

  it("gapTone colours read as text on the chart card in Light and Gray (DivergingBars values; Dark uses gray-100)", () => {
    for (const g of [-1.5, -0.4, 0, 1]) {
      for (const bg of [WHITE, tokens.paper, GRAY_CARD]) expect(contrastRatio(gapTone(g), bg), `${g} on ${bg}`).toBeGreaterThanOrEqual(AA);
    }
  });

  it("changed pairs pass in every theme", () => {
    // Help (all themes: the button keeps its own background).
    expect(contrastRatio(WHITE, NEED_STATES.help.solid)).toBeGreaterThanOrEqual(AA);
    // Young Back pill: student ink on white (Light) and the Gray card; Dark teal-200 on gray-800.
    expect(contrastRatio(ROLE_TINTS.STUDENT.ink, WHITE)).toBeGreaterThanOrEqual(AA);
    expect(contrastRatio(ROLE_TINTS.STUDENT.ink, GRAY_CARD)).toBeGreaterThanOrEqual(AA);
    expect(contrastRatio(colors.teal[200], colors.gray[800])).toBeGreaterThanOrEqual(AA);
    // Incorrect answer letter: white on the orange text token.
    expect(contrastRatio(WHITE, tokens.orangeText)).toBeGreaterThanOrEqual(AA);
    // Assessor selected row (Light): ink-2 on the assessor pill.
    expect(contrastRatio(tokens.ink2, "#F8EAF2")).toBeGreaterThanOrEqual(AA);
  });
});

describe("edge", () => {
  it("a 100 % single-segment row gets a readable label for both light and dark series", () => {
    for (const key of ["within", "ahead"] as const) {
      const html = renderToStaticMarkup(
        h(StackedBars, { title: "t", series: GAP_BUCKETS, rows: [{ label: "All", values: { [key]: 5 } }] }),
      );
      const [p] = labelPairs(html);
      expect(p.text).toBe("100%");
      expect(contrastRatio(p.color, p.bgs[0])).toBeGreaterThanOrEqual(AA);
    }
  });

  it("a hatched series picks the colour that reads on both stripes", () => {
    const c = readableOn(SERIES.outstanding, SERIES.outstandingHatch);
    expect(Math.min(contrastRatio(c, SERIES.outstanding), contrastRatio(c, SERIES.outstandingHatch))).toBeGreaterThanOrEqual(AA);
    const html = renderToStaticMarkup(
      h(StackedBars, {
        title: "Fees",
        series: [{ key: "out", label: "Outstanding", color: SERIES.outstanding, hatch: SERIES.outstandingHatch }],
        rows: [{ label: "All", values: { out: 1 } }],
      }),
    );
    const [p] = labelPairs(html);
    expect(p.bgs).toEqual([SERIES.outstanding, SERIES.outstandingHatch]);
    for (const bg of p.bgs) expect(contrastRatio(p.color, bg)).toBeGreaterThanOrEqual(AA);
  });
});
