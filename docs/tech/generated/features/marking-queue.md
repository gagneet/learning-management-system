<!-- produced by repolens 0.3.0 caa2bc821d20 source 8cf541b77cd0 extras sqlglot,tree-sitter -->
# Feature group: marking-queue

A feature group is a route area named by its first path segment, not a business feature. Rename it and write its purpose; the facts below are what the source shows.

> The analysis was incomplete, so this page may miss evidence. See index.md.

```mermaid
mindmap
  root(("marking-queue"))
    m1["API"]
      m2["POST /api/v1/marking-queue/marks"]
      m3["GET /api/v1/marking-queue"]
    m4["Code: router"]
      m5["app/api/v1/marking-queue/marks/route.ts"]
      m6["app/api/v1/marking-queue/route.ts"]
    m7["Code: service"]
      m8["lib/academic/lesson-progress.ts"]
      m9["lib/audit.ts"]
      m10["lib/gamification-settings.ts"]
      m11["lib/gamification-utils.ts"]
      m12["lib/marking/claim.ts"]
      m13["lib/marking/load.ts"]
      m14["lib/tutoring/work-record.ts"]
    m15["Code: model"]
      m16["prisma/migrations/20260412232000_baseline_existing_schema/migration.sql"]
      m17["prisma/migrations/20260412232500_remove_legacy_unmanaged_tables/migration.sql"]
      m18["prisma/migrations/20260413011500_restore_assessment_and_admin_logs/migration.sql"]
      m19["prisma/migrations/20261201020000_centre_curriculum_timezone_decimal_amounts/migr"]
      m20["prisma/migrations/20261201040000_work_record/migration.sql"]
      m21["prisma/migrations/20261201060000_remove_legacy_level_exercises/migration.sql"]
      m22["prisma/migrations/20261201090000_paper_work/migration.sql"]
      m23["prisma/migrations/20261202090000_gamification_consolidate/migration.sql"]
      m24["prisma/migrations/20261202120000_assessor_role/migration.sql"]
      m25["prisma/migrations/20261208120000_enrollment_ended/migration.sql"]
      m26["prisma/migrations/20261208140000_session_wrap_up/migration.sql"]
      m27["prisma/schema.prisma"]
    m28["Code: frontend"]
      m29["app/dashboard/assessor/AssessorQueue.tsx"]
    m30["Stores"]
      m31["XPTransaction (PostgreSQL table)"]
      m32["GamificationProfile (PostgreSQL table)"]
      m33["PaperWork (PostgreSQL table)"]
      m34["HomeworkAssignment (PostgreSQL table)"]
      m35["AgeLessonCompletion (PostgreSQL table)"]
      m36["AgePromotionAttempt (PostgreSQL table)"]
      m37["StudentSessionEnrollment (PostgreSQL table)"]
      m38["ActivityLog (PostgreSQL table)"]
      m39["Center (PostgreSQL table)"]
      m40["AuditEvent (PostgreSQL table)"]
      m41["WorkMark (PostgreSQL table)"]
      m42["StudentAgeAssessment (PostgreSQL table)"]
      m43["User (PostgreSQL table)"]
    m44["Gaps"]
      m45["API_HANDLER_WITHOUT_STATIC_CALLER app/api/v1/marking-queue/route.ts"]
```

## Endpoints

| Method | Path | Handler | Callers | Stores | Resolution |
|---|---|---|---|---|---|
| POST | `/api/v1/marking-queue/marks` | app/api/v1/marking-queue/marks/route.ts:18 | app/dashboard/assessor/AssessorQueue.tsx:164 | ActivityLog, AgeLessonCompletion, AgePromotionAttempt, AuditEvent, Center, GamificationProfile, HomeworkAssignment, PaperWork, StudentAgeAssessment, StudentSessionEnrollment, User, WorkMark, XPTransaction | exact |
| GET | `/api/v1/marking-queue` | app/api/v1/marking-queue/route.ts:13 | none found | AgeLessonCompletion, AgePromotionAttempt, HomeworkAssignment, PaperWork, WorkMark | exact |

## Pages

None found.

## Files by layer

| File | Layer |
|---|---|
| app/api/v1/marking-queue/marks/route.ts | router |
| app/api/v1/marking-queue/route.ts | router |
| app/dashboard/assessor/AssessorQueue.tsx | frontend |
| lib/academic/lesson-progress.ts | service |
| lib/audit.ts | service |
| lib/gamification-settings.ts | service |
| lib/gamification-utils.ts | service |
| lib/marking/claim.ts | service |
| lib/marking/load.ts | service |
| lib/tutoring/work-record.ts | service |
| prisma/migrations/20260412232000_baseline_existing_schema/migration.sql | model |
| prisma/migrations/20260412232500_remove_legacy_unmanaged_tables/migration.sql | model |
| prisma/migrations/20260413011500_restore_assessment_and_admin_logs/migration.sql | model |
| prisma/migrations/20261201020000_centre_curriculum_timezone_decimal_amounts/migration.sql | model |
| prisma/migrations/20261201040000_work_record/migration.sql | model |
| prisma/migrations/20261201060000_remove_legacy_level_exercises/migration.sql | model |
| prisma/migrations/20261201090000_paper_work/migration.sql | model |
| prisma/migrations/20261202090000_gamification_consolidate/migration.sql | model |
| prisma/migrations/20261202120000_assessor_role/migration.sql | model |
| prisma/migrations/20261208120000_enrollment_ended/migration.sql | model |
| prisma/migrations/20261208140000_session_wrap_up/migration.sql | model |
| prisma/schema.prisma | model |

## Gaps

| Code | Severity | Evidence | Message |
|---|---|---|---|
| API_HANDLER_WITHOUT_STATIC_CALLER | info | app/api/v1/marking-queue/route.ts | No static frontend caller was found for GET /api/v1/marking-queue. |

## Debugging plan

These are static trace candidates. Repository Lens adds no logger, span, dependency or build hook to the application.

Start with `repolens analyze --query marking-queue`. If you add runtime telemetry, carry one trace or request id across the client, handler and store boundaries; record route templates, status, duration and error class, and exclude bodies, authorization headers, cookies and secrets.

| Request | Direction | Static chain | First check | Resolution |
|---|---|---|---|---|
| `POST /api/v1/marking-queue/marks` | feature endpoint | app/dashboard/assessor/AssessorQueue.tsx:164 → POST /api/v1/marking-queue/marks → app/api/v1/marking-queue/marks/route.ts:18 → ActivityLog → AgeLessonCompletion → AgePromotionAttempt → AuditEvent → Center → GamificationProfile → HomeworkAssignment → PaperWork → StudentAgeAssessment → StudentSessionEnrollment → User → WorkMark → XPTransaction | the client and handler locations, then each store boundary | exact |
| `GET /api/v1/marking-queue` | feature endpoint | no static caller found → GET /api/v1/marking-queue → app/api/v1/marking-queue/route.ts:13 → AgeLessonCompletion → AgePromotionAttempt → HomeworkAssignment → PaperWork → WorkMark | the client and handler locations, then each store boundary | exact |

## Not known from the source

- Business purpose and rules: the source shows what the code touches, not why.
- Authorization: middleware, guards and server-action checks are not modelled.
- Request and response shapes the source does not declare as models.
- Runtime behaviour: which branches run, feature flags, environment configuration.
