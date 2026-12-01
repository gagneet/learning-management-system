# UX-7 Roll the list toolkit out

## Goal
Every list that can grow beyond one screen has search, sort asc/desc, filters and paging; no silent truncation.

## Scope (each with search fields / filters / sorts)
- Tutor: marking queues (student; type; oldest/newest), catch-ups (student; status — linked from the pending/overdue/completed tiles; due date), content-library exercises (move client filter to URL; add `take`/`orderBy`), templates, students' activity tabs.
- Student: homework (title; status → URL; due date), sessions past (title; date), awards/redemptions (status → URL), catch-ups.
- Parent: payments/invoices (status; date), child homework.
- Supervisor/admin: fees invoices (add search + pager to existing status chips), transactions (payments/refunds: search payer, method, date, pager replaces `take: 200`), approvals (search, pager), `admin/users` (search name/email, role filter, pager — currently uncapped), `admin/courses`, `admin/classes`, login logs, assessment risk (tabs → URL).
- Client-side lists that stay client-side (bounded): read/write state through `useSearchParams` so Back works.

## Out of scope
Live console ordering (by need is the point); dashboard "top 5" previews (they link to the full list instead, via UX-1).

## Acceptance criteria
- No list query without `take` in `app/dashboard/**` or `app/admin/**` except bounded ones documented in a comment.
- Each converted page: URL-synced state, result count, empty states, a11y green.

## Tests
Negative: per page, scoped query cannot surface another centre's rows via `?q=`; invalid params fall back.
Positive: one Playwright case per role (student homework status filter, parent invoice status, supervisor users search, tutor catch-ups overdue tile → filtered list).
Edge: Back restores filter; paging keeps filters; large seed (≥60 rows) shows pager.

## Files likely touched
Pages listed in scope, `tests/ux-lists.spec.ts`, `tests/a11y.spec.ts`.

## Dependencies
UX-2. Can be split into UX-7a (tutor/student), UX-7b (parent/supervisor/admin).

## Status (2026-12-01): UX-7a done
UX-7a covers one list per role:
- **`/admin/users`:** was uncapped. Now has search name/email, a role filter, sortable User/Role/Joined columns and pages. `adminUsersWhere` keeps the centre scope; `?centerId=` is ignored.
- **`/dashboard/tutor/catchups`:**
  - was uncapped; now has search student/session, status (pending / overdue / completed), sortable Student/Due columns and pages;
  - the three tiles are now links to the filtered lists, with counts from the same where-builder;
  - Overdue means not completed *and* (marked OVERDUE by the nightly job, or already past due);
  - dates use the centre timezone.
- **`/dashboard/student/homework`:** status chips are links (`?status=`, `aria-current`), so Back and reload work. The list stays client-side because it's one student's homework; a `ponytail:` note marks that limit.
- **`/dashboard/parent/payments`:** All / To pay / Paid in the URL (`?show=`). The outstanding total ignores the filter.

Where-builders live in `lib/list-specs.ts` (tests in `tests/api/list-rollout.test.ts`).

## UX-7b done: finance and governance
- **Transactions:** Refunds / Payments views (`?view=`). Each has search (refund number, invoice, student, reference or reason), a method or status filter, a centre-local From/To day range, sortable Amount and Date headers, and pages. Replaces two `take: 200` lists. The pending-refund count is a real count. Viewers who can only see one kind get that view whatever the URL says.
- **Approvals:** the status tabs keep the search and type filter. Adds a type filter, search on requester, approver or resource, and pages. Replaces `take: 100`.
- **Fees invoices:** the status chips keep the search. Adds search on invoice number or student, sortable Due and Balance headers, and pages. Replaces `take: 200`.

**UX-7c, still to do:**
- `admin/courses`, `admin/classes`, login logs;
- assessment-risk tabs → URL;
- student awards and catch-ups;
- tutor marking queues and content library.
