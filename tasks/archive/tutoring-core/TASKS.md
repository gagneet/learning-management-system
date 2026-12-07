# Tutoring core — requirements and tasks

Source: [docs/research/australian-tutoring-platform-requirements.md](../../../docs/research/australian-tutoring-platform-requirements.md)
(P0 table and build order) plus the product decisions recorded at its end.

Every task follows TDD: the listed tests are written first and must fail, then the
implementation makes them pass. Every file in a task carries a `@featuretrace` marker
(tag in brackets); every new shared function is checked with `repolens lens similar`
before it is written. Status: `todo` → `tests` (failing tests committed) → `done`.

| ID | Requirement | Tag | Status |
|---|---|---|---|
| TC-0 | Repair the E2E suite: shared hydration-safe login (`tests/helpers/login.ts`), stale selectors | — | done (theme toggle test passes once #55 merges) |
| TC-1 | Configurable group size, hard cap 25, warn above 6 | `tutoring-capacity` | done |
| TC-2 | Level labels: Year level for parents, assessment age + Year level for staff | `tutoring-levels` | done (parents); students: open question |
| TC-3 | Presence heartbeat client + active time | `tutoring-presence` | done |
| TC-4 | Unified work record (append-only `ActivityLog`) | `tutoring-work-record` | done (paper/plan events wired in TC-5/TC-8) |
| TC-5 | Per-student session plan (TUTOR_LED / COMPUTER / WRITTEN) | `tutoring-plan` | done (computer blocks link the level lesson's first exercise) |
| TC-L | Remove legacy schema/routes; exercises on level lessons, courses an add-on | `exercise-ownership` | done |
| TC-6 | Student workspace ("my session") | `tutoring-workspace` | done (paper upload arrives with TC-8) |
| TC-7 | Tutor console: all students, need-sorted, focus on one | `tutoring-console` | done (paper uploads join focus with TC-8) |
| TC-8 | Paper work: upload, QR, mark as the student's work | `tutoring-paper` | done (WORK_PHOTOS consent gate arrives with TC-9) |
| TC-9 | Consent ledger + recording gate | `tutoring-consent` | done (WORK_PHOTOS also gates TC-8 uploads) |
| TC-10 | Audit coverage for every TC action | `tutoring-audit` | done (enforced by tests/api/audit-coverage.test.ts) |

---

## TC-0 E2E suite repair

Root cause of most login failures: the specs click "Sign In" before the page hydrates, so NextAuth rejects
the submit with `MissingCSRF`. `tests/helpers/login.ts` waits for network idle and retries once. All specs
move to it; then stale selectors are fixed. Baseline 2026-12-01: master 325 pass / 108 fail.

## TC-1 Configurable group size

**Rules**
- Centre settings (`Center.settings.tutoring`): `defaultGroupSize` (default 5), `maxGroupSize`
  (default 25), `lessonMinutes` (default 60). `maxGroupSize` may never exceed the platform
  ceiling **25** (`GROUP_SIZE_CEILING`).
- `Session.maxStudents Int?` overrides the centre default for that session; `ClassCohort.maxCapacity`
  is validated against the same ceiling.
- Effective capacity = session override ?? centre default, clamped to 1..centre max.
- Every write that adds students to a session enforces capacity atomically:
  `POST /api/academic/sessions/[sessionId]/students` and `POST /api/academic/sessions/manage`.
  Over capacity → 409 with the capacity in the message.
- Setting a capacity above **6** is allowed but the response carries
  `warnings: ["GROUP_ABOVE_EFFECTIVE_SIZE"]`, and the admin UI shows the warning text.
- Only CENTER_ADMIN / SUPER_ADMIN can change centre settings; the change is audit-logged.

**Tests (written first)**
- `tests/api/tutoring-capacity.test.ts` — pure rules: defaults, clamp to 25, override, warning at 7, not at 6, invalid input rejected.
- `tests/api/tutoring-capacity-routes.test.ts` — enrolment route returns 409 at capacity; manage route rejects a create with too many students; settings route rejects >25, warns >6, forbids TEACHER, audits.

## TC-2 Level labels by audience

**Rules**
- `levelLabel(age, audience)`: `PARENT` (and `STUDENT`) → Australian Year level only
  (`"Year 3"`, `"Foundation"`); `STAFF` → `"8.3 · Year 3"`. Missing Year level → `"Year level pending"` for
  parents (never the age).
- Parent pages never render `displayLabel` (assessment age).
- Lessons and promotion tests stay authored per assessment-age level (unchanged).

**Tests**
- `tests/api/tutoring-levels.test.ts` — label per audience, missing Year level, role → audience mapping.
- `tests/tutoring-parent-levels.spec.ts` (Playwright) — parent assessment page shows "Year", and no `\d+\.\d+` age label.

## TC-3 Presence heartbeat and active time

**Rules**
- Student workspace posts `JOIN` on open, `HEARTBEAT` every 30 s while visible and focused,
  `LEAVE` on close (`sendBeacon`). Hidden tab → no heartbeats (idle).
- Server: existing 120 s gap rule; idle ≥ 120 s is not counted.
**Tests**: `tests/api/presence.test.ts` (extend); `tests/api/tutoring-presence-client.test.ts` (scheduler logic, pure).

## TC-4 Unified work record

**Rules**: one helper `recordWork()` writes `ActivityLog` rows (append-only, client UUID for
dedupe) for EXERCISE_START/SUBMIT, PAPER_UPLOAD, PAPER_MARKED, TUTOR_NOTE, HELP_REQUESTED,
PLAN_ACTIVITY_STARTED/COMPLETED. Never updated or deleted by app code.
**Tests**: `tests/api/tutoring-work-record.test.ts`.

## TC-5 Per-student session plan

**Fixed defect (found by `repolens analyze`)**: the old planner posted to `/api/sessions/create` without
`provider` (always 400) and its whole-class activity blocks were discarded. Replaced by `PlanSessionForm`
→ `POST /api/academic/sessions/manage`; the old form and both `sessions/create` routes are deleted.

**Rules**: `SessionPlanItem` (enrollmentId, order, kind TUTOR_LED|COMPUTER|WRITTEN, title,
exerciseId?, ageLessonId?, status TODO|IN_PROGRESS|DONE|SKIPPED, startedAt, completedAt).
Pre-filled from the student's next age-level lessons; tutor can reorder/edit. Plan items are
organised by the student's current assessment-age level and subject.
**Tests**: `tests/api/tutoring-plan.test.ts` (generation, staggering so TUTOR_LED items don't
collide across students, transitions).

## TC-6 Student workspace

**Rules**: `/dashboard/student/session/[sessionId]` shows only the signed-in student's plan,
current item, exercise player, "I need help", paper-upload prompt for WRITTEN items. Another
student's enrolment → 404.
**Tests**: route/page access unit tests + `tests/tutoring-workspace.spec.ts`.

## TC-7 Tutor console with focus mode

**Rules**: grid of every enrolled student (works for 1–25), tile = current item, time on item,
active time, help status, minutes since tutor visit; sorted by need
(help URGENT/HIGH > idle > stuck > on track > done). Focus mode opens one student's plan,
work record, paper uploads and mark-now actions; opening focus is recorded (tutor visit).
**Tests**: `tests/api/tutoring-console.test.ts` (need ranking, idle/stuck derivation, visit
tracking) + `tests/tutoring-console.spec.ts`.

## TC-8 Paper work

**Rules**: local disk storage under `UPLOAD_DIR` (centre-scoped keys, never public, served via an
authorised route); images ≤ 10 MB, JPEG/PNG/WebP/PDF by magic bytes; QR id
`AE-{studentId}-{exerciseId|none}-{sessionId}` resolves the student; tutor marks with score +
feedback; counts in the student's work record and marking queue.
**Tests**: `tests/api/tutoring-paper.test.ts` (validation, QR parse, tenancy, marking) +
`tests/tutoring-paper.spec.ts`.

## TC-9 Consent ledger and recording gate

**Rules**: `GuardianConsent` (studentId, guardianId, kind RECORDING|WORK_PHOTOS, granted,
policyVersion, recordedAt, withdrawnAt). Starting a recording for a session with any enrolled
student lacking active RECORDING consent → 409 listing them. Photos of paper work require
WORK_PHOTOS consent. Every consent change audited.
**Tests**: `tests/api/tutoring-consent.test.ts`.

## TC-10 Audit coverage

Every state-changing route above calls `lib/audit.ts`; tests assert the audit call
(resource type, before/after).
