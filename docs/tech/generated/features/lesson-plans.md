<!-- produced by repolens 0.3.0 caa2bc821d20 source 8cf541b77cd0 extras sqlglot,tree-sitter -->
# Feature group: lesson-plans

A feature group is a route area named by its first path segment, not a business feature. Rename it and write its purpose; the facts below are what the source shows.

> The analysis was incomplete, so this page may miss evidence. See index.md.

```mermaid
mindmap
  root(("lesson-plans"))
    m1["API"]
      m2["GET /api/v1/lesson-plans/#123;lessonId#125;"]
    m3["Code: router"]
      m4["app/api/v1/lesson-plans/#91;lessonId#93;/route.ts"]
    m5["Code: service"]
      m6["lib/curriculum/lesson-plan-db.ts"]
    m7["Code: model"]
      m8["prisma/migrations/20260412232500_remove_legacy_unmanaged_tables/migration.sql"]
      m9["prisma/migrations/20260413011500_restore_assessment_and_admin_logs/migration.sql"]
      m10["prisma/migrations/20261201020000_centre_curriculum_timezone_decimal_amounts/migr"]
      m11["prisma/migrations/20261201060000_remove_legacy_level_exercises/migration.sql"]
      m12["prisma/migrations/20261209150000_skill_map/migration.sql"]
      m13["prisma/schema.prisma"]
    m14["Code: frontend"]
      m15["components/curriculum/LessonPlanButton.tsx"]
    m16["Stores"]
      m17["AgeAssessmentLesson (PostgreSQL table)"]
```

## Endpoints

| Method | Path | Handler | Callers | Stores | Resolution |
|---|---|---|---|---|---|
| GET | `/api/v1/lesson-plans/{lessonId}` | app/api/v1/lesson-plans/[lessonId]/route.ts:17 | components/curriculum/LessonPlanButton.tsx:39 | AgeAssessmentLesson | exact |

## Pages

None found.

## Files by layer

| File | Layer |
|---|---|
| app/api/v1/lesson-plans/[lessonId]/route.ts | router |
| components/curriculum/LessonPlanButton.tsx | frontend |
| lib/curriculum/lesson-plan-db.ts | service |
| prisma/migrations/20260412232500_remove_legacy_unmanaged_tables/migration.sql | model |
| prisma/migrations/20260413011500_restore_assessment_and_admin_logs/migration.sql | model |
| prisma/migrations/20261201020000_centre_curriculum_timezone_decimal_amounts/migration.sql | model |
| prisma/migrations/20261201060000_remove_legacy_level_exercises/migration.sql | model |
| prisma/migrations/20261209150000_skill_map/migration.sql | model |
| prisma/schema.prisma | model |

## Gaps

No diagnostics in this group's files or endpoints.

## Debugging plan

These are static trace candidates. Repository Lens adds no logger, span, dependency or build hook to the application.

Start with `repolens analyze --query lesson-plans`. If you add runtime telemetry, carry one trace or request id across the client, handler and store boundaries; record route templates, status, duration and error class, and exclude bodies, authorization headers, cookies and secrets.

| Request | Direction | Static chain | First check | Resolution |
|---|---|---|---|---|
| `GET /api/v1/lesson-plans/{lessonId}` | feature endpoint | components/curriculum/LessonPlanButton.tsx:39 → GET /api/v1/lesson-plans/{lessonId} → app/api/v1/lesson-plans/[lessonId]/route.ts:17 → AgeAssessmentLesson | the client and handler locations, then each store boundary | exact |

## Not known from the source

- Business purpose and rules: the source shows what the code touches, not why.
- Authorization: middleware, guards and server-action checks are not modelled.
- Request and response shapes the source does not declare as models.
- Runtime behaviour: which branches run, feature flags, environment configuration.
