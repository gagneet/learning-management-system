# SCH-2 Availability API with RBAC and audit

**Status (2026-12-07):** Todo: not started (no models, routes or pages yet; checked 2026-12-07).

FeatureTrace: `staff-availability`.

## Goal
Staff manage their own availability; CENTER_ADMIN/CENTER_SUPERVISOR manage anyone's in their centre and centre closures.

## Scope
- Permissions in `lib/rbac.ts`: `STAFF_AVAILABILITY_EDIT_OWN` (all staff roles), `STAFF_AVAILABILITY_MANAGE` (SUPER_ADMIN, CENTER_ADMIN, CENTER_SUPERVISOR).
- Routes under `app/api/academic/staff-availability/`:
  - `GET ?staffId&from&to`: rows + exceptions + expanded intervals.
  - `POST`, `PUT [id]`, `DELETE [id]` for weekly rows.
  - `POST/DELETE exceptions` (staffId null = closure; manage only).
- `centreId` from the session only (`preventCentreIdInjection`). The target staff member must be a staff role in the same centre. Overlaps → 409 listing the clashing rows.
- Audit: `auditCreate/Update/Delete` with before/after (routes live under an existing `ROOTS` path of `tests/api/audit-coverage.test.ts`).

## Out of scope
UI. Notifying admins of changes.

## Acceptance criteria
- A TEACHER can CRUD only their own rows; another staffId → 404.
- A supervisor can edit any teacher in their centre, but not in another centre (404).
- PARENT/STUDENT → 403. Unauthenticated → 401.
- Every write is audited.

## Tests (Jest, `tests/api/scheduling-availability-routes.test.ts`, mocked prisma/auth as in `tutoring-capacity-routes.test.ts`)
**Negative**: 401; 403 for STUDENT/PARENT; TEACHER editing another tutor → 404; supervisor cross-centre → 404; body `centreId` ignored or rejected; overlapping row → 409; TEACHER creating a closure → 403; invalid time → 400.
**Positive**: TEACHER creates their own row (201 + audit); supervisor creates for a tutor; GET returns intervals in the requested range; DELETE audits before-state.
**Edge**: SUPER_ADMIN with explicit centre; PUT that only changes mode; deleting a row referenced by nothing.

## Files likely touched
`lib/rbac.ts`, `app/api/academic/staff-availability/route.ts`, `.../[id]/route.ts`, `.../exceptions/route.ts`, tests.

## Dependencies
SCH-1.
