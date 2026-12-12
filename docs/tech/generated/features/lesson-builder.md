<!-- produced by repolens 0.3.0 caa2bc821d20 source 8cf541b77cd0 extras sqlglot,tree-sitter -->
# Feature group: lesson-builder

A feature group is a route area named by its first path segment, not a business feature. Rename it and write its purpose; the facts below are what the source shows.

> The analysis was incomplete, so this page may miss evidence. See index.md.

```mermaid
mindmap
  root(("lesson-builder"))
    m1["API"]
      m2["POST /api/lesson-builder"]
    m3["Code: router"]
      m4["app/api/lesson-builder/route.ts"]
    m5["Code: service"]
      m6["lib/audit.ts"]
    m7["Code: model"]
      m8["prisma/migrations/20260412232000_baseline_existing_schema/migration.sql"]
      m9["prisma/migrations/20260412233000_add_lesson_plans/migration.sql"]
      m10["prisma/schema.prisma"]
    m11["Code: frontend"]
      m12["app/dashboard/tutor/lessons/LessonBuilderClient.tsx"]
    m13["Stores"]
      m14["Module (PostgreSQL table)"]
      m15["Lesson (PostgreSQL table)"]
      m16["LessonPlan (PostgreSQL table)"]
      m17["Course (PostgreSQL table)"]
      m18["AuditEvent (PostgreSQL table)"]
```

## Endpoints

| Method | Path | Handler | Callers | Stores | Resolution |
|---|---|---|---|---|---|
| POST | `/api/lesson-builder` | app/api/lesson-builder/route.ts:26 | app/dashboard/tutor/lessons/LessonBuilderClient.tsx:249 | AuditEvent, Course, Lesson, LessonPlan, Module | exact |

## Pages

None found.

## Files by layer

| File | Layer |
|---|---|
| app/api/lesson-builder/route.ts | router |
| app/dashboard/tutor/lessons/LessonBuilderClient.tsx | frontend |
| lib/audit.ts | service |
| prisma/migrations/20260412232000_baseline_existing_schema/migration.sql | model |
| prisma/migrations/20260412233000_add_lesson_plans/migration.sql | model |
| prisma/schema.prisma | model |

## Gaps

No diagnostics in this group's files or endpoints.

## Debugging plan

These are static trace candidates. Repository Lens adds no logger, span, dependency or build hook to the application.

Start with `repolens analyze --query lesson-builder`. If you add runtime telemetry, carry one trace or request id across the client, handler and store boundaries; record route templates, status, duration and error class, and exclude bodies, authorization headers, cookies and secrets.

| Request | Direction | Static chain | First check | Resolution |
|---|---|---|---|---|
| `POST /api/lesson-builder` | feature endpoint | app/dashboard/tutor/lessons/LessonBuilderClient.tsx:249 → POST /api/lesson-builder → app/api/lesson-builder/route.ts:26 → AuditEvent → Course → Lesson → LessonPlan → Module | the client and handler locations, then each store boundary | exact |

## Not known from the source

- Business purpose and rules: the source shows what the code touches, not why.
- Authorization: middleware, guards and server-action checks are not modelled.
- Request and response shapes the source does not declare as models.
- Runtime behaviour: which branches run, feature flags, environment configuration.
