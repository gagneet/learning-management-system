# PAY-6 Metrics library: staff cost, revenue, margin, utilisation, fill

**Status (2026-12-07):** Todo: not started (no models, routes or pages yet; checked 2026-12-07).

FeatureTrace: `staff-cost-metrics`. Formulas in design §5 are the spec.

## Goal
One server-side module computes every dashboard metric for a centre and period, split by mode and tutor, with money as Decimal.

## Scope
- `lib/finance/metrics.ts`:
  - Pure: `computeMetrics(inputs) → Metrics` covering every formula in §5.3, with `null` on zero denominators.
  - `allocateRevenue(invoicesByStudent, billableAttendances)` (§5.2).
  - `breakEvenGroupSize`.
- `lib/finance/metrics-query.ts`: `loadMetricInputs(centreId, range)`. Few aggregate queries: sessions + enrolment counts + attendance groupBy, pay-line sums, invoice subtotals, refunds. Capacity via `effectiveCapacity`; availability via `expandAvailability`.
- `GET /api/finance/staff-metrics?from&to&groupBy=tutor|mode|week`. Money fields only with `FINANCE_STAFF_DASHBOARD_VIEW`; `OPS_DASHBOARD_VIEW` (supervisor) gets the same payload with money fields removed server-side.

## Out of scope
UI (PAY-7). Forecasting.

## Acceptance criteria
- Every metric has a unit test with a hand-computed fixture.
- Utilisation above 100% is reported as-is with a flag, never capped.
- Revenue is ex-GST (`Invoice.subtotal`); CANCELLED/DRAFT invoices excluded; refunds subtracted.

## Tests (Jest `tests/api/staff-metrics.test.ts`)
**Negative**: supervisor response has no money keys; TEACHER → 403; from > to → 400; cross-centre → 404.
**Positive**: fixture of 3 sessions (cap 5, enrolled 4/5/2, present 4/4/1, 60 min, cost $50 loaded each, revenue $40/student-session) → booked fill 11/15, attendance fill 9/15, StudentH 9, cost per student-hour 150/9, margin per session 110/110/−10, break-even 2.
**Edge**: zero sessions → all ratios null; tutor with sessions but no availability → utilisation null + flag; a student with revenue but no billable attendance → revenue counted in totals, unallocated amount reported; DRAFT lines flagged provisional; mode split sums to total.

## Files likely touched
`lib/finance/metrics.ts`, `lib/finance/metrics-query.ts`, `app/api/finance/staff-metrics/route.ts`, `lib/rbac.ts`, tests.

## Dependencies
PAY-3, SCH-1.
