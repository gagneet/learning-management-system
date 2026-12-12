# AUD-wcag-2: Reflow at 320 px (wcag M3)

Status: In review: PR #261

## Goal
Staff pages don't scroll sideways at 320 px (WCAG 1.4.10). Wide tables scroll inside their own region instead.

## Findings (checked against the code on 2026-12-12)
- **`sr-only` escape, confirmed.** An `sr-only` span in a table cell is `position: absolute`; with no positioned
  ancestor inside the `overflow-x-auto` wrapper, it sits outside the scroller and widens the page (a 860 px table
  made the page 742 px wide in the test). Covers tutor sessions, marking and transactions (all `DataTable` or the same
  wrapper).
- **`ChartFrame` figure, not confirmed.** Its `sr-only` table doesn't sit in a scroller, so it can't escape; left as is.
- **Supervisor cards, confirmed.** The chart and tutor/backlog grids had no `grid-cols-1`, so the implicit `auto`
  track grew to a table's min-width. Tutor Home's two lower grids and the rubric list have the same shape.
- **`Segmented`, confirmed.** `inline-flex` with no wrap (463 px with five options).
- **Revenue chart, confirmed** (410 px with 12 months): `gap-3` and no `min-w-0`. The report says the fees page (760)
  overflowed from this chart; the fees page actually draws `BarChart` (ageing buckets), whose full dollar labels
  (`$12,345.67`) set each column's width (355 px).
- **Marking `<li>`, confirmed**: grid item without `min-w-0`.
- **`DivergingBars` axis, not confirmed** as the cause: with the real Tailwind build the axis fits 320 px, also inside
  a grid `auto` track. The Tutor Home grids get `grid-cols-1` instead; axis left as is.
- **Invoice detail, confirmed**: line-item table outside a scroll region.

## Scope
- `relative` on `DataTable`'s wrapper and every other `overflow-x-auto` table wrapper (10 files).
- `grid-cols-1` on `SupervisorAnalyticsView` (2 grids), `MyDayView` (2), assessor rubrics list.
- `Segmented`: `max-w-full flex-wrap`.
- `StackedBars` vertical: `gap-1 sm:gap-3`, `min-w-0` columns, 10 px labels under `sm`.
- `BarChart`: `min-w-0` columns, 10 px value labels under `sm`; the fees page passes `compactAud` ("$12.3k").
- Marking "not started" `<li>`: `min-w-0`. Invoice line items in a `relative overflow-x-auto` region.

## Tests
- Vitest `tests/api/reflow-320.test.ts`: renders the components, builds Tailwind for that markup and measures in
  headless Chromium at 320 px (skips if Chromium isn't installed).
  - Neg: a 860 px `DataTable` with `sr-only` cell text keeps the page ≤ 320.
  - Pos: that table's region scrolls (`scrollWidth > clientWidth`); a chart's `sr-only` table and the level-vs-age axis
    stay inside the page.
  - Edge: 12-month revenue chart; five-bucket fees chart; `Segmented` with five options.
- Playwright `tests/a11y-reflow.spec.ts` (needs a seeded server): every M3 page ≤ 320 px; the sessions table scrolls in
  its region; an invoice detail fits.
