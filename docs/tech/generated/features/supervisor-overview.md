<!-- produced by repolens 0.3.0 caa2bc821d20 source 8cf541b77cd0 extras sqlglot,tree-sitter -->
# Feature group: supervisor-overview

A feature group is a route area named by its first path segment, not a business feature. Rename it and write its purpose; the facts below are what the source shows.

> The analysis was incomplete, so this page may miss evidence. See index.md.

```mermaid
mindmap
  root(("supervisor-overview"))
    m1["API"]
      m2["GET /api/v1/supervisor-overview/export"]
    m3["Code: router"]
      m4["app/api/v1/supervisor-overview/export/route.ts"]
    m5["Code: service"]
      m6["lib/academic/route-helpers.ts"]
      m7["lib/supervisor-money.ts"]
      m8["lib/supervisor/overview.ts"]
    m9["Code: model"]
      m10["prisma/migrations/20260412232000_baseline_existing_schema/migration.sql"]
      m11["prisma/migrations/20260412232500_remove_legacy_unmanaged_tables/migration.sql"]
      m12["prisma/migrations/20260413011500_restore_assessment_and_admin_logs/migration.sql"]
      m13["prisma/migrations/20261201020000_centre_curriculum_timezone_decimal_amounts/migr"]
      m14["prisma/migrations/20261201030000_tutoring_group_size/migration.sql"]
      m15["prisma/migrations/20261201060000_remove_legacy_level_exercises/migration.sql"]
      m16["prisma/migrations/20261201090000_paper_work/migration.sql"]
      m17["prisma/migrations/20261208120000_enrollment_ended/migration.sql"]
      m18["prisma/schema.prisma"]
    m19["Code: frontend"]
      m20["app/dashboard/supervisor/SupervisorAnalyticsView.tsx"]
    m21["Stores"]
      m22["Center (PostgreSQL table)"]
      m23["StudentSessionEnrollment (PostgreSQL table)"]
      m24["Session (PostgreSQL table)"]
      m25["AttendanceRecord (PostgreSQL table)"]
      m26["AgeLessonCompletion (PostgreSQL table)"]
      m27["User (PostgreSQL table)"]
      m28["PaperWork (PostgreSQL table)"]
      m29["HomeworkAssignment (PostgreSQL table)"]
      m30["Refund (PostgreSQL table)"]
      m31["Invoice (PostgreSQL table)"]
      m32["Payment (PostgreSQL table)"]
      m33["StudentAgeAssessment (PostgreSQL table)"]
      m34["CatchUpPackage (PostgreSQL table)"]
```

## Endpoints

| Method | Path | Handler | Callers | Stores | Resolution |
|---|---|---|---|---|---|
| GET | `/api/v1/supervisor-overview/export` | app/api/v1/supervisor-overview/export/route.ts:12 | app/dashboard/supervisor/SupervisorAnalyticsView.tsx:384 | AgeLessonCompletion, AttendanceRecord, CatchUpPackage, Center, HomeworkAssignment, Invoice, PaperWork, Payment, Refund, Session, StudentAgeAssessment, StudentSessionEnrollment, User | exact |

## Pages

None found.

## Files by layer

| File | Layer |
|---|---|
| app/api/v1/supervisor-overview/export/route.ts | router |
| app/dashboard/supervisor/SupervisorAnalyticsView.tsx | frontend |
| lib/academic/route-helpers.ts | service |
| lib/supervisor-money.ts | service |
| lib/supervisor/overview.ts | service |
| prisma/migrations/20260412232000_baseline_existing_schema/migration.sql | model |
| prisma/migrations/20260412232500_remove_legacy_unmanaged_tables/migration.sql | model |
| prisma/migrations/20260413011500_restore_assessment_and_admin_logs/migration.sql | model |
| prisma/migrations/20261201020000_centre_curriculum_timezone_decimal_amounts/migration.sql | model |
| prisma/migrations/20261201030000_tutoring_group_size/migration.sql | model |
| prisma/migrations/20261201060000_remove_legacy_level_exercises/migration.sql | model |
| prisma/migrations/20261201090000_paper_work/migration.sql | model |
| prisma/migrations/20261208120000_enrollment_ended/migration.sql | model |
| prisma/schema.prisma | model |

## Gaps

No diagnostics in this group's files or endpoints.

## Debugging plan

These are static trace candidates. Repository Lens adds no logger, span, dependency or build hook to the application.

Start with `repolens analyze --query supervisor-overview`. If you add runtime telemetry, carry one trace or request id across the client, handler and store boundaries; record route templates, status, duration and error class, and exclude bodies, authorization headers, cookies and secrets.

| Request | Direction | Static chain | First check | Resolution |
|---|---|---|---|---|
| `GET /api/v1/supervisor-overview/export` | feature endpoint | app/dashboard/supervisor/SupervisorAnalyticsView.tsx:384 → GET /api/v1/supervisor-overview/export → app/api/v1/supervisor-overview/export/route.ts:12 → AgeLessonCompletion → AttendanceRecord → CatchUpPackage → Center → HomeworkAssignment → Invoice → PaperWork → Payment → Refund → Session → StudentAgeAssessment → StudentSessionEnrollment → User | the client and handler locations, then each store boundary | exact |

## Not known from the source

- Business purpose and rules: the source shows what the code touches, not why.
- Authorization: middleware, guards and server-action checks are not modelled.
- Request and response shapes the source does not declare as models.
- Runtime behaviour: which branches run, feature flags, environment configuration.
