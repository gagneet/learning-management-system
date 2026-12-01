<!-- produced by repolens 0.3.0 caa2bc821d20 source 8cf541b77cd0 extras sqlglot,tree-sitter -->
# Feature group: students

A feature group is a route area named by its first path segment, not a business feature. Rename it and write its purpose; the facts below are what the source shows.

> The analysis was incomplete, so this page may miss evidence. See index.md.

```mermaid
mindmap
  root(("students"))
    m1["API"]
      m2["PATCH /api/v1/students/#123;id#125;/assessments"]
      m3["GET /api/v1/students/#123;id#125;/assessments"]
      m4["POST /api/v1/students/#123;id#125;/assessments"]
      m5["GET /api/v1/students/#123;id#125;/next-content"]
    m6["Code: router"]
      m7["app/api/v1/students/#91;id#93;/assessments/route.ts"]
      m8["app/api/v1/students/#91;id#93;/next-content/route.ts"]
    m9["Code: model"]
      m10["prisma/migrations/20260412232000_baseline_existing_schema/migration.sql"]
      m11["prisma/migrations/20261201060000_remove_legacy_level_exercises/migration.sql"]
      m12["prisma/schema.prisma"]
    m13["Code: frontend"]
      m14["app/dashboard/tutor/sessions/#91;id#93;/live/LiveSessionDashboard.tsx"]
    m15["Stores"]
      m16["SubjectAssessment (PostgreSQL table)"]
      m17["AcademicProfileLog (PostgreSQL table)"]
      m18["User (PostgreSQL table)"]
      m19["Course (PostgreSQL table)"]
      m20["ExerciseAttempt (PostgreSQL table)"]
      m21["ContentUnit (PostgreSQL table)"]
    m22["Gaps"]
      m23["API_HANDLER_WITHOUT_STATIC_CALLER app/api/v1/students/#91;id#93;/assessments/route.ts"]
      m24["API_HANDLER_WITHOUT_STATIC_CALLER app/api/v1/students/#91;id#93;/assessments/route.ts"]
      m25["API_HANDLER_WITHOUT_STATIC_CALLER app/api/v1/students/#91;id#93;/assessments/route.ts"]
```

## Endpoints

| Method | Path | Handler | Callers | Stores | Resolution |
|---|---|---|---|---|---|
| PATCH | `/api/v1/students/{id}/assessments` | app/api/v1/students/[id]/assessments/route.ts:233 | none found | AcademicProfileLog, Course, SubjectAssessment, User | exact |
| GET | `/api/v1/students/{id}/assessments` | app/api/v1/students/[id]/assessments/route.ts:6 | none found | SubjectAssessment, User | exact |
| POST | `/api/v1/students/{id}/assessments` | app/api/v1/students/[id]/assessments/route.ts:96 | none found | AcademicProfileLog, Course, SubjectAssessment, User | exact |
| GET | `/api/v1/students/{id}/next-content` | app/api/v1/students/[id]/next-content/route.ts:6 | app/dashboard/tutor/sessions/[id]/live/LiveSessionDashboard.tsx:168 | ContentUnit, ExerciseAttempt, SubjectAssessment, User | exact |

## Pages

None found.

## Files by layer

| File | Layer |
|---|---|
| app/api/v1/students/[id]/assessments/route.ts | router |
| app/api/v1/students/[id]/next-content/route.ts | router |
| app/dashboard/tutor/sessions/[id]/live/LiveSessionDashboard.tsx | frontend |
| prisma/migrations/20260412232000_baseline_existing_schema/migration.sql | model |
| prisma/migrations/20261201060000_remove_legacy_level_exercises/migration.sql | model |
| prisma/schema.prisma | model |

## Gaps

| Code | Severity | Evidence | Message |
|---|---|---|---|
| API_HANDLER_WITHOUT_STATIC_CALLER | info | app/api/v1/students/[id]/assessments/route.ts | No static frontend caller was found for GET /api/v1/students/{dynamic}/assessments. |
| API_HANDLER_WITHOUT_STATIC_CALLER | info | app/api/v1/students/[id]/assessments/route.ts | No static frontend caller was found for PATCH /api/v1/students/{dynamic}/assessments. |
| API_HANDLER_WITHOUT_STATIC_CALLER | info | app/api/v1/students/[id]/assessments/route.ts | No static frontend caller was found for POST /api/v1/students/{dynamic}/assessments. |

## Debugging plan

These are static trace candidates. Repository Lens adds no logger, span, dependency or build hook to the application.

Start with `repolens analyze --query students`. If you add runtime telemetry, carry one trace or request id across the client, handler and store boundaries; record route templates, status, duration and error class, and exclude bodies, authorization headers, cookies and secrets.

| Request | Direction | Static chain | First check | Resolution |
|---|---|---|---|---|
| `PATCH /api/v1/students/{id}/assessments` | feature endpoint | no static caller found → PATCH /api/v1/students/{id}/assessments → app/api/v1/students/[id]/assessments/route.ts:233 → AcademicProfileLog → Course → SubjectAssessment → User | the client and handler locations, then each store boundary | exact |
| `GET /api/v1/students/{id}/assessments` | feature endpoint | no static caller found → GET /api/v1/students/{id}/assessments → app/api/v1/students/[id]/assessments/route.ts:6 → SubjectAssessment → User | the client and handler locations, then each store boundary | exact |
| `POST /api/v1/students/{id}/assessments` | feature endpoint | no static caller found → POST /api/v1/students/{id}/assessments → app/api/v1/students/[id]/assessments/route.ts:96 → AcademicProfileLog → Course → SubjectAssessment → User | the client and handler locations, then each store boundary | exact |
| `GET /api/v1/students/{id}/next-content` | feature endpoint | app/dashboard/tutor/sessions/[id]/live/LiveSessionDashboard.tsx:168 → GET /api/v1/students/{id}/next-content → app/api/v1/students/[id]/next-content/route.ts:6 → ContentUnit → ExerciseAttempt → SubjectAssessment → User | the client and handler locations, then each store boundary | exact |

## Not known from the source

- Business purpose and rules: the source shows what the code touches, not why.
- Authorization: middleware, guards and server-action checks are not modelled.
- Request and response shapes the source does not declare as models.
- Runtime behaviour: which branches run, feature flags, environment configuration.
