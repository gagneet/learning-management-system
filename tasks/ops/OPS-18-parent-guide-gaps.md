# OPS-18 Parent guide: "Year level pending" and full sessions

**Status (2026-12-10):** Done (2.7.0, PR #196). Docs only. Label documentation; milestone 7.

## Found in the code
- **Year level pending**: `YEAR_LEVEL_PENDING` in `lib/tutoring/levels.ts`. `levelLabel(age, "FAMILY")` shows it when the
  placement's `AssessmentAge.australianYear` is null. Parents see it on the Home subject cards and level-change lines
  (`app/dashboard/parent/page.tsx`) and on **Year Levels & Progress** (`app/dashboard/parent/assessment/page.tsx`);
  students on their Home (`lib/student-home.ts`). The seeded levels all carry a Year, so it shows only for a level with
  none.
- **"Session is full: capacity N, M place(s) left"**: `capacityErrorMessage` in `lib/tutoring/capacity.ts`, answered (409)
  by `POST /api/academic/sessions/[sessionId]/students` and `POST /api/academic/sessions/manage`. Both need
  `SESSION_MANAGE_STUDENTS` or session management, which parents don't have: a parent never sees this message. The guide
  says so, and what to do (ask the centre for another time).

## Scope
- `docs/user-guides/roles/parent.md`, **Things to know**: one bullet each. `parent-tour.md` unchanged (its stops show
  levels with a Year; the edge case belongs in the guide).

## Tests
Docs only, none.
