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
