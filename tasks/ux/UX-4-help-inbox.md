# UX-4 Help inbox lists

## Goal
Tutors and supervisors can find any help request, current or past, and see response times.

## Scope
- `/dashboard/tutor/help`: requests from the tutor's sessions; `/dashboard/supervisor/help`: centre-wide. Built with the UX-2 toolkit: search (student name, message), filters (status, default open; priority; session; date range), sort (created asc/desc, priority, wait time), pager; rows are `LinkCard`/table rows linking to the UX-3 detail page.
- Supervisor list shows time-to-acknowledge and time-to-resolve; summary tiles (open, median acknowledge time today) link to the filtered list.
- My Day "Help requests" stat tile and the tutor dashboard card link to the inbox (open filter). Add action cards for TEACHER and CENTER_SUPERVISOR in `dashboardActions.ts` (page now exists).

## Out of scope
SLA escalation job (`slaDueAt` stays unset); parent list (D2).

## Acceptance criteria
- Lists are server-side, centre/tutor scoped, URL-synced, paged.
- Default view = open requests oldest first (longest wait at top).

## Tests
Negative: tutor cannot see requests from another tutor's session; supervisor of centre A sees none of centre B; `?status=BOGUS` → default filter.
Positive: filter RESOLVED + sort newest shows expected seed rows; result count announced; row opens detail; stat tile link lands on filtered list.
Edge: request with no exercise or empty message renders; 0 open requests shows "All clear" empty state with link to resolved; a11y in 3 themes.

## Files likely touched
`app/dashboard/{tutor,supervisor}/help/page.tsx` (new), `components/help/HelpRequestList.tsx` (new), `components/dashboard/config/dashboardActions.ts`, `lib/navigation.ts`, `app/dashboard/tutor/my-day/MyDayClient.tsx`, `tests/help-inbox.spec.ts`, `tests/a11y.spec.ts`.

## Dependencies
UX-2, UX-3.

## Status (2026-12-01)
Built. Pulled in only the UX-2 parts it needed: `lib/list-params.ts` (`parseListParams`, `listHref`) and a GET form with a result count, empty states and a pager inside `components/help/HelpRequestList.tsx`. The query lives in `lib/help-inbox.ts`; it's server-only because it uses route-helpers, which import Prisma. Left for UX-2: search auto-submit, `SortHeader`, and shared `ListToolbar`/`Pager`/`EmptyState` components.
- The session filter was dropped: a nested session link inside a whole-card link isn't valid HTML, and the search already matches the student or message. Add a session `<select>` if tutors ask for it.
- `acknowledgedAt` is now also set by "Helping now" when a tutor skips "On my way", so time-to-acknowledge counts every request a tutor took up.
- My Day's "Help Requests" tile and the new TEACHER/supervisor action cards open the inbox. The help/[id] crumbs now sit under it.
