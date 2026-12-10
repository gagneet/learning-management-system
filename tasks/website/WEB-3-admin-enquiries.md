# WEB-3 Enquiries list for the super admin

**Status:** Done (2.4.0, PR #174) (base: #173's branch).

## Goal
The super admin sees every enquiry and marks it contacted or closed; each change is audited.

## Scope
- `/admin/enquiries` (SUPER_ADMIN only; others are sent to `/dashboard`): Template B list with search (name, email,
  location, escaped), status filter (New / Contacted / Closed), newest first, pager; `ENQUIRIES_SPEC` in `lib/list-specs.ts`.
- Status change: server action, SUPER_ADMIN only, `auditUpdate` with before/after status and `clientIp`.
- Action card "Enquiries" for SUPER_ADMIN in `dashboardActions.ts` (a built page). Super admin guide updated.

## Tests (`tests/api/admin-enquiries.test.ts`)
- Negative: a centre admin's status change is refused; an unknown status is refused; a missing enquiry returns an error.
- Positive: status changes and one audit event is written with before/after.
- Edge: search with `%` is escaped.
