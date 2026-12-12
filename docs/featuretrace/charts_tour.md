# FeatureTrace Tour: `charts`

> **Auto-generated** by `repolens featuretrace map` from `@featuretrace:charts` markers.
> Edit the markers in source files; re-run to refresh this tour.

---

## Quick Reference

| Aspect | Detail |
|--------|--------|
| Test files | `tests/api/charts-scale.test.ts` |
| Files in chain | 10 |

---

## Step-by-Step Walkthrough

### 🖥 Frontend Layer

**Step 1** — `components/charts/AttendanceStrip.tsx`

> Mini attendance bars (8 weeks): attended full height green, missed 30 % red, school-holiday weeks

**Related files:**
- `components/charts/scale.ts, lib/supervisor-analytics.ts (attendanceWeeks)`

---

**Step 2** — `components/charts/BarChart.tsx`

> Vertical bars with value labels, an optional reference line (e.g. ideal ≤ 6) and per-bar colour.

**Related files:**
- `components/charts/scale.ts, components/charts/ChartFrame.tsx`

---

**Step 3** — `components/charts/ChartFrame.tsx`

> Chart card: the question as the title, a note, the picture (aria-hidden), and the same data as a table for screen readers.

**Related files:**
- `components/charts/BarChart.tsx, DivergingBars.tsx, StackedBars.tsx, LineChart.tsx`

---

**Step 4** — `components/charts/DivergingBars.tsx`

> Diverging bars from a centre line (level vs age): red ≤ −1, orange < 0, green ≥ 0, signed labels.

**Related files:**
- `components/charts/scale.ts (diverging, gapTone, signed)`

---

**Step 5** — `components/charts/LineChart.tsx`

> SVG line chart: one path per series, dashed reference series (e.g. expected for year), y ticks, x labels.

**Related files:**
- `components/charts/scale.ts (linear, linePath, niceMax)`

---

**Step 6** — `components/charts/StackedBars.tsx`

> Horizontal stacked bars: 100 % (progress vs level by year) or absolute (revenue + hatched outstanding), legend above.

**Related files:**
- `components/charts/scale.ts (stackPercents, niceMax)`

---

### 🏛 Domain Layer

**Step 7** — `components/charts/scale.ts`

> Pure scale maths for the plain SVG/flex charts: axis tops, linear maps, diverging bars, stacks, seat ticks.

**Data flow:** page data → these helpers → BarChart / DivergingBars / StackedBars / LineChart / SeatBar

**Related files:**
- `components/charts/BarChart.tsx`
- `components/charts/DivergingBars.tsx`
- `components/charts/StackedBars.tsx`
- `components/charts/LineChart.tsx`
- `components/ui/SeatBar.tsx`

---

### 🧪 Test Layer

**Step 8** — `tests/api/charts-render.test.ts`

> R2-2: what the charts draw (ticks, edge labels, steps, dots, one-category figure, small groups).

**Data flow:** tests → LineChart · BarChart · StackedBars (renderToStaticMarkup) (global)

---

**Step 9** — `tests/api/charts-scale.test.ts`

> Scale maths behind the plain SVG/flex charts (no chart library).

**Related files:**
- `components/charts/scale.ts`

---

**Step 10** — `tests/api/reflow-320.test.ts`

> AUD-wcag-2 (WCAG 1.4.10 Reflow): shared tables, charts and the Segmented filter fit a 320 px screen.

**Data flow:** tests → DataTable · StackedBars · BarChart · DivergingBars · Segmented (renderToStaticMarkup) + Tailwind CSS → headless Chromium at 320 px (global)

**Related files:**
- `components/templates/DataTable.tsx, components/charts/*, components/ui/Segmented.tsx`

---
