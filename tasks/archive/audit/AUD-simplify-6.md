# AUD-simplify-6: one guard stack; the 17 permissions nothing checked

Status: In review: PR #274
Finding: M4 (and L4) in [reports/simplify.md](reports/simplify.md). Left over from AUD-simplify-1: the dead rbac helpers
and `promotionXp` ignoring its argument.

## Goal
One way to guard a route: `auth()` plus `lib/rbac` (`hasPermission`). Every key in the permission table is checked
somewhere, so the table is the access policy and not a list that only looks like one. No route becomes less strict.

## Findings, checked against master (18d1e2f)
- `lib/api-middleware.ts` (`requireAuth`, `checkRole`, `RoleGroups`, `checkCenterAccess`) served only
  `v1/student-goals/[id]` by now (AUD-ui-2 and AUD-ui-3 moved the awards routes off). `lib/api-utils.ts` served that route
  plus `parseRequestBody` in refunds reject and approvals approve/reject. Confirmed.
- Dead rbac helpers, 0 callers: `requirePermission`, `requireRole`, `requireAnyRole`, `hasAllPermissions`,
  `canAccessCrossCenter`, and `hasRole` (only those helpers called it). Confirmed.
- The same 17 keys are granted but never checked: `CLASS_CREATE`, `CLASS_VIEW_ALL`, `CLASS_VIEW_OWN`, `CLASS_UPDATE`,
  `CLASS_DELETE`, `CLASS_MANAGE_MEMBERS`, `SESSION_CANCEL`, `ATTENDANCE_VIEW_ALL`, `ATTENDANCE_VIEW_OWN`,
  `ASSESSMENT_VIEW`, `ASSESSMENT_SUBMIT`, `ASSESSMENT_GRADE`, `CATCHUP_VIEW_ALL`, `CATCHUP_VIEW_OWN`, `CATCHUP_UPDATE`,
  `PROMOTION_TEST_GRADE`, `ASSESSMENT_HISTORY_VIEW`. Confirmed.
- L4: `errorToResponse` (finance, governance and ticket routes) worded 401/403 differently from `tenancyErrorResponse`.
- `promotionXp(_outcome)` ignored its argument.

## Rule used for each unchecked permission
Wire it only where one route check does exactly what the name says, and the permission's roles can be made equal to (or
fewer than) the roles that route already allows. Never add a role to a permission. Otherwise delete it.

| Permission | Decision | Why |
|---|---|---|
| `CLASS_CREATE` | Wired: `POST /api/academic/classes`, `/admin/classes/create` | Map trimmed to centre admin (+ super admin); TEACHER and CENTER_SUPERVISOR removed |
| `CLASS_UPDATE` | Wired: `PATCH /api/academic/classes/[id]`, `POST …/schedule`, `/admin/classes/[id]/edit`, `/admin/classes/[id]/schedule` | Map trimmed to centre admin; CENTER_SUPERVISOR and TEACHER removed (the routes never let them in) |
| `CLASS_MANAGE_MEMBERS` | Wired: `POST`/`DELETE /api/academic/classes/[id]/members` | Map trimmed to centre admin; CENTER_SUPERVISOR removed (never let in) |
| `CLASS_VIEW_ALL`, `CLASS_VIEW_OWN` | Deleted | `GET /api/academic/classes` lets every role but student and parent in (finance admin and assessor too) and has no caller; wiring would add roles to the map |
| `CLASS_DELETE` | Deleted | No class delete route (classes are archived) |
| `SESSION_CANCEL` | Deleted | Cancelling is one status of the session PUT, guarded with every other edit |
| `ATTENDANCE_VIEW_ALL`, `ATTENDANCE_VIEW_OWN` | Deleted | Attendance reads are scoped per page and route by role and record; nothing asked these keys |
| `ASSESSMENT_VIEW`, `ASSESSMENT_GRADE` | Deleted | Reads go through `canReadStudent`; grading through `LESSON_GRADE` and the marking permissions |
| `ASSESSMENT_SUBMIT` | Deleted | `POST /api/v1/assessments` also lets centre admins in, who don't hold it: wiring would add a role |
| `CATCHUP_VIEW_ALL`, `CATCHUP_VIEW_OWN` | Deleted | Catch-up reads are scoped by student/session, not a permission |
| `CATCHUP_UPDATE` | Deleted | `PATCH /api/catchups/[id]` lets centre admins and tutors in (they don't hold it) and needs the staff/student split for the allowed moves anyway |
| `PROMOTION_TEST_GRADE` | Deleted | The attempts POST is staff recording a Level Test; the assessor (who held it) marks paper tests through the marking queue (`MARK_RELEASE`). Tutors keep `PROMOTION_TEST_CREATE` and Level Test edit (owner) |
| `ASSESSMENT_HISTORY_VIEW` | Deleted | Level history comes with the placement (`GET /api/v1/student-placements/[id]`), guarded by `STUDENT_PLACEMENT_VIEW` / `_VIEW_OWN` |

## Per-route roles, old vs new (anything less strict would be a bug)

| Route or page | Old (local array) | New (`lib/rbac`) | Change |
|---|---|---|---|
| `POST /api/academic/classes` | SUPER_ADMIN, CENTER_ADMIN, CENTER_SUPERVISOR | SUPER_ADMIN, CENTER_ADMIN | **Stricter**: supervisor 403. Its only screen was already admins only |
| `PATCH /api/academic/classes/[id]` | SUPER_ADMIN, CENTER_ADMIN | SUPER_ADMIN, CENTER_ADMIN | Same |
| `POST /api/academic/classes/[id]/members` | SUPER_ADMIN, CENTER_ADMIN | same | Same |
| `DELETE /api/academic/classes/[id]/members` | SUPER_ADMIN, CENTER_ADMIN | same | Same |
| `POST /api/academic/classes/[id]/schedule` | SUPER_ADMIN, CENTER_ADMIN | same | Same |
| `GET /api/academic/classes/[id]/schedule` | any signed-in role in the centre | staff only (STUDENT, PARENT 403), like `GET /api/academic/classes` | **Stricter** (review); no caller |
| `/admin/classes/create` | SUPER_ADMIN, CENTER_ADMIN | same (`CLASS_CREATE`) | Same |
| `/admin/classes/[id]/edit` | SUPER_ADMIN, CENTER_ADMIN | same (`CLASS_UPDATE`) | Same |
| `/admin/classes/[id]/schedule` | SUPER_ADMIN, CENTER_ADMIN | same (`CLASS_UPDATE`) | Same |
| `GET /api/v1/student-goals/[id]` | `requireAuth` (any signed-in) + `canReadStudent` | `auth()` + `canReadStudent` | Same; replies byte-identical |
| `PATCH /api/v1/student-goals/[id]` | `requireAuth` + SA, CA, CS, TEACHER, STUDENT + `canReadStudent` | `auth()` + same array | Same |
| Refunds reject, approvals approve/reject | unchanged guards | unchanged; `parseRequestBody` from `route-helpers` | Same |
| `errorToResponse` users (finance, governance, tickets) | 401/403 | 401/403 | Same codes; wording now `Unauthorized` / `Forbidden` / `centreId cannot be provided in request body` |

Finance admin access is unchanged (no finance permission touched). Tutors keep `PROMOTION_TEST_CREATE` and handing out
prizes (`REWARD_REDEMPTION_DECIDE`); they still don't set prizes.

## Tests (`tests/api/guard-stack.test.ts`)
- neg: every role outside a class route's list gets 403 on each of the five class routes (7 roles × 5 routes); signed out → 401
- neg: a supervisor's `POST /api/academic/classes` → 403 (stricter)
- pos: centre admin and super admin pass every class guard
- pos/edge: every key in `Permissions` is checked somewhere in app/lib/components (a new unchecked key fails the build)
- edge: `api-middleware`/`api-utils` gone and imported nowhere; the dead helpers aren't exported
- edge: `errorToResponse` with `SECURITY_VIOLATION` → 403 with the tenancy wording; anything else 500 without internals
- existing: parent PATCH on `student-goals/[id]` → 403, outsider 404 (`tests/api/student-read-owner.test.ts`)

## Follow-up (not in this PR: one route family per PR)
About 30 routes still carry their own role array. Candidates, each its own slice, adding a permission only with the
route's exact current roles: catch-ups (`PATCH /api/catchups/[id]`), subject assessments (`POST /api/v1/assessments`),
Level Test attempts POST, session PUT and students, `GET /api/academic/classes` (or delete it: no caller), help staff
roles.
