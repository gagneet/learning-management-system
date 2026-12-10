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
      m6["lib/academic/promotion-readiness-db.ts"]
      m7["lib/academic/route-helpers.ts"]
      m8["lib/supervisor-money.ts"]
      m9["lib/supervisor/overview.ts"]
    m10["Code: model"]
      m11["prisma/migrations/20260412232000_baseline_existing_schema/migration.sql"]
      m12["prisma/migrations/20260412232500_remove_legacy_unmanaged_tables/migration.sql"]
      m13["prisma/migrations/20260413011500_restore_assessment_and_admin_logs/migration.sql"]
      m14["prisma/migrations/20261201020000_centre_curriculum_timezone_decimal_amounts/migr"]
      m15["prisma/migrations/20261201030000_tutoring_group_size/migration.sql"]
      m16["prisma/migrations/20261201060000_remove_legacy_level_exercises/migration.sql"]
      m17["prisma/migrations/20261201090000_paper_work/migration.sql"]
      m18["prisma/migrations/20261208120000_enrollment_ended/migration.sql"]
      m19["prisma/migrations/20261208140000_session_wrap_up/migration.sql"]
      m20["prisma/migrations/20261209130000_attendance_location/migration.sql"]
      m21["prisma/migrations/20261209140000_attendance_parent_notice/migration.sql"]
      m22["prisma/migrations/20261210100000_people_management/migration.sql"]
      m23["prisma/migrations/20261212090000_refund_rejection_reason/migration.sql"]
      m24["prisma/migrations/20261214090000_forgot_password/migration.sql"]
      m25["prisma/schema.prisma"]
    m26["Code: frontend"]
      m27["app/dashboard/supervisor/SupervisorAnalyticsView.tsx"]
    m28["Stores"]
      m29["Center (PostgreSQL table)"]
      m30["AgePromotionTest (PostgreSQL table)"]
      m31["StudentSessionEnrollment (PostgreSQL table)"]
      m32["Session (PostgreSQL table)"]
      m33["AttendanceRecord (PostgreSQL table)"]
      m34["AgeLessonCompletion (PostgreSQL table)"]
      m35["User (PostgreSQL table)"]
      m36["PaperWork (PostgreSQL table)"]
      m37["HomeworkAssignment (PostgreSQL table)"]
      m38["Refund (PostgreSQL table)"]
      m39["Invoice (PostgreSQL table)"]
      m40["Payment (PostgreSQL table)"]
      m41["StudentAgeAssessment (PostgreSQL table)"]
      m42["CatchUpPackage (PostgreSQL table)"]
```

## Endpoints

| Method | Path | Handler | Callers | Stores | Resolution |
|---|---|---|---|---|---|
| GET | `/api/v1/supervisor-overview/export` | app/api/v1/supervisor-overview/export/route.ts:12 | app/dashboard/supervisor/SupervisorAnalyticsView.tsx:400 | AgeLessonCompletion, AgePromotionTest, AttendanceRecord, CatchUpPackage, Center, HomeworkAssignment, Invoice, PaperWork, Payment, Refund, Session, StudentAgeAssessment, StudentSessionEnrollment, User | exact |

## Pages

None found.

## Files by layer

| File | Layer |
|---|---|
| app/api/v1/supervisor-overview/export/route.ts | router |
| app/dashboard/supervisor/SupervisorAnalyticsView.tsx | frontend |
| lib/academic/promotion-readiness-db.ts | service |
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
| prisma/migrations/20261208140000_session_wrap_up/migration.sql | model |
| prisma/migrations/20261209130000_attendance_location/migration.sql | model |
| prisma/migrations/20261209140000_attendance_parent_notice/migration.sql | model |
| prisma/migrations/20261210100000_people_management/migration.sql | model |
| prisma/migrations/20261212090000_refund_rejection_reason/migration.sql | model |
| prisma/migrations/20261214090000_forgot_password/migration.sql | model |
| prisma/schema.prisma | model |

## Gaps

No diagnostics in this group's files or endpoints.

## Debugging plan

These are static trace candidates. Repository Lens adds no logger, span, dependency or build hook to the application.

Start with `repolens analyze --query supervisor-overview`. If you add runtime telemetry, carry one trace or request id across the client, handler and store boundaries; record route templates, status, duration and error class, and exclude bodies, authorization headers, cookies and secrets.

| Request | Direction | Static chain | First check | Resolution |
|---|---|---|---|---|
| `GET /api/v1/supervisor-overview/export` | feature endpoint | app/dashboard/supervisor/SupervisorAnalyticsView.tsx:400 → GET /api/v1/supervisor-overview/export → app/api/v1/supervisor-overview/export/route.ts:12 → AgeLessonCompletion → AgePromotionTest → AttendanceRecord → CatchUpPackage → Center → HomeworkAssignment → Invoice → PaperWork → Payment → Refund → Session → StudentAgeAssessment → StudentSessionEnrollment → User | the client and handler locations, then each store boundary | exact |

## Not known from the source

- Business purpose and rules: the source shows what the code touches, not why.
- Authorization: middleware, guards and server-action checks are not modelled.
- Request and response shapes the source does not declare as models.
- Runtime behaviour: which branches run, feature flags, environment configuration.
