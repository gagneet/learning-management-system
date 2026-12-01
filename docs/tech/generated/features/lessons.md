<!-- produced by repolens 0.3.0 caa2bc821d20 source 8cf541b77cd0 extras sqlglot,tree-sitter -->
# Feature group: lessons

A feature group is a route area named by its first path segment, not a business feature. Rename it and write its purpose; the facts below are what the source shows.

> The analysis was incomplete, so this page may miss evidence. See index.md.

```mermaid
mindmap
  root(("lessons"))
    m1["API"]
      m2["PATCH /api/v1/lessons/#123;lessonId#125;"]
      m3["GET /api/v1/lessons/#123;lessonId#125;"]
    m4["Code: router"]
      m5["app/api/v1/lessons/#91;lessonId#93;/route.ts"]
    m6["Code: service"]
      m7["lib/exercises.ts"]
    m8["Code: model"]
      m9["prisma/migrations/20260412232000_baseline_existing_schema/migration.sql"]
      m10["prisma/migrations/20260412232500_remove_legacy_unmanaged_tables/migration.sql"]
      m11["prisma/migrations/20260413011500_restore_assessment_and_admin_logs/migration.sql"]
      m12["prisma/migrations/20261201020000_centre_curriculum_timezone_decimal_amounts/migr"]
      m13["prisma/migrations/20261201060000_remove_legacy_level_exercises/migration.sql"]
      m14["prisma/schema.prisma"]
    m15["Code: frontend"]
      m16["app/admin/assessments/#91;levelId#93;/AssessmentLevelDetailClient.tsx"]
    m17["Stores"]
      m18["AgeAssessmentLesson (PostgreSQL table)"]
      m19["Exercise (PostgreSQL table)"]
    m20["Gaps"]
      m21["API_HANDLER_WITHOUT_STATIC_CALLER app/api/v1/lessons/#91;lessonId#93;/route.ts"]
```

## Endpoints

| Method | Path | Handler | Callers | Stores | Resolution |
|---|---|---|---|---|---|
| PATCH | `/api/v1/lessons/{lessonId}` | app/api/v1/lessons/[lessonId]/route.ts:22 | app/admin/assessments/[levelId]/AssessmentLevelDetailClient.tsx:246 | AgeAssessmentLesson, Exercise | exact |
| GET | `/api/v1/lessons/{lessonId}` | app/api/v1/lessons/[lessonId]/route.ts:161 | none found | AgeAssessmentLesson | exact |

## Pages

None found.

## Files by layer

| File | Layer |
|---|---|
| app/admin/assessments/[levelId]/AssessmentLevelDetailClient.tsx | frontend |
| app/api/v1/lessons/[lessonId]/route.ts | router |
| lib/exercises.ts | service |
| prisma/migrations/20260412232000_baseline_existing_schema/migration.sql | model |
| prisma/migrations/20260412232500_remove_legacy_unmanaged_tables/migration.sql | model |
| prisma/migrations/20260413011500_restore_assessment_and_admin_logs/migration.sql | model |
| prisma/migrations/20261201020000_centre_curriculum_timezone_decimal_amounts/migration.sql | model |
| prisma/migrations/20261201060000_remove_legacy_level_exercises/migration.sql | model |
| prisma/schema.prisma | model |

## Gaps

| Code | Severity | Evidence | Message |
|---|---|---|---|
| API_HANDLER_WITHOUT_STATIC_CALLER | info | app/api/v1/lessons/[lessonId]/route.ts | No static frontend caller was found for GET /api/v1/lessons/{dynamic}. |

## Debugging plan

These are static trace candidates. Repository Lens adds no logger, span, dependency or build hook to the application.

Start with `repolens analyze --query lessons`. If you add runtime telemetry, carry one trace or request id across the client, handler and store boundaries; record route templates, status, duration and error class, and exclude bodies, authorization headers, cookies and secrets.

| Request | Direction | Static chain | First check | Resolution |
|---|---|---|---|---|
| `PATCH /api/v1/lessons/{lessonId}` | feature endpoint | app/admin/assessments/[levelId]/AssessmentLevelDetailClient.tsx:246 → PATCH /api/v1/lessons/{lessonId} → app/api/v1/lessons/[lessonId]/route.ts:22 → AgeAssessmentLesson → Exercise | the client and handler locations, then each store boundary | exact |
| `GET /api/v1/lessons/{lessonId}` | feature endpoint | no static caller found → GET /api/v1/lessons/{lessonId} → app/api/v1/lessons/[lessonId]/route.ts:161 → AgeAssessmentLesson | the client and handler locations, then each store boundary | exact |

## Not known from the source

- Business purpose and rules: the source shows what the code touches, not why.
- Authorization: middleware, guards and server-action checks are not modelled.
- Request and response shapes the source does not declare as models.
- Runtime behaviour: which branches run, feature flags, environment configuration.
