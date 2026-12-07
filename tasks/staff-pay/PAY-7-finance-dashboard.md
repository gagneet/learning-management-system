# PAY-7 Staff cost and margin dashboard

**Status (2026-12-07):** Todo: not started (no models, routes or pages yet; checked 2026-12-07).

FeatureTrace: `staff-cost-metrics`. Design §5.3 (metric → chart) and §6.

## Goal
`/dashboard/supervisor/staff-costs`: how staff cost becomes cost per student, against revenue per student, with margin per session/class, tutor utilisation and group fill.

## Scope
- Server page loads `/api/finance/staff-metrics` data directly (same pattern as `app/dashboard/supervisor/page.tsx`); Decimal → number at the boundary.
- KPI tiles: loaded staff cost, revenue, cost % of revenue, cost per student-hour, cost per active student, revenue per active student, booked fill, attendance rate (each with delta vs previous period).
- Charts, with no new dependency (Tailwind bars as in `AssessmentKPIClient.tsx`, one inline SVG column chart):
  - Revenue vs staff cost per week (paired columns, 12 weeks).
  - Tutor utilisation (horizontal bars; >100% badge).
  - Fill-rate histogram (sessions per 25% band).
  - Cost mix (one stacked bar by activity).
  - Session/class margin table, worst first, with break-even column and margin bar.
- Toggles: period (week/month/custom), mode (All/Online/In centre), group by session/class.
- Supervisor (no money permission) sees the same page minus money tiles/charts.
- Every chart has a "Show table" toggle; text badges, not colour alone.
- Action card for FINANCE_ADMIN/CENTER_ADMIN (and supervisor, ops view).

## Decisions applied (design §7)
- Primary revenue is accrual (invoiced ex-GST, minus refunds); there is always a secondary "Cash received" tile (decision 7). Absences with under 24 h notice count as billable for allocation (decision 8).
- Supervisors get the ops view with no money unless `supervisorCanSeeMoney` is set (decision 2).

## Out of scope
CSV export of metrics, targets/benchmarks (unverified; owner may set later).

## Acceptance criteria
- Numbers on screen match the PAY-6 fixture when seeded locally.
- Axe: no serious violations. Works at 375 px width.

## Tests
**Playwright `tests/staff-costs-dashboard.spec.ts`** (local DB only)
- Negative: teacher/parent/student redirected; supervisor sees no `$` values.
- Positive: finance sees all tiles and charts; mode toggle changes the figures; "Show table" reveals data rows.
- Edge: empty period shows "—" tiles and "No completed sessions" rather than NaN; utilisation >100% shows its badge.
**Jest**: pure chart helpers (scale, band bucketing) if extracted, in `tests/api/staff-costs-chart.test.ts`.

## Files likely touched
`app/dashboard/supervisor/staff-costs/{page,StaffCostsClient}.tsx`, `components/dashboard/config/dashboardActions.ts`, tests.

## Dependencies
PAY-6.
