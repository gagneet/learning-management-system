// @featuretrace:charts — R2-2: what the charts draw (ticks, edge labels, steps, dots, one-category figure, small groups).
// Layer: test
// Data flow: tests → LineChart · BarChart · StackedBars (renderToStaticMarkup) (global)
import { createElement, type ComponentProps } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { LineChart } from "@/components/charts/LineChart";
import { BarChart } from "@/components/charts/BarChart";
import { StackedBars } from "@/components/charts/StackedBars";

const line = (p: ComponentProps<typeof LineChart>) => renderToStaticMarkup(createElement(LineChart, p));
const bars = (p: ComponentProps<typeof BarChart>) => renderToStaticMarkup(createElement(BarChart, p));
const stack = (p: ComponentProps<typeof StackedBars>) => renderToStaticMarkup(createElement(StackedBars, p));
const svgTexts = (html: string) => [...html.matchAll(/<text[^>]*>([^<]*)<\/text>/g)].map((m) => m[1]);
const one = (values: (number | null)[], extra = {}) => [{ label: "n", color: "#000", values, ...extra }];

describe("LineChart (R2-2)", () => {
  it("positive: a count series from 0 gets whole ticks 0, 5, 10, 15, 20", () => {
    expect(svgTexts(line({ title: "Marked", xLabels: ["A", "B", "C"], series: one([3, 19, 7]), min: 0 })).slice(0, 5)).toEqual(["0", "5", "10", "15", "20"]);
  });
  it("negative: a series that peaks at 1 has no fractional ticks", () => {
    const html = line({ title: "Tests", xLabels: ["A", "B"], series: one([0, 1]), min: 0 });
    expect(svgTexts(html).slice(0, 2)).toEqual(["0", "1"]);
    expect(html).not.toContain(">0.3<");
  });
  it("positive: the first x label is anchored at its start and the last at its end, so neither is clipped", () => {
    const html = line({ title: "T", xLabels: ["Term 1", "Term 2", "Term 4"], series: one([1, 2, 3]), min: 0 });
    expect(html).toMatch(/text-anchor="start"[^>]*>Term 1</);
    expect(html).toMatch(/text-anchor="middle"[^>]*>Term 2</);
    expect(html).toMatch(/text-anchor="end"[^>]*>Term 4</);
  });
  it("positive: a stepped series is flat, then a vertical step (no slope)", () => {
    const html = line({ title: "T", xLabels: ["a", "b"], series: one([4, 5], { step: true }), min: 3, max: 6, ticks: 3 });
    const d = /<path d="([^"]+)"/.exec(html)?.[1] ?? "";
    expect(d.match(/[ML]/g)).toHaveLength(3);
  });
  it("positive: a dots series draws filled dots and no line, so it shows on top of an equal series", () => {
    const html = line({
      title: "T", xLabels: ["a", "b"], min: 0,
      series: [{ label: "Taken", color: "#111", values: [2, 3] }, { label: "Passed", color: "#2E7D4F", values: [2, 3], dots: true }],
    });
    expect(html.match(/<path d=/g)).toHaveLength(1);
    expect(html.match(/r="2.5" fill="#2E7D4F"/g)).toHaveLength(2);
  });
  it("edge: an all-zero series and a series with gaps still draw", () => {
    expect(() => line({ title: "T", xLabels: ["a"], min: 0, series: one([0]) })).not.toThrow();
    expect(line({ title: "T", xLabels: ["a", "b", "c"], min: 0, series: one([1, null, 2]) })).toContain("—");
  });
});

describe("BarChart (R2-2)", () => {
  it("negative: one category is a figure, not a one-bar chart", () => {
    const html = bars({ title: "Courses by status", data: [{ label: "Published", value: 4 }], valueLabel: "Courses" });
    expect(html).toContain("Published");
    expect(html).not.toContain("rounded-t-[5px]");
    expect(html).toMatch(/>4</);
  });
  it("positive: two categories are still bars", () => {
    expect(bars({ title: "C", data: [{ label: "A", value: 1 }, { label: "B", value: 2 }] }).match(/rounded-t-\[5px\]/g)).toHaveLength(2);
  });
});

describe("StackedBars (R2-2)", () => {
  it("edge: a small group is dimmed and says so; a full group is not", () => {
    const html = stack({
      title: "P", series: [{ key: "a", label: "A", color: "#000" }],
      rows: [{ label: "Year 3", values: { a: 1 }, aside: "1", dim: true }, { label: "Year 4", values: { a: 7 }, aside: "7" }],
    });
    expect(html.match(/opacity-40/g)).toHaveLength(1);
    expect(html).toContain("small group");
  });
});
