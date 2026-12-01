# UX-2 List toolkit: search, sort asc/desc, filters, paging

## Goal
One server-first pattern for record lists: state lives in the URL (back button, share, refresh work), results are announced, and nothing is silently truncated.

## Scope
- `lib/list-params.ts`: `parseListParams(searchParams, spec)` → `{ q, sort, dir, filters, page, skip, take }`; spec whitelists sort keys, filter enums, default sort, page size (25). `listHref(base, current, patch)` drops `page` when q/sort/filter change. Typed with generics; `orderBy` built from the whitelist only.
- `components/list/ListToolbar.tsx` (server): `<form method="get" role="search">`, labelled `type="search"`, filter selects/chips, sort select + asc/desc toggle, Apply + Clear, `<p role="status">N results</p>`.
- `components/list/SearchAutoSubmit.tsx` (client): submit after 300ms idle via `setTimeout`, keeps focus. No new dependency.
- `components/list/SortHeader.tsx`: `<th aria-sort>` (only on the sorted column) with a `<Link>`; ▲/▼ `aria-hidden`; sr-only caption hint.
- `components/list/Pager.tsx` (Prev/Next, "Page x of y"), `components/list/EmptyState.tsx` ("none yet" vs "no matches" + Clear).
- Pilot: `/dashboard/tutor/students` (search name; sort name/enrolled; filter course), `/dashboard/tutor/history` (search title; sort date; filter month; paged, replaces `take: 50`), `/dashboard/tutor/sessions` past list, `components/tickets/TicketListPage.tsx` (add search + sort + pager to its existing filters).

## Out of scope
Other lists (UX-7), help inbox (UX-4), client-only bounded lists (live console).

## Acceptance criteria
- Each pilot list: search, sort asc/desc, at least one filter, pager, result count, empty states; all state in the URL; works with JS disabled (GET form).
- Unknown `sort`/`dir`/filter/page values fall back to defaults, never reach Prisma, never 500.
- Every query still includes the centre/tutor scope.

## Tests
Negative (Jest `tests/api/list-params.test.ts`): `sort=password`, `dir=sideways`, `page=-1`, `page=abc`, filter value outside enum → defaults; `q` over 100 chars truncated; `listHref` drops `page` when sort changes.
Positive: `parseListParams` maps `?q=ann&sort=name&dir=desc&page=2` → `skip=25,take=25, orderBy {name:'desc'}`; Playwright `tests/ux-lists.spec.ts`: type in search on tutor students → URL updates after debounce, result count announced (`role=status` text), Back restores previous results; clicking a column header flips `aria-sort` ascending→descending.
Edge: zero results shows "no matches" + Clear; exactly page-size results shows no Next; search containing `%`/`_` is treated literally; a11y spec covers pilot pages with a filter applied.

## Files likely touched
`lib/list-params.ts`, `components/list/*` (new), `app/dashboard/tutor/{students,history,sessions}/page.tsx`, `components/tickets/TicketListPage.tsx`, `tests/api/list-params.test.ts`, `tests/ux-lists.spec.ts`, `tests/a11y.spec.ts`.

## Dependencies
None. Function-lens `TicketListPage`/`pick` and audit `pageHref` first; fold `pick` into `list-params`.
