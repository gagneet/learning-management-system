# PAY-5 Pay review, approval, export, and "My pay"

**Status (2026-12-07):** Todo: not started (no models, routes or pages yet; checked 2026-12-07).

FeatureTrace: `staff-pay`.

## Goal
Finance reviews a pay period, fixes issues, approves lines, and exports a CSV for the payroll system. Every staff member sees only their own lines.

## Scope
- `GET /api/finance/pay-lines?from&to&staffId&status`. `PAY_LINE_VIEW_ALL` sees the centre; `PAY_LINE_VIEW_OWN` is forced to `staffId = session.user.id` in the query (another staffId → 404).
- `POST /api/finance/pay-lines/approve {ids}` → APPROVED (approver ≠ line staff). `POST /api/finance/pay-lines/void {id, reason}` → VOID + optional replacement.
- `GET /api/finance/pay-lines/export?from&to` → CSV of APPROVED lines grouped per staff (staff, engagement, activity, mode, units, gross, super); marks them EXPORTED with a batch id. Column format pending owner Q9 (start with a generic CSV).
- Screens: `/dashboard/supervisor/pay` (period picker, issues panel: NO_RATE / AMBIGUOUS / sessions past end still SCHEDULED, lines table, approve all, export); `/dashboard/{tutor,supervisor}/my-pay` (own lines, totals, rate shown per line).
- Audit approve/void/export.

## Decisions applied (design §7)
- Pay period fortnightly by default (weekly or monthly, with an anchor date). Generic CSV: employee external ID, DD/MM/YYYY date, start, end, units, pay-item code, amount; one row per staff × date × pay item. It maps to the Employment Hero/KeyPay timesheet import. Xero API push is a later slice (decision 9).
- The review screen flags overtime (>38 h/week, >10 h/day) and contractor lines ("pay by bill").

## Out of scope
Payslips, paying super, STP lodgement (payroll system's job).

## Acceptance criteria
- A tutor can never see another person's line or rate through any route or page.
- APPROVED/EXPORTED lines cannot be edited; only VOID + new line.
- Export is idempotent per batch; re-export of the same period exports only lines not yet exported.

## Tests
**Jest `tests/api/pay-lines-routes.test.ts`**
- Negative: TEACHER listing with another staffId → 404; TEACHER approve → 403; approving own line → 403; void without reason → 400; editing an EXPORTED line → 409; cross-centre ids → 404.
- Positive: finance lists the centre; teacher lists own only; approve sets approvedBy/At + audit; export returns CSV with correct Decimal totals and flips status.
- Edge: empty period → header-only CSV; mix of DRAFT and APPROVED → only APPROVED exported; CSV escaping of names with commas/quotes.
**Playwright `tests/staff-pay.spec.ts`**: teacher's My pay shows only their lines; finance approves and downloads the export.

## Files likely touched
`app/api/finance/pay-lines/**`, `app/dashboard/supervisor/pay/**`, `app/dashboard/tutor/my-pay/**`, `lib/rbac.ts`, `components/dashboard/config/dashboardActions.ts`, tests.

## Dependencies
PAY-3 (PAY-4 optional).
