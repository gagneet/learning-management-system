# OPS-12 Super admin: which pages should be all-centre (decision for the owner)

**Status (2026-12-10):** In review: PR #189 (stacked on #188). Decided (proposal as written; people in other centres stay read-only). See `tasks/DECISIONS-2026-12-10.md`.

## Built
- `lib/centre-scope.ts`: `centreOptions` (super admin: every centre, home first), `centreScope` (list scope; undefined =
  every centre; anyone but a super admin gets `getCentreIdForQuery(session)`, so the URL can't move them), `pickedCentre`
  (one centre for a picker; home, else the first centre when there is no home centre), `writeCentreId` (settings PUTs).
- Fees, Transactions, Support Tickets, Audit Log: Centre column (when showing every centre) and Centre filter; row dates in
  the row's centre zone. New invoices and fee plans still go to the home centre, so those forms show only while the home
  centre is in view (all centres or home picked).
- Centre Settings and Today in the centre: `CentrePicker` (GET form, `?centreId=`); every centre-settings PUT reads
  `?centreId=` through `writeCentreId` and audits that centre. Today gains a super admin sidebar card.
- Found on the way: the session PATCH route audited with the caller's centre; now the session's own centre.

## Tests
- `tests/api/centre-scope.test.ts`: negative (every other role passing `?centreId=` gets their own centre; unknown centre
  ignored / 404 on write), positive (super admin all centres, filter narrows, picker), edge (super admin with no home centre).
- `tests/api/centre-scope-writes.test.ts`: a settings write from a picked centre goes there and is audited there; a centre
  admin's `?centreId=` is ignored; unknown centre 404; `centreId` in the body 403.

## Seen (2026-12-10)
A super admin signs in with a home centre. Some pages already show every centre (Home overview, All Users, All Courses,
Classes, Assessment Levels); others use `session.user.centerId` and show only the home centre.

## Proposal, page by page
| Page | Today | Proposed | Why |
|---|---|---|---|
| Fees & Invoices (`/dashboard/supervisor/fees`) | Home centre | All centres, with a centre column and filter | Org-wide money oversight is the super admin's job |
| Transactions (`/dashboard/supervisor/transactions`) | Home centre | All centres, centre column and filter | Same; refunds are decided per centre, so approving stays allowed |
| Support Tickets (`/dashboard/supervisor/tickets`) | Home centre | All centres, centre filter | IT tickets often go to head office |
| Audit Log (`/dashboard/supervisor/governance/audit`) | Home centre | All centres, centre filter | An audit log that hides other centres is not an audit |
| Centre Settings (`/admin/settings`) | Organisation defaults + home centre | Home centre plus a centre picker | Settings are per centre; a picker is safer than "all" |
| Today in the centre (`/dashboard/supervisor/today`) | Closed to super admin | Centre picker, home centre first | A run-sheet across all centres is too long to read |
| People in other centres (`/admin/users`) | Read-only | Keep read-only, or allow edits with an audited centre switch | Owner's call: editing other centres' people is a risk |

Each all-centre page needs: a `centreId` filter from the URL (never from a body), every query scoped by it when set, and a
centre column. Use `getCentreIdForQuery(session, searchParams.get("centreId"))` from `lib/tenancy.ts`.
