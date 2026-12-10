<!-- produced by repolens 0.3.0 caa2bc821d20 source 8cf541b77cd0 extras sqlglot,tree-sitter -->
# Feature group: exercises

A feature group is a route area named by its first path segment, not a business feature. Rename it and write its purpose; the facts below are what the source shows.

> The analysis was incomplete, so this page may miss evidence. See index.md.

```mermaid
mindmap
  root(("exercises"))
    m1["API"]
      m2["POST /api/v1/exercises/#123;id#125;/start"]
      m3["GET /api/v1/exercises/#123;id#125;"]
      m4["POST /api/v1/exercises/#123;id#125;/check"]
      m5["POST /api/v1/exercises/#123;id#125;/submit"]
    m6["Code: router"]
      m7["app/api/v1/exercises/#91;id#93;/check/route.ts"]
      m8["app/api/v1/exercises/#91;id#93;/route.ts"]
      m9["app/api/v1/exercises/#91;id#93;/start/route.ts"]
      m10["app/api/v1/exercises/#91;id#93;/submit/route.ts"]
    m11["Code: service"]
      m12["lib/tutoring/work-record.ts"]
    m13["Code: model"]
      m14["prisma/migrations/20260412232000_baseline_existing_schema/migration.sql"]
      m15["prisma/migrations/20261201040000_work_record/migration.sql"]
      m16["prisma/migrations/20261201050000_session_plan/migration.sql"]
      m17["prisma/migrations/20261201060000_remove_legacy_level_exercises/migration.sql"]
      m18["prisma/migrations/20261208120000_enrollment_ended/migration.sql"]
      m19["prisma/migrations/20261208140000_session_wrap_up/migration.sql"]
      m20["prisma/migrations/20261208160000_plan_item_carry_over/migration.sql"]
      m21["prisma/migrations/20261208170000_attempt_first_try/migration.sql"]
      m22["prisma/migrations/20261209160000_skill_checks/migration.sql"]
      m23["prisma/schema.prisma"]
    m24["Code: frontend"]
      m25["components/exercises/ExercisePlayer.tsx"]
    m26["Stores"]
      m27["StudentSessionEnrollment (PostgreSQL table)"]
      m28["ActivityLog (PostgreSQL table)"]
      m29["Exercise (PostgreSQL table)"]
      m30["HomeworkAssignment (PostgreSQL table)"]
      m31["ExerciseAttempt (PostgreSQL table)"]
      m32["SessionPlanItem (PostgreSQL table)"]
      m33["HomeworkExercise (PostgreSQL table)"]
    m34["Gaps"]
      m35["API_HANDLER_WITHOUT_STATIC_CALLER app/api/v1/exercises/#91;id#93;/route.ts"]
```

## Endpoints

| Method | Path | Handler | Callers | Stores | Resolution |
|---|---|---|---|---|---|
| POST | `/api/v1/exercises/{id}/start` | app/api/v1/exercises/[id]/start/route.ts:14 | components/exercises/ExercisePlayer.tsx:153 | ActivityLog, Exercise, ExerciseAttempt, HomeworkAssignment, SessionPlanItem, StudentSessionEnrollment | exact |
| GET | `/api/v1/exercises/{id}` | app/api/v1/exercises/[id]/route.ts:12 | none found | Exercise | exact |
| POST | `/api/v1/exercises/{id}/check` | app/api/v1/exercises/[id]/check/route.ts:26 | components/exercises/ExercisePlayer.tsx:216 | ExerciseAttempt | exact |
| POST | `/api/v1/exercises/{id}/submit` | app/api/v1/exercises/[id]/submit/route.ts:14 | components/exercises/ExercisePlayer.tsx:180 | ActivityLog, ExerciseAttempt, HomeworkAssignment, HomeworkExercise, SessionPlanItem, StudentSessionEnrollment | exact |

## Pages

None found.

## Files by layer

| File | Layer |
|---|---|
| app/api/v1/exercises/[id]/check/route.ts | router |
| app/api/v1/exercises/[id]/route.ts | router |
| app/api/v1/exercises/[id]/start/route.ts | router |
| app/api/v1/exercises/[id]/submit/route.ts | router |
| components/exercises/ExercisePlayer.tsx | frontend |
| lib/tutoring/work-record.ts | service |
| prisma/migrations/20260412232000_baseline_existing_schema/migration.sql | model |
| prisma/migrations/20261201040000_work_record/migration.sql | model |
| prisma/migrations/20261201050000_session_plan/migration.sql | model |
| prisma/migrations/20261201060000_remove_legacy_level_exercises/migration.sql | model |
| prisma/migrations/20261208120000_enrollment_ended/migration.sql | model |
| prisma/migrations/20261208140000_session_wrap_up/migration.sql | model |
| prisma/migrations/20261208160000_plan_item_carry_over/migration.sql | model |
| prisma/migrations/20261208170000_attempt_first_try/migration.sql | model |
| prisma/migrations/20261209160000_skill_checks/migration.sql | model |
| prisma/schema.prisma | model |

## Gaps

| Code | Severity | Evidence | Message |
|---|---|---|---|
| API_HANDLER_WITHOUT_STATIC_CALLER | info | app/api/v1/exercises/[id]/route.ts | No static frontend caller was found for GET /api/v1/exercises/{dynamic}. |

## Debugging plan

These are static trace candidates. Repository Lens adds no logger, span, dependency or build hook to the application.

Start with `repolens analyze --query exercises`. If you add runtime telemetry, carry one trace or request id across the client, handler and store boundaries; record route templates, status, duration and error class, and exclude bodies, authorization headers, cookies and secrets.

| Request | Direction | Static chain | First check | Resolution |
|---|---|---|---|---|
| `POST /api/v1/exercises/{id}/start` | feature endpoint | components/exercises/ExercisePlayer.tsx:153 → POST /api/v1/exercises/{id}/start → app/api/v1/exercises/[id]/start/route.ts:14 → ActivityLog → Exercise → ExerciseAttempt → HomeworkAssignment → SessionPlanItem → StudentSessionEnrollment | the client and handler locations, then each store boundary | exact |
| `GET /api/v1/exercises/{id}` | feature endpoint | no static caller found → GET /api/v1/exercises/{id} → app/api/v1/exercises/[id]/route.ts:12 → Exercise | the client and handler locations, then each store boundary | exact |
| `POST /api/v1/exercises/{id}/check` | feature endpoint | components/exercises/ExercisePlayer.tsx:216 → POST /api/v1/exercises/{id}/check → app/api/v1/exercises/[id]/check/route.ts:26 → ExerciseAttempt | the client and handler locations, then each store boundary | exact |
| `POST /api/v1/exercises/{id}/submit` | feature endpoint | components/exercises/ExercisePlayer.tsx:180 → POST /api/v1/exercises/{id}/submit → app/api/v1/exercises/[id]/submit/route.ts:14 → ActivityLog → ExerciseAttempt → HomeworkAssignment → HomeworkExercise → SessionPlanItem → StudentSessionEnrollment | the client and handler locations, then each store boundary | exact |

## Not known from the source

- Business purpose and rules: the source shows what the code touches, not why.
- Authorization: middleware, guards and server-action checks are not modelled.
- Request and response shapes the source does not declare as models.
- Runtime behaviour: which branches run, feature flags, environment configuration.
