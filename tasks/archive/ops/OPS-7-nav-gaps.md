# OPS-7 Navigation gaps found while writing the role guides

**Status (2026-12-10):** Done (2.3.0, PR #150). Labels ux, bug; milestone 7 (Navigation & UX).

## Seen in the code (2026-12-10)
- Tutors: `/dashboard/tutor/skill-map` exists, but the only link to it is on Resources, which has no menu entry. Confirmed.
- Centre admins: `/admin/courses` admits them and lets them publish (`canPublish`), but no card or sidebar item points at
  it. Confirmed. (Supervisors may open it read-only; the brief names centre admins only, so they stay without the link.)
- Supervisors with the money switch on: **not a gap in the sidebar.** `shellNavItems` (`components/shell/nav-items.ts`)
  already adds **Fees & Invoices** and **Transactions** when `supervisorMoneyFor(centre)` is true (D5, tested in
  `tests/api/supervisor-money.test.ts`). For a supervisor that is exactly what `canViewCentreMoney` checks. What is missing:
  the top-bar page search (`PageSearch`, which reads `getNavForRole(role)` only) does not find them. Left alone here: the
  fix means passing the shell facts through `TopBar`, a shared shell file another agent is changing (Help/tour).

## Scope
- TEACHER card **Skill Map** → `/dashboard/tutor/skill-map`.
- CENTER_ADMIN card **All Courses** → `/admin/courses` (same title as the super admin's card and the breadcrumb).
- Role guides: tutor (sidebar list, Skill Map section), centre admin (sidebar list, publish section), supervisor (the two
  money items in the sidebar).

## Tests (`tests/api/app-shell.test.ts`)
- Positive: the tutor nav has Skill Map; the centre admin nav has All Courses.
- Negative: supervisor and finance admin get neither.
- Edge: `tests/api/tutor-home.test.ts` (no duplicate cards, no card for Home) and the header-shortcut tests stay green.
