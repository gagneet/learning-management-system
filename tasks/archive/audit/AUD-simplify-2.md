# AUD-simplify-2: retire uncalled API routes

Status: In review: PR #247
Report: [reports/simplify.md](reports/simplify.md) M1 (first table), L12

## Goal
Delete API routes that no page, component, script or job calls. Each is attack surface with its own hand-written
auth that the product never exercises. Owner rule: keep homework, awards, award-redemptions, group-goals, tutor-notes
and promotion-test routes (they have screens since AUD-ui-1 to AUD-ui-6).

## Findings, checked on master (2.11.0)
Every caller was re-checked in `app/ components/ lib/ contexts/ scripts/ proxy.ts tests/` (strict path and template
literals). Removed, no caller in the app:

| Route | Note |
|---|---|
| `POST /api/gamification/award-badge`, `award-xp` | Any TEACHER could hand-award a badge, against "badges only through `awardBadgesFor`". Effort is recognised with tutor stars (`/api/v1/tutor-stars`) |
| `GET /api/v1/assessment-grid` | Unescaped `contains: search`. Deleted, so no `escapeLike` fix needed; the page uses `lib/assessment-grid.ts` |
| `GET /api/v1/assessment-kpis` | The KPI page runs its own queries |
| `GET /api/academic/sessions/by-date` | Only a Playwright test fetched it (and ignored the answer) |
| `GET /api/v1/students/[id]/next-content` | Only reader of `ContentUnit` (model left in place; dropping it is a schema change for another slice) |
| `GET/POST/PATCH /api/v1/students/[id]/assessments` | 1.x API; the wizard posts to `/api/v1/assessments` |
| `POST/DELETE /api/sessions/[id]/video/create`, `GET …/video/token` | The video page calls `videoService` and `recordingBlockers` itself |
| `GET /api/governance/approvals` (list) | The approvals page reads Prisma; approve and reject stay (called by `ApprovalActions`) |

Kept, although the report listed them:
- `academic/sessions/[sessionId]/students` (+`[studentId]`) and `…/mode`: uncalled, but carry the capacity, booking
  conflict and ended-session guards with their tests (`session-ended-edits`, `booking-conflicts*`,
  `tutoring-capacity-routes`), and `session-ended-edits.test.ts` also covers the session PUT another agent is changing
  (AUD-security-4). Retire them in a follow-up after that merges. `…/students/[studentId]/end` is called (console).
- `GET /api/v1/marking-queue`: the assessor-queue work (AUD-logic-1) and `assessor-queue-owner.test.ts` use it.
- `GET /api/v1/exercises/[id]`: documented for integrators on `/docs`.
- `GET/POST /api/v1/student-placements` (base): has its own unit test; not in this slice's list.

## Tests
- neg: `tests/api/retired-routes.test.ts`: each removed route file is gone (Next answers 404), incl. `award-badge`.
- pos: approve and reject routes still exist; `gamification-routes.test.ts` keeps "single XP write path".
- edge: the consent tests keep `recordingBlockers` (the gate the video page uses); E2E blocks that hit the removed
  routes are gone, the KPI page and assessment grid page E2E stay.
