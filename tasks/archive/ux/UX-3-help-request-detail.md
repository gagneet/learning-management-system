# UX-3 Help-request detail page and actions

## Goal
Every help card opens the actual request, and the people who can act on it can do so in one tap.

## Scope
- `components/help/HelpRequestDetailPage.tsx` (server, shared like `TicketDetailPage`), mounted at `/dashboard/tutor/help/[id]`, `/dashboard/supervisor/help/[id]`, `/dashboard/student/help/[id]`. Shows student, session (link to console `?focus=<enrollment>` for the session tutor), exercise, message, priority, status timeline (created / acknowledged / resolved, by whom), reply.
- `components/help/HelpRequestActions.tsx` (client): buttons derived from the existing `ALLOWED_TRANSITIONS` for the viewer: "On my way" (ACKNOWLEDGED), "Helping now" (IN_PROGRESS), "Helped" (RESOLVED), reply textarea (`responseText`); student sees only "Cancel request" (confirm dialog, irreversible). One tap, no confirmation for staff transitions; ≥48px buttons; result in `role=status`.
- Export `ALLOWED_TRANSITIONS` from a `lib/help-requests.ts` module so page and route share it (no duplicate table).
- Live console focus panel (`TutorConsole.tsx:189`): replace lone "Mark helped" with the three actions + quick reply + "Details" link.
- Student help page: cards become `LinkCard`s to `/dashboard/student/help/[id]`; `CANCELLED` grouped under "Closed" (fix `StudentHelpClient.tsx:78`).
- My Day help card → `LinkCard` to `/dashboard/tutor/help/[id]`; type the list (remove `any`).
- `POST` creates a `HELP_REQUEST` notification for the session tutor (template link → `/dashboard/tutor/help/[id]`), replacing the TODO at `route.ts:295`.
- Breadcrumb labels in `lib/navigation.ts`.
- Delete unused `components/dashboard/tutor/session/HelpRequestPanel.tsx`.

## Out of scope
Inbox lists (UX-4); removing the student priority picker (UX-6, decision D1); parent view (D2).

## Acceptance criteria
- Help cards on My Day, student help page and the notification bell open the detail page.
- Staff in the centre can move a request through every allowed transition and reply; the student sees the reply and new status on their detail page and workspace.
- Detail page is 404 for another centre's request and redirects a student viewing another student's request.

## Tests
Negative (Jest `tests/api/help-requests.test.ts`): student PATCH to RESOLVED → 403; student reply → 403; RESOLVED → IN_PROGRESS → 400; other-centre TEACHER → 403; FINANCE_ADMIN/PARENT PATCH → 403; detail page for another student's request → redirect (Playwright).
Positive: tutor taps "On my way" → status ACKNOWLEDGED, `acknowledgedAt` set, audit row; reply saved and shown to student; student cancels own PENDING request; POST creates one notification for the session tutor with the detail link.
Edge: double-tap "Helped" (second PATCH same status) is a no-op 200; reply on a RESOLVED request allowed (late answer); request whose session was deleted (cascade) → 404 not 500; CANCELLED shown under Closed; a11y spec covers tutor and student detail pages in 3 themes.

## Files likely touched
`components/help/*` (new), `app/dashboard/{tutor,supervisor,student}/help/[id]/page.tsx` (new), `lib/help-requests.ts` (new), `app/api/academic/help-requests/route.ts`, `app/api/academic/help-requests/[id]/route.ts`, `components/tutoring/TutorConsole.tsx`, `app/dashboard/student/help/StudentHelpClient.tsx`, `app/dashboard/tutor/my-day/MyDayClient.tsx`, `lib/academic/tutor-actions.ts`, `lib/notifications.ts`, `lib/navigation.ts`, `tests/api/help-requests.test.ts`, `tests/help-requests.spec.ts`, `tests/a11y.spec.ts`.

## Dependencies
UX-1 (`LinkCard`). Featuretrace tag `help-request` on every file in the chain.

## Status (2026-12-01)
Done in the UX-3 PR. Notes:
- Timeline "who/when" comes from the `AuditEvent` rows each PATCH already writes, so no schema change.
- Pulled in only `components/ui/LinkCard.tsx` from UX-1.
- My Day's help list is oldest-first (D1). The live console still breaks ties by priority (`lib/tutoring/console.ts` `HELP_RANK`); that goes when UX-6 removes the student priority picker.
- Fixed on the way: the notification bell's accessible name didn't include its visible unread count (WCAG 2.5.3).
