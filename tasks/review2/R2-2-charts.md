# R2-2: Charts: logic and rendering (done in 2.1.1, P2)

Every chart was read against its own data table (each chart has one, for screen readers) and looked at in a 1140 px window.
The numbers in the charts match their tables everywhere. What is wrong is below.

| # | Where | Seen | Cause / fix |
|---|---|---|---|
| 1 | Supervisor → Assessment KPIs, "Lessons marked per week" and "Level tests per week"; assessor turnaround | Y-axis ticks for counts read 4.8, 9.5, 14.3, 19 and 0.3, 0.5, 0.8, 1 | `LineChart` spaces ticks evenly between the data's min and max (`lo + (hi − lo)·i/n`). `niceMax()` in `components/charts/scale.ts` already gives clean tops and `BarChart` uses it: use it here, with whole-number ticks when every value is an integer |
| 2 | Same charts; parent "English level compared with age-expected" | The last x label is cut off ("This w"); on the parent chart the first and last ("Term 1", "Term 4") are both clipped | Labels are centred on points that sit at the plot's edges: anchor the first label at its start and the last at its end, or pad the plot |
| 3 | Supervisor overview, term view | "Lessons mastered 132 · +13100% vs Term 3" | `percentDelta()` divides by a baseline of 1. Below a minimum baseline (say 10) show the count ("up from 1"), and cap the percentage |
| 4 | Supervisor overview, year view | "Active students 16 · +16 vs 2025" | There is no 2025 data. No comparison when the earlier period has no activity at all |
| 5 | Supervisor overview, "Tutor utilisation" | The value sits under the "ideal 6" marker ("5.8" struck through, "4.6" half hidden); the table scrolls sideways inside its card and hides Hours and To mark | Put the value after the bar; let the card take the full row below ~1280 px |
| 6 | Supervisor overview, "At-risk students" | "Why flagged" is so narrow each reason wraps to three lines; one student fills a third of the screen | Give that column the spare width; or one line per student with "+3 more" |
| 7 | Supervisor overview, "Revenue & outstanding fees" | With Term chosen the tiles are for Term 4 (Oct–Dec, $8.3k) but the chart shows Jul–Dec | Say "last 6 months" on the chart, or draw the chosen period |
| 8 | Parent overview, age-expected line | A sloping dashed line from Year 4 (Term 1) to Year 5 (Term 2) | The expected year changes on a date, so draw steps, not a slope (and see R2-4 for when it should change) |
| 9 | Admin → System Analytics, "Courses by status" | A chart with one bar ("Published 4") | A figure, not a chart, when there is one category |
| 10 | Supervisor "Level tests per week" | "Tests taken" and "Passed" lie exactly on top of each other; only one line is visible | Draw Passed as points or a filled share of the taken bar |
| 11 | Progress bars by year group | A group of one student is a full-width bar next to a group of seven | Keep (the n is beside it), but grey out groups under 3 or add "1 student" in words |

**Checked against master (2.1.0 + R2-1, R2-3, CUR) before starting**: every cause holds as written. Where it was built:
- #1 `axisTicks(max, n, whole)` in `components/charts/scale.ts` (beside `niceMax`, the owner); `LineChart` uses it for any 0-based
  axis without a fixed top (callers pass `min={0}`), whole ticks when every value is an integer. The parent chart keeps its year axis.
- #2 the first and last x labels anchor inwards (`start` / `end`).
- #3 `percentDelta`: below `MIN_PERCENT_BASE` (10) it says "Up from 1 (vs Term 3)"; above ±999 % it says "+999%+".
- #4 `countDelta`: null when the earlier period had none.
- #5 value after the bar; the tutor + backlog row splits only from `xl` (1280 px).
- #6 two reasons, then "+N more" (full list for screen readers and in the tooltip).
- #7 the revenue chart notes "last 6 weeks / 6 months / 12 months" (its buckets come from `revenueBuckets`, not the KPI period).
- #8 `LineSeries.step`; #10 `LineSeries.dots` (Passed as filled dots on top of Tests taken).
- #9 `BarChart` with one category renders a figure (every caller, not only Admin analytics).
- #11 year groups under 3 students are greyed out (`StackRow.dim`).
- Visual check at four widths waits for the E2E database (not built yet).

**Scope**: `components/charts/LineChart.tsx`, `components/charts/scale.ts`, `lib/supervisor-analytics.ts` (`percentDelta`, `countDelta`),
`app/dashboard/supervisor/*` overview parts, `app/dashboard/parent/ParentDashboardView.tsx`, `app/admin/analytics`.

**Acceptance**
- Count charts have whole-number ticks; no x label is clipped at 375, 768, 1140 and 1440 px
- No delta above ±999%, and none against an empty earlier period
- Nothing overlaps or scrolls sideways inside a card at 1140 px
- Each chart says which period it covers

**Tests**
- Negative: `percentDelta(132, 1)` is not a percentage; `countDelta(16, 0)` with no earlier activity is null
- Positive: ticks for max 19 are 0, 5, 10, 15, 20; for max 1 are 0 and 1
- Edge: all-zero series; a single point; a series with gaps (null); values above 1,000 ("1.2k")
- Visual: Playwright screenshots of the four chart pages at the four widths (when the E2E database exists)
