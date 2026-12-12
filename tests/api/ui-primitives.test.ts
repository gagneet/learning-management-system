// @featuretrace:ui-primitives — Shared redesign primitives render the right semantics (labels with colour, real controls, data tables for charts).
// Layer: test
// Related: components/ui/PageHeader.tsx
//          components/ui/Segmented.tsx
//          components/ui/Banner.tsx
//          components/ui/LevelProgress.tsx
//          components/ui/SeatBar.tsx
//          components/ui/NeedChip.tsx
//          components/ui/Chip.tsx
//          components/charts/*
import { createElement as h } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { PageHeader } from "@/components/ui/PageHeader";
import { Segmented } from "@/components/ui/Segmented";
import { Banner } from "@/components/ui/Banner";
import { LevelProgress } from "@/components/ui/LevelProgress";
import { SeatBar } from "@/components/ui/SeatBar";
import { NeedChip } from "@/components/ui/NeedChip";
import { SubjectChip } from "@/components/ui/Chip";
import { StatTile } from "@/components/ui/Card";
import { BarChart } from "@/components/charts/BarChart";
import { DivergingBars } from "@/components/charts/DivergingBars";
import { StackedBars } from "@/components/charts/StackedBars";
import { LineChart } from "@/components/charts/LineChart";
import { AttendanceStrip } from "@/components/charts/AttendanceStrip";

const text = (html: string) => html.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();

describe("PageHeader", () => {
  it("one h1, a mono eyebrow, actions on the right", () => {
    const html = renderToStaticMarkup(h(PageHeader, { eyebrow: "WEDNESDAY 2 DECEMBER", title: "Good afternoon, Priya", actions: h("button", null, "Go") }));
    expect(html.match(/<h1\b/g)).toHaveLength(1);
    expect(html).toMatch(/font-mono[^>]*>WEDNESDAY 2 DECEMBER/);
    expect(html).toContain("<button>Go</button>");
  });
});

describe("Segmented", () => {
  it("link options mark the current one with aria-current (URL-driven)", () => {
    const html = renderToStaticMarkup(h(Segmented, { label: "Period", value: "term", options: [{ value: "week", label: "Week", href: "?p=week" }, { value: "term", label: "Term", href: "?p=term" }] }));
    expect(html).toContain('aria-label="Period"');
    expect(html).toMatch(/aria-current="true"[^>]*>Term</);
    expect(html.match(/<a\b/g)).toHaveLength(2);
  });
});

describe("Banner", () => {
  it("warning is a status with an icon and text, not colour alone", () => {
    const html = renderToStaticMarkup(h(Banner, { tone: "warning", title: "8 students" }, "Above the recommended 6."));
    expect(html).toContain('role="status"');
    expect(text(html)).toContain("8 students Above the recommended 6.");
  });
  it("danger is an alert", () => {
    expect(renderToStaticMarkup(h(Banner, { tone: "danger" }, "x"))).toContain('role="alert"');
  });
});

describe("LevelProgress", () => {
  it("segmented bar exposes progress as a meter", () => {
    const html = renderToStaticMarkup(h(LevelProgress, { done: 3, total: 8, label: "Level 7" }));
    expect(html).toContain('role="meter"');
    expect(html).toContain('aria-valuenow="3"');
    expect(html).toContain('aria-valuemax="8"');
    expect(html.match(/data-seg="done"/g)).toHaveLength(3);
    expect(html.match(/data-seg/g)).toHaveLength(8);
  });
  it("young variant draws stepping stones with the current one marked", () => {
    const html = renderToStaticMarkup(h(LevelProgress, { done: 2, total: 8, label: "Reading path", variant: "path" }));
    expect(html.match(/data-seg/g)).toHaveLength(8);
    expect(html).toContain('data-seg="current"');
  });
  it("review 3 (M-9): in dark theme lessons to come are darker than lessons done (bar and stones)", () => {
    const bar = renderToStaticMarkup(h(LevelProgress, { done: 3, total: 8, label: "Level 7" }));
    const todo = [...bar.matchAll(/<span data-seg="todo"[^>]*>/g)].map((m) => m[0]);
    expect(todo).toHaveLength(5);
    for (const t of todo) {
      expect(t).not.toContain("background");
      expect(t).toMatch(/dark:bg-gray-600/);
    }
    const path = renderToStaticMarkup(h(LevelProgress, { done: 2, total: 8, label: "Reading path", variant: "path" }));
    for (const t of path.match(/<li data-seg="(todo|current)"[^>]*>/g) ?? []) expect(t).toMatch(/dark:bg-gray-800/);
  });
  it("AUD-wcag-7 (wcag Low 2): the stepping-stone list keeps its semantics; the meter is a wrapper", () => {
    const html = renderToStaticMarkup(h(LevelProgress, { done: 2, total: 8, label: "Reading path", variant: "path" }));
    expect(html).not.toMatch(/<ol[^>]*role=/); // a role on the <ol> orphans its <li>s (axe listitem)
    expect(html).toMatch(/^<div role="meter" aria-label="Reading path"[^>]*><ol aria-hidden="true"/);
    expect(html).toContain('aria-valuetext="2 of 8 lessons"');
  });
  it("edge (Low 2): a level with no lessons still renders a meter and an empty list", () => {
    const html = renderToStaticMarkup(h(LevelProgress, { done: 0, total: 0, label: "Empty", variant: "path" }));
    expect(html).toContain('aria-valuemax="0"');
    expect(html).not.toContain("<li");
  });
  it("edge: on a coloured card the light segments are unchanged", () => {
    const bar = renderToStaticMarkup(h(LevelProgress, { done: 1, total: 2, label: "L", onDark: true }));
    expect(bar).toContain("background:rgba(255,255,255,.3)");
    expect(bar).toContain("background:#FFFFFF");
  });
});

describe("SeatBar", () => {
  it("one tick per student, ticks past 6 amber, and says so in words", () => {
    const html = renderToStaticMarkup(h(SeatBar, { count: 8 }));
    expect(html.match(/data-tick/g)).toHaveLength(8);
    expect(html.match(/data-tick="over"/g)).toHaveLength(2);
    expect(html).toContain("8 students, 2 above the recommended 6");
  });
});

describe("NeedChip", () => {
  it("always shows the label with the colour", () => {
    expect(text(renderToStaticMarkup(h(NeedChip, { state: "help" })))).toBe("Needs help");
    expect(text(renderToStaticMarkup(h(NeedChip, { state: "on_track" })))).toBe("On track");
  });
  it("chip text keeps 4.5:1 contrast for every state (11 px text)", () => {
    const lum = (hex: string) => {
      const c = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((x) => (x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4));
      return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
    };
    const ratio = (a: string, b: string) => (Math.max(lum(a), lum(b)) + 0.05) / (Math.min(lum(a), lum(b)) + 0.05);
    for (const variant of ["solid", "tint"] as const) {
      for (const state of ["help", "idle", "stuck", "on_track", "done"] as const) {
        const html = renderToStaticMarkup(h(NeedChip, { state, variant }));
        const [, bg, fg] = /background:(#[0-9A-Fa-f]{6});color:(#[0-9A-Fa-f]{6})/.exec(html.replace(/\s/g, "")) ?? [];
        expect(ratio(bg, fg), `${variant} ${state}`).toBeGreaterThanOrEqual(4.5);
      }
    }
  });
});

describe("SubjectChip", () => {
  it("knows the four subjects and falls back to neutral", () => {
    expect(renderToStaticMarkup(h(SubjectChip, { subject: "Maths" }))).toContain("#2E7D4F");
    expect(text(renderToStaticMarkup(h(SubjectChip, { subject: "Science" })))).toBe("Science");
  });
});

describe("StatTile (restyled)", () => {
  it("label, 34 px value, delta line; alert tone is tinted", () => {
    const html = renderToStaticMarkup(h(StatTile, { label: "Help requests", value: 3, delta: "Longest waiting 4 min", tone: "alert" }));
    expect(text(html)).toBe("Help requests 3 Longest waiting 4 min");
    expect(html).toContain("text-[34px]");
    expect(html).toContain("bg-[#FDECEA]");
  });
});

describe("charts carry their data as a table for screen readers", () => {
  it("BarChart: values, reference line label", () => {
    const html = renderToStaticMarkup(h(BarChart, { title: "Students per session", data: [{ label: "Mon", value: 5 }, { label: "Tue", value: 8 }], reference: { value: 6, label: "ideal ≤ 6" } }));
    expect(html).toContain("<table");
    expect(text(html)).toContain("Mon 5");
    expect(html).toContain("ideal ≤ 6");
  });
  it("DivergingBars: signed labels", () => {
    const html = renderToStaticMarkup(h(DivergingBars, { title: "Level vs age", rows: [{ label: "Ava", value: -1.2 }, { label: "Ben", value: 0.5 }], limit: 2, unit: "yrs" }));
    expect(text(html)).toContain("−1.2 yrs");
    expect(text(html)).toContain("+0.5 yrs");
  });
  it("StackedBars: 100% rows add up", () => {
    const html = renderToStaticMarkup(
      h(StackedBars, {
        title: "Progress vs level",
        series: [{ key: "a", label: "Behind", color: "#C2362B" }, { key: "b", label: "On level", color: "#2E7D4F" }],
        rows: [{ label: "Year 5", values: { a: 1, b: 3 } }],
        mode: "percent",
      }),
    );
    expect(text(html)).toContain("Year 5 25% 75%");
  });
  it("LineChart: an SVG path per series and the dashed reference", () => {
    const html = renderToStaticMarkup(
      h(LineChart, {
        title: "Level by term",
        xLabels: ["T1", "T2", "T3"],
        series: [
          { label: "Aarav", color: "#5B4FC4", values: [5, 6, 7] },
          { label: "Expected", color: "#9AA0A8", values: [6, 6.5, 7], dashed: true },
        ],
      }),
    );
    expect(html.match(/<path\b/g)?.length).toBeGreaterThanOrEqual(2);
    expect(html).toContain("stroke-dasharray");
  });
  it("AttendanceStrip: attended full height, missed short and red, in words too", () => {
    const html = renderToStaticMarkup(h(AttendanceStrip, { weeks: [true, true, false, true] }));
    expect(html.match(/data-week="missed"/g)).toHaveLength(1);
    expect(html).toContain("Attended 3 of 4 weeks");
  });
  it("AttendanceStrip: a school-holiday week is labelled, not counted as missed (R2-4)", () => {
    const html = renderToStaticMarkup(h(AttendanceStrip, { weeks: [true, "holiday", false] }));
    expect(html.match(/data-week="missed"/g)).toHaveLength(1);
    expect(html).toContain('data-week="holiday"');
    expect(html).toContain("Attended 1 of 2 weeks, 1 school holiday week");
  });
});
