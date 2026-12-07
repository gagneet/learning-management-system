# UX-8 Dead ends: no-op controls, forbidden links, unused code

## Goal
Nothing on screen promises an action it does not perform.

## Scope
- No-op buttons → wire or remove: `tutor/resources/assessments/page.tsx:60,76,86,90`; `components/dashboard/tutor/ContentLibraryClient.tsx:180,184`; `tutor/resources/templates/page.tsx:34` ("New") and `templateId` link the planner ignores; `CalendarView.tsx:141` month toggle; `AssessmentRiskClient.tsx:360` "Send reminder" (toast only).
- Role-forbidden targets: CENTER_SUPERVISOR cards "Admin Login Logs", "Classes" (and header shortcut), "Transactions" (`dashboardActions.ts:552,575,584,772`); supervisor money tiles (decision D5); FINANCE_ADMIN user tiles; supervisor attendance rows linking to TEACHER-only session page. Rule: derive card visibility from the same permission the target page checks (`hasPermission`), not a separate role list.
- Missing cards: FINANCE_ADMIN tickets; SUPER_ADMIN assessment analytics/KPIs/class assessment; assessment-risk card for supervisor/admin.
- Fix mislabelled badge `pendingRefunds` → "pending refunds" (`SupervisorDashboardClient.tsx:46`).
- Delete unused: `components/dashboard/tutor/session/{StudentGridView,StudentDetailSidebar,SessionActionBar}.tsx`, `app/dashboard/tutor/history/SessionHistoryClient.tsx`, `app/dashboard/tutor/content-library/ContentLibraryClient.tsx` (HelpRequestPanel goes in UX-3).
- Small bugs found: student dashboard "+N more" unreachable (`StudentDashboardClient.tsx:338`); parent "Next 7 days" unbounded (`parent/page.tsx:64`); profile enrollments fetched but not rendered.

## Out of scope
Building the features behind removed buttons (each becomes its own task if wanted).

## Acceptance criteria
- `tests/navigation-wayfinding.spec.ts` extended: for every role, every action card and header link resolves without redirecting to `/dashboard`.
- No `<button>` without `type="submit"` in a form or an `onClick`/`formAction` (lint or grep check in spec).

## Tests
Negative: supervisor sees no card to `/admin/classes`; finance admin sees no link to `/admin/users`.
Positive: every card href for all 7 roles returns 200 and stays on the target path (Playwright loop).
Edge: SUPER_ADMIN sees all cards; parent with one child vs two; deleted components have no imports (`tsc` + build green).

## Files likely touched
Files listed above, `components/dashboard/config/dashboardActions.ts`, `lib/rbac.ts` (read only), `tests/navigation-wayfinding.spec.ts`.

## Dependencies
None; ship first. Owner decision D5 for the money tiles.
