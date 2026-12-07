# Tutoring core — technical guide

The in-centre and online tutoring core, built task by task from [tasks/archive/tutoring-core/TASKS.md](../../tasks/archive/tutoring-core/TASKS.md).
Research and the product decisions behind it: [docs/research](../research/README.md).

## How to work on it

1. Read the feature tour first: `docs/featuretrace/<tag>_tour.md`
   (regenerate: `.venv-repolens/bin/repolens featuretrace map <tag> --format all --out docs/featuretrace/`).
2. Before writing a helper, check for an owner: `repolens lens similar --like "<what it does>"` and
   [canonical_owners.yaml](../repolens/canonical_owners.yaml).
3. Write the failing test, then the code. Jest: `npx jest tests/api/tutoring-*`. E2E:
   `npx playwright test tests/tutoring-*.spec.ts` (log in with `tests/helpers/login.ts`).
4. Before committing: `repolens featuretrace audit <tag> --strict`, `repolens owners --check`, `repolens lens`
   (commits `.repolens/function_lens_digest.json`), and `repolens docs generate --out docs/tech/generated`.

Generated references: [OpenAPI](../tech/generated/openapi.json), [schema ER](../tech/generated/schema.md),
[architecture](../tech/generated/architecture.md), [debugging map](../tech/generated/debugging.md),
[feature pages](../tech/generated/features/).

## TC-1 Group size

| Piece | Where |
|---|---|
| Rules (ceiling 25, warn > 6, defaults, validation) | `lib/tutoring/capacity.ts` |
| Seat reservation for existing sessions | `lib/tutoring/session-capacity.ts` → `reserveSessionSeats(tx, …)` |
| Centre settings API | `GET/PUT /api/academic/centre-settings` (`Center.settings.tutoring`) |
| Settings page | `/admin/settings` (permission `centre:settings:manage`: CENTER_ADMIN, SUPER_ADMIN) |
| Database guard | `Session.maxStudents`, CHECK 1–25 on `Session.maxStudents`, `ClassCohort.maxCapacity`, `SessionTemplate.maxCapacity` (migration `20261201030000_tutoring_group_size`) |

Effective capacity of a session = `Session.maxStudents ?? centre defaultGroupSize`, clamped to the centre's
`maxGroupSize` (never above 25). Adding a student takes `pg_advisory_xact_lock(hashtext('session-seats:<id>'))`
inside the enrolment transaction, counts enrolments, and refuses with **409** when full. Creating a session with
students (`POST /api/academic/sessions/manage`) checks the list against capacity and returns
`warnings: ["GROUP_ABOVE_EFFECTIVE_SIZE"]` above 6. Every class/cohort route validates capacity with
`parseGroupSizeInput` (missing → centre default).

**Debugging**: a 409 "Session is full: capacity N" names the effective capacity; check
`Center.settings->'tutoring'` and `Session."maxStudents"`. A Postgres error naming `*_range` means a write
bypassed the rules (the CHECK constraint caught it).

## TC-2 Level labels

| Piece | Where |
|---|---|
| Label rules | `lib/tutoring/levels.ts` → `levelLabel(age, "FAMILY" \| "STAFF")`, `yearLevelRange` |
| Parent page | `app/dashboard/parent/assessment/page.tsx` converts every level on the server |

Families get Year levels only (`AssessmentAge.australianYear`; missing → "Year level pending"); staff get
`8.3 · Year 3`. The parent page never serialises `displayLabel`, `ageYear` or `ageMonth` to the browser;
`tests/tutoring-levels.spec.ts` fails if any assessment age appears in the page or its props.
Lessons and promotion tests remain authored per assessment-age level (`AgeAssessmentLesson`, `AgePromotionTest`).

## TC-3 Presence and active time

| Piece | Where |
|---|---|
| Which event to send | `lib/tutoring/presence.ts` → `presenceEvent(signal, visible)` |
| Reporter | `components/tutoring/PresenceReporter.tsx`, mounted by `app/dashboard/student/layout.tsx` when the student has a LIVE enrolment |
| Server | `POST /api/academic/sessions/presence` (unchanged) |

JOIN on open, HEARTBEAT every 30 s while the tab is visible, DISCONNECT when hidden, RECONNECT when shown again,
LEAVE on close (`sendBeacon`). The server adds the gap between consecutive HEARTBEATs only when it is under
120 s, so time in a hidden tab or after a dropped connection is never counted.

**Debugging**: `SessionPresenceLog` holds every event per enrolment; `StudentSessionEnrollment.activeMs` stays 0
if only JOIN rows appear (the tab was hidden, or heartbeats are blocked).

## TC-4 Work record

| Piece | Where |
|---|---|
| Writer (only one) | `lib/tutoring/work-record.ts` → `recordWork(db, {enrollmentId, type, activityId?, details?, clientEventId?})` |
| Table | `ActivityLog` (+ `clientEventId`, unique per enrolment; index `enrollmentId, timestamp`) |
| Append-only | trigger `ActivityLog_no_update` (migration `20261201040000_work_record`); DELETE only via enrolment cascade |
| Wired | exercise start/submit (in a session), help requests, tutor notes on an enrolment |

Event types (`WORK_EVENTS`): EXERCISE_START, EXERCISE_SUBMIT, PAPER_UPLOAD, PAPER_MARKED, TUTOR_NOTE, HELP_REQUESTED,
PLAN_ACTIVITY_STARTED, PLAN_ACTIVITY_COMPLETED. Student and centre always come from the enrolment row. Tutor note
text is never copied in; the row points at the `TutorNote`, which keeps its visibility rules. Exercise submit records
inside the grading transaction, so a failed record rolls the submit back.

**Debugging**: `SELECT "activityType", "activityId", details, timestamp FROM "ActivityLog" WHERE "enrollmentId" = '…'
ORDER BY timestamp;` is the full story of one student's session. "ActivityLog is append-only" in a log means code
tried to UPDATE a row; write a new event instead.

## TC-5 Per-student session plan

| Piece | Where |
|---|---|
| Rules | `lib/tutoring/plan.ts`: `buildStudentPlan`, `tutorSlotMinutes` (≤ 20 min, lesson ÷ group), `planWarnings` (< 5 min), `canTransition` |
| Generation | `lib/tutoring/session-plan.ts` → `generateSessionPlans(tx, …)`: placement (chosen subject, else most recent) → centre-resolved `AgeAssessmentLesson` |
| Create | `POST /api/academic/sessions/manage`: `startLocal` (centre time) or `startTime`, `lessonMinutes`, `studentEnrollments[{studentId, subject?}]`; session, enrolments and plans in one transaction |
| Change | `PATCH /api/academic/plan-items/[id]`: `status`, `title`, `kind`, `plannedMinutes`, `move: up/down` |
| UI | `/dashboard/tutor/planner` (`PlanSessionForm`), `/dashboard/tutor/sessions/[id]` (`PlanEditor`) |
| Table | `SessionPlanItem` (migration `20261201050000_session_plan`, replaces `StudentSessionActivity`) |

Student *i* of *n* is with the tutor from minute *i × slot*, so tutor-led blocks never overlap; computer practice
comes before and written work after. Students may only start/finish their own COMPUTER and WRITTEN items while the
session is LIVE; the tutor (or centre staff) can do everything, and their changes are audited. Starting or finishing
an item writes PLAN_ACTIVITY_STARTED/COMPLETED to the work record; starting/submitting the item's exercise moves it
to IN_PROGRESS/DONE. Status changes are conditional on the status read (409 on a race).

**Debugging**: `SELECT e."studentId", i.* FROM "SessionPlanItem" i JOIN "StudentSessionEnrollment" e ON e.id = i."enrollmentId"
WHERE e."sessionId" = '…' ORDER BY e.id, i."order";`. Items with `ageLessonId` NULL mean the student has no active
placement, or no lesson exists for their level/subject/lesson number.

## TC-6 Student workspace

- `/dashboard/student/session/[sessionId]` is the student's own session. `loadStudentWorkspace` (lib/tutoring/workspace.ts)
  looks the enrolment up by session **and** the signed-in student **and** their centre, so any other enrolment is a 404.
- "Now" is `currentPlanItem`: the item in progress, else the first still to do. COMPUTER items with an active exercise
  link to the player with `?enrollment=`, so starting/submitting advances the plan (TC-4/TC-5). The student can mark
  their own COMPUTER/WRITTEN items started/finished while the session is LIVE; TUTOR_LED items are the tutor's.
- "I need help" posts to `/api/v1/help-requests` (one open request per student per session; a message is optional).
- Entry points: the student dashboard's upcoming sessions and "See my plan / Open my session" on My sessions. The
  exercise player leads back to "My session" when opened from it.
- Debugging: a 404 for a student who should see the session means the enrolment's `centreId` differs from the
  student's centre, or they aren't enrolled. Buttons disabled → the session isn't LIVE.

## TC-7 Tutor console

- `/dashboard/tutor/sessions/[id]/live` replaces the old live dashboard. `canRunConsole` lets in the session's tutor,
  that centre's admin/supervisor, and SUPER_ADMIN; everyone else gets a 404.
- Each tile's state comes from `studentState` (lib/tutoring/console.ts):
  - **help**: an open URGENT/HIGH help request;
  - **idle**: computer work in progress with no heartbeat for 2 min, or the student's own item not started 3 min after it was due (waiting for the tutor never counts);
  - **stuck**: an item running 50% over its planned time, or an open MEDIUM/LOW request;
  - **on track** and **done** otherwise.
- `sortByNeed` puts help first (URGENT before HIGH), then idle, stuck, on track and done; within a state, the student the tutor visited longest ago (or never) comes first.
- Opening a tile POSTs `/api/academic/sessions/[id]/visits`, which writes a `TUTOR_VISIT` work event. That event drives "visited N min ago".
- Focus mode shows the plan editor, the help steps (On my way / Helping now / Helped + reply, with a link to the request's detail page), a staff-only note (tutor-notes POST) and the last 20 work events.
- The page refreshes every 15 s while the session is LIVE. Start and End use the session PUT, which enforces transitions and writes an audit entry.

## TC-8 Paper work

- `PaperWork` holds one photo or scan per upload, linked to the enrolment (and so to the student, session and centre), and optionally to a plan item and exercise.
- Files are stored on local disk under `UPLOAD_DIR/paper/{centreId}/{uuid}.{ext}` (default `./uploads`, git-ignored, untouched by the deploy and rollback scripts). They are never public: `GET /api/academic/paper-work/[id]/file` serves them with `Cache-Control: private, no-store` to the session's staff, the student and their parent only (`paperActor`). Anyone else gets a 404.
- `POST /api/academic/paper-work` takes multipart `file` plus `enrollmentId` or `tag`, and optionally `planItemId`.
  - Size limit 10 MB: the check is `MAX_PAPER_BYTES`, and `next.config.ts` raises `proxyClientMaxBodySize` to 11 MB.
  - JPEG, PNG, WebP or PDF, decided from the file's first bytes and never the name.
  - Staff can upload at any time; a student only for their own enrolment while the session is LIVE.
  - Writes a `PAPER_UPLOAD` work event and an audit entry.
- Tags: `AE-{studentId}-{exerciseId|none}-{sessionId}`, printed as text and a QR code on `/dashboard/tutor/sessions/[id]/labels`. Scanners act as keyboards, so the "upload by code" form on that page needs no camera library.
- Marking: `PATCH /api/academic/paper-work/[id]` takes `{score, maxScore, feedback?}` (staff only) and writes a `PAPER_MARKED` work event plus an audit entry with before and after values.
- Where it appears: the student workspace (WRITTEN item, "Send my photo"), console focus (list, mark, upload) and the marking queue ("Paper work to mark").
- Debugging: a 413 means over 10 MB; a 415 means the bytes aren't an accepted type (often a HEIC photo from an iPhone, so set the camera to "Most Compatible"); a 404 on upload means the user isn't staff for that session, or the tag's student isn't in that session.

## TC-9 Consent and the recording gate

- `GuardianConsent` keeps one row per decision (student, guardian, kind RECORDING or WORK_PHOTOS, granted, policyVersion, recordedAt, withdrawnAt, and recordedById when staff entered a paper form).
- A consent is **in force** when it is granted, not withdrawn and on the current `CONSENT_POLICY_VERSION`. That rule lives in `activeConsentWhere`, `lib/tutoring/consent.ts`. Bumping the version makes every parent consent again.
- `POST /api/v1/consents {studentId, kind, granted}`:
  - a parent can change only their own child;
  - centre staff can enter a signed form, recorded against the child's parent with `recordedById` set to the staff member;
  - withdrawing sets `withdrawnAt` on the consent in force and adds a `granted:false` row;
  - every change is audited;
  - the centre comes from the student; a `centreId` in the body is rejected.
- `GET /api/v1/consents` (parent) returns the current state per child. The UI is `/dashboard/parent/permissions`, reached from the Permissions card.
- Recording gate (`recordingBlockers`):
  - `POST /api/sessions/[id]/video/create` returns 409 with `missingConsent: [{id, name}]` when recording is explicitly requested. By default it creates the room with recording off and reports who blocked it.
  - The video token route and the tutor video page give the tutor recording rights only when no enrolled student blocks it. This is re-checked on every join, so a student added later turns recording off.
  - The video page shows the tutor which students are missing consent.
- Photo gate: `POST /api/academic/paper-work` returns 409 without WORK_PHOTOS consent for that student, telling the tutor to mark by hand and the student to hand in their paper.
- Seed: student1–3's parents have given both consents; Sophia (student4) has none, so both states can be shown. **Production has no consents until parents give them** (or a reseed).

## TC-10 Audit coverage

- Every POST/PUT/PATCH/DELETE route under `app/api/{academic,v1,sessions,catchups,tickets}` writes an `AuditEvent` through `lib/audit.ts`. `tests/api/audit-coverage.test.ts` scans the routes and fails on any new write route without an audit call.
- Exemptions are listed in that test, each with a reason:
  - presence heartbeats (`SessionPresenceLog`);
  - a student's own exercise start and submit (kept in the append-only work record);
  - `sessions/[id]` (it forwards to the audited academic session PUT).
- Entries record who acted, the resource, the record's own centre and small before/after values. They never include note text, answers, answer keys, descriptions or goal text; a `…Changed` flag records that those changed.

## TC-L Legacy removal and exercises on the level curriculum

- **Exercises** belong to a level lesson (`Exercise.ageLessonId`) or to a course lesson (`lessonId`, the optional
  course add-on). `AgeAssessmentLesson.exerciseIds` was replaced by that relation. Who may use an exercise is
  decided only in `lib/exercises.ts`: `canUseExercise` (code) and `usableExerciseWhere` (queries). Platform
  exercises are open to every centre, centre ones to that centre, and an exercise with no owner to SUPER_ADMIN only.
- **Linking** exercises to a level lesson goes through `setLessonExercises`, which moves an exercise only within its
  owner scope (a platform exercise is never pulled into one centre's lesson).
- **Homework** `courseId` is optional; assigned exercises must pass `usableExerciseWhere(student's centre)`.
- **Removed**: chat, whiteboard state, old physical uploads and reviews, content assignments, `SessionAttendance`
  (reads now use `AttendanceRecord`), ticket attachments, `VideoRecording` and the recording route, the
  `FinancialTransaction` ledger and its pages/routes, the deprecated `Session` provider fields, caller-less API
  routes, placeholder pages, action cards that only redirected, and every `next.config.ts` redirect.
- **Kept**: courses (add-on), the Daily.co room (`videoRoomId`/`videoRoomUrl`), `Session.recordingUrl` (TC-9 gates
  it behind consent), `Progress` (course lesson completion), gamification (pending the research decision).
- **Debugging**: an exercise 403/404 for a student usually means its level lesson belongs to another centre; check
  `exerciseOwnerCentre(...)`. Seed exercises come from `prisma/seed-level-exercises.ts`.
- Prisma does not flag unknown keys in **nested** selects/includes, so grep for removed fields after a schema change.

## Known limits

- repolens lens computes guards for Python only, so TypeScript routes show "0 guarded".
- SQLGlot cannot parse `NULLS NOT DISTINCT`, so `docs generate` reports the analysis as incomplete.
