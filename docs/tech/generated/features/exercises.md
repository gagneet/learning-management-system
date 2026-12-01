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
      m4["POST /api/v1/exercises/#123;id#125;/submit"]
    m5["Code: router"]
      m6["app/api/v1/exercises/#91;id#93;/route.ts"]
      m7["app/api/v1/exercises/#91;id#93;/start/route.ts"]
      m8["app/api/v1/exercises/#91;id#93;/submit/route.ts"]
    m9["Code: service"]
      m10["lib/gamification-utils.ts"]
      m11["lib/tutoring/work-record.ts"]
    m12["Code: model"]
      m13["prisma/migrations/20260412232000_baseline_existing_schema/migration.sql"]
      m14["prisma/migrations/20261201040000_work_record/migration.sql"]
      m15["prisma/migrations/20261201050000_session_plan/migration.sql"]
      m16["prisma/schema.prisma"]
    m17["Code: frontend"]
      m18["components/exercises/ExercisePlayer.tsx"]
    m19["Stores"]
      m20["StudentSessionEnrollment (PostgreSQL table)"]
      m21["ActivityLog (PostgreSQL table)"]
      m22["Exercise (PostgreSQL table)"]
      m23["HomeworkAssignment (PostgreSQL table)"]
      m24["ExerciseAttempt (PostgreSQL table)"]
      m25["SessionPlanItem (PostgreSQL table)"]
      m26["XPTransaction (PostgreSQL table)"]
      m27["GamificationProfile (PostgreSQL table)"]
      m28["HomeworkExercise (PostgreSQL table)"]
    m29["Gaps"]
      m30["API_HANDLER_WITHOUT_STATIC_CALLER app/api/v1/exercises/#91;id#93;/route.ts"]
```

## Endpoints

| Method | Path | Handler | Callers | Stores | Resolution |
|---|---|---|---|---|---|
| POST | `/api/v1/exercises/{id}/start` | app/api/v1/exercises/[id]/start/route.ts:13 | components/exercises/ExercisePlayer.tsx:66 | ActivityLog, Exercise, ExerciseAttempt, HomeworkAssignment, SessionPlanItem, StudentSessionEnrollment | exact |
| GET | `/api/v1/exercises/{id}` | app/api/v1/exercises/[id]/route.ts:7 | none found | Exercise | exact |
| POST | `/api/v1/exercises/{id}/submit` | app/api/v1/exercises/[id]/submit/route.ts:15 | components/exercises/ExercisePlayer.tsx:92 | ActivityLog, ExerciseAttempt, GamificationProfile, HomeworkAssignment, HomeworkExercise, SessionPlanItem, StudentSessionEnrollment, XPTransaction | exact |

## Pages

None found.

## Files by layer

| File | Layer |
|---|---|
| app/api/v1/exercises/[id]/route.ts | router |
| app/api/v1/exercises/[id]/start/route.ts | router |
| app/api/v1/exercises/[id]/submit/route.ts | router |
| components/exercises/ExercisePlayer.tsx | frontend |
| lib/gamification-utils.ts | service |
| lib/tutoring/work-record.ts | service |
| prisma/migrations/20260412232000_baseline_existing_schema/migration.sql | model |
| prisma/migrations/20261201040000_work_record/migration.sql | model |
| prisma/migrations/20261201050000_session_plan/migration.sql | model |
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
| `POST /api/v1/exercises/{id}/start` | feature endpoint | components/exercises/ExercisePlayer.tsx:66 → POST /api/v1/exercises/{id}/start → app/api/v1/exercises/[id]/start/route.ts:13 → ActivityLog → Exercise → ExerciseAttempt → HomeworkAssignment → SessionPlanItem → StudentSessionEnrollment | the client and handler locations, then each store boundary | exact |
| `GET /api/v1/exercises/{id}` | feature endpoint | no static caller found → GET /api/v1/exercises/{id} → app/api/v1/exercises/[id]/route.ts:7 → Exercise | the client and handler locations, then each store boundary | exact |
| `POST /api/v1/exercises/{id}/submit` | feature endpoint | components/exercises/ExercisePlayer.tsx:92 → POST /api/v1/exercises/{id}/submit → app/api/v1/exercises/[id]/submit/route.ts:15 → ActivityLog → ExerciseAttempt → GamificationProfile → HomeworkAssignment → HomeworkExercise → SessionPlanItem → StudentSessionEnrollment → XPTransaction | the client and handler locations, then each store boundary | exact |

## Not known from the source

- Business purpose and rules: the source shows what the code touches, not why.
- Authorization: middleware, guards and server-action checks are not modelled.
- Request and response shapes the source does not declare as models.
- Runtime behaviour: which branches run, feature flags, environment configuration.
