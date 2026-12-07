# PAY-1 Staff profile and positions

**Status (2026-12-07):** Todo: not started (no models, routes or pages yet; checked 2026-12-07).

Design: [docs/research/staff-scheduling-and-pay.md §3.1](../../docs/research/staff-scheduling-and-pay.md). FeatureTrace: `staff-pay`.

## Goal
Record what each staff member is paid as (positions: TUTOR, TEACHER, ASSESSOR, ADMIN_STAFF, SUPERVISOR) and how they are engaged (CASUAL, PART_TIME, FULL_TIME, CONTRACTOR), without adding roles.

## Scope
- Prisma: `StaffProfile`, enums `StaffPosition`, `EngagementType`. `onDelete: Restrict` to User and Center (7-year records).
- `lib/staff/profile.ts`: `parseStaffProfileInput`, which validates: positions non-empty; CONTRACTOR → `superApplicable` defaults false and an ABN is required (11 digits + checksum); the user's role must be a staff role.
- `app/api/finance/staff-profiles/` GET/POST/PUT. Permission `STAFF_PROFILE_MANAGE` (SUPER_ADMIN, CENTER_ADMIN, FINANCE_ADMIN). Add `app/api/finance` to `ROOTS` in `tests/api/audit-coverage.test.ts`.
- Minimal list/edit screen at `/dashboard/supervisor/staff` (finance roles).
- CONTRACTOR shows a fixed notice that classification is the owner's responsibility (no legal claims).

## Decisions applied (design §7)
- Engagement type defaults to CASUAL. CONTRACTOR requires `adviserReviewedAt`; the profile shows a permanent banner. `superApplicable` defaults to true for all (decision 4).
- Position defaults: tutor and assessor MA000104 (L1, then L2 after 3 months), minEngagementMinutes 120; admin MA000002, 180; supervisor award-free (decision 1).

## Out of scope
Rates (PAY-2). A new STAFF role (open question Q3).

## Acceptance criteria
- A PARENT/STUDENT user cannot be given a profile.
- Ending employment sets `endDate`; no delete endpoint.
- Every write audited with before/after.

## Tests (Jest `tests/api/staff-profile.test.ts`)
**Negative**: TEACHER/SUPERVISOR → 403; profile for a STUDENT → 400; CONTRACTOR without ABN → 400; invalid ABN checksum → 400; another centre's user → 404; body centreId ignored.
**Positive**: create CASUAL TUTOR+ASSESSOR; update positions (audited); list scoped to centre.
**Edge**: second profile for the same user → 409; endDate before startDate → 400; SUPER_ADMIN cross-centre.

## Files likely touched
`prisma/schema.prisma`, migration, `lib/staff/profile.ts`, `lib/rbac.ts`, `app/api/finance/staff-profiles/**`, `app/dashboard/supervisor/staff/**`, `tests/api/audit-coverage.test.ts`.

## Dependencies
None.
