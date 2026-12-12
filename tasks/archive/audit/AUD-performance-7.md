# AUD-performance-7: per-render memoisation (P-L4)

Status: In review: PR #268

## Goal
One server render reads the same Center row, the signed-in student's User row and the session once, not 2 to 5 times.

## Finding (verified against master 18cafd5)
P-L4 is about server reads, not client `useMemo`: there was no React `cache()` anywhere in `lib/`. Still true on master.
- Supervisor Today (refreshed every 60 s): Center read 5 times (`centreTimezone` 3× in `run-sheet-load.ts`, `closeSettingsFor`,
  plus the shell's `supervisorMoneyFor`). Still true.
- Student Home: User read 3 times (`AppShell.tsx`, `student/layout.tsx`, `student-home-data.ts`) and Center 3 to 5 times
  (`centreTimezone` 3×, `gamificationFor` 2×). Still true.
- `auth()` runs 2 to 3 times per render (shell, layout, page). Still true.
- No client-side finding: the report names no list that sorts or groups per render, so no `useMemo` was added.

## Scope
- `lib/request-cache.ts`: `centreRow(id)` (timezone + settings) and `studentMe(id)`, both `cache()`d.
- Read `centreRow` in `centreTimezone`, `closeSettingsFor`, `supervisorMoneyFor`, `gamificationFor`, `privacyFor`,
  `tutorsOwnOnlyFor`. Left alone: `centreMasteryRules` (wrap-up only) and `session-capacity` (takes a transaction client).
- `studentMe` in the shell, the student layout and Student Home.
- `auth = cache(nextAuth.auth)` in `lib/auth.ts`.
- React's `cache()` memoises within one server render only; in route handlers, jobs and tests it is a pass-through,
  so a settings route that writes then reads sees the new value.

## Tests (`tests/api/request-cache.test.ts`, mocked Prisma, `react.cache` stood in by a per-test memo)
- Neg: one Supervisor Today render (three run-sheet loaders, money flag, gamification, privacy, tutor scope) calls
  `center.findUnique` once; two `studentMe` calls read User once.
- Pos: timezone, close settings (centre override) and money flag are unchanged.
- Edge: no centre (super admin without a home centre) gives defaults with no read; a missing centre or an invalid zone
  falls back to the default; a second centre, or a new render, reads again.
