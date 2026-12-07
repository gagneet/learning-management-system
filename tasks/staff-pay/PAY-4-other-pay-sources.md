# PAY-4 Assessment fees, time claims, salary, adjustments

**Status (2026-12-07):** Todo: not started (no models, routes or pages yet; checked 2026-12-07).

FeatureTrace: `staff-pay`. Design §3.6.

## Goal
Cover pay that isn't a tutoring session, reusing existing records and the unused `PAYROLL_EXCEPTION` approval type.

## Scope
- **Assessment:** `materialiseAssessmentPay` creates an ASSESSMENT line per qualifying `StudentAgeAssessment` placement (`placedById`, `placedAt`; which `placementMethod` values count comes from `Center.settings.payroll.paidAssessmentMethods`, per owner Q6) at the ASSESSOR rate.
- **Time claim:** `POST /api/finance/time-claims` {date, minutes, activity ADMIN_TIME|TRAINING|MEETING, note} creates an `ApprovalRequest(type PAYROLL_EXCEPTION, resourceType "TimeClaim")`. Approval (existing governance approvals screen) materialises a TIME_CLAIM line. Approver ≠ requester.
- **Salary:** `materialiseSalaryPay(period)` creates one SALARY line per ANNUAL_SALARY staff: amount × days in period ∩ employment / 365.
- **Adjustment:** FINANCE_ADMIN creates an ADJUSTMENT line (signed gross, `adjustsId`, reason required); others request via PAYROLL_EXCEPTION.

## Out of scope
Leave accrual (payroll system). Overtime is flagged on review, not calculated (design §3.4). Penalty rates are calculated in PAY-3. Assessments: paid only outside a paid session, hourly × default minutes per type (decision 6).

## Acceptance criteria
- All new lines are DRAFT, idempotent and audited.
- A rejected claim produces no line.

## Tests (Jest `tests/api/pay-other-sources.test.ts`)
**Negative**: STUDENT/PARENT claim → 403; claim minutes ≤ 0 or > 720 → 400; self-approval → 403; adjustment without reason → 400; placement by a user without ASSESSOR position → issue, no line.
**Positive**: diagnostic placement → one ASSESSMENT line; approved claim → TIME_CLAIM line; monthly salary $60,000 × 30/365 = 4931.51.
**Edge**: re-running assessment materialisation → no duplicates; salary for staff starting mid-period is prorated; negative adjustment reduces totals; approval of an expired request → 409.

## Files likely touched
`lib/pay/materialise.ts`, `app/api/finance/time-claims/**`, `app/api/governance/approvals/**` (approval handler), tests.

## Dependencies
PAY-3.
