<!-- produced by repolens 0.3.0 caa2bc821d20 source 8cf541b77cd0 extras sqlglot,tree-sitter -->
# Feature group: student-lessons

A feature group is a route area named by its first path segment, not a business feature. Rename it and write its purpose; the facts below are what the source shows.

> The analysis was incomplete, so this page may miss evidence. See index.md.

```mermaid
mindmap
  root(("student-lessons"))
    m1["API"]
      m2["POST /api/v1/student-lessons/#123;lessonId#125;"]
      m3["GET /api/v1/student-lessons/#123;lessonId#125;"]
    m4["Code: router"]
      m5["app/api/v1/student-lessons/#91;lessonId#93;/route.ts"]
    m6["Code: service"]
      m7["lib/curriculum/lesson-plan-db.ts"]
      m8["lib/curriculum/student-lesson-db.ts"]
      m9["lib/tutoring/work-record.ts"]
    m10["Code: model"]
      m11["prisma/migrations/20260412232000_baseline_existing_schema/migration.sql"]
      m12["prisma/migrations/20260412232500_remove_legacy_unmanaged_tables/migration.sql"]
      m13["prisma/migrations/20260413011500_restore_assessment_and_admin_logs/migration.sql"]
      m14["prisma/migrations/20261201020000_centre_curriculum_timezone_decimal_amounts/migr"]
      m15["prisma/migrations/20261201040000_work_record/migration.sql"]
      m16["prisma/migrations/20261201050000_session_plan/migration.sql"]
      m17["prisma/migrations/20261201060000_remove_legacy_level_exercises/migration.sql"]
      m18["prisma/migrations/20261208120000_enrollment_ended/migration.sql"]
      m19["prisma/migrations/20261208140000_session_wrap_up/migration.sql"]
      m20["prisma/migrations/20261208160000_plan_item_carry_over/migration.sql"]
      m21["prisma/migrations/20261209150000_skill_map/migration.sql"]
      m22["prisma/schema.prisma"]
    m23["Code: frontend"]
      m24["lib/video-service.ts"]
    m25["Stores"]
      m26["AgeAssessmentLesson (PostgreSQL table)"]
      m27["StudentSessionEnrollment (PostgreSQL table)"]
      m28["ActivityLog (PostgreSQL table)"]
      m29["SessionPlanItem (PostgreSQL table)"]
      m30["StudentAgeAssessment (PostgreSQL table)"]
      m31["Exercise (PostgreSQL table)"]
    m32["Gaps"]
      m33["API_HANDLER_WITHOUT_STATIC_CALLER app/api/v1/student-lessons/#91;lessonId#93;/route.ts"]
      m34["DYNAMIC_HTTP_REQUEST lib/video-service.ts:333"]
```

## Endpoints

| Method | Path | Handler | Callers | Stores | Resolution |
|---|---|---|---|---|---|
| POST | `/api/v1/student-lessons/{lessonId}` | app/api/v1/student-lessons/[lessonId]/route.ts:47 | lib/video-service.ts:139, lib/video-service.ts:229 | ActivityLog, AgeAssessmentLesson, Exercise, SessionPlanItem, StudentAgeAssessment, StudentSessionEnrollment | exact |
| GET | `/api/v1/student-lessons/{lessonId}` | app/api/v1/student-lessons/[lessonId]/route.ts:33 | none found | AgeAssessmentLesson, Exercise, SessionPlanItem, StudentAgeAssessment | exact |

## Pages

None found.

## Files by layer

| File | Layer |
|---|---|
| app/api/v1/student-lessons/[lessonId]/route.ts | router |
| lib/curriculum/lesson-plan-db.ts | service |
| lib/curriculum/student-lesson-db.ts | service |
| lib/tutoring/work-record.ts | service |
| lib/video-service.ts | frontend |
| prisma/migrations/20260412232000_baseline_existing_schema/migration.sql | model |
| prisma/migrations/20260412232500_remove_legacy_unmanaged_tables/migration.sql | model |
| prisma/migrations/20260413011500_restore_assessment_and_admin_logs/migration.sql | model |
| prisma/migrations/20261201020000_centre_curriculum_timezone_decimal_amounts/migration.sql | model |
| prisma/migrations/20261201040000_work_record/migration.sql | model |
| prisma/migrations/20261201050000_session_plan/migration.sql | model |
| prisma/migrations/20261201060000_remove_legacy_level_exercises/migration.sql | model |
| prisma/migrations/20261208120000_enrollment_ended/migration.sql | model |
| prisma/migrations/20261208140000_session_wrap_up/migration.sql | model |
| prisma/migrations/20261208160000_plan_item_carry_over/migration.sql | model |
| prisma/migrations/20261209150000_skill_map/migration.sql | model |
| prisma/schema.prisma | model |

## Gaps

| Code | Severity | Evidence | Message |
|---|---|---|---|
| API_HANDLER_WITHOUT_STATIC_CALLER | info | app/api/v1/student-lessons/[lessonId]/route.ts | No static frontend caller was found for GET /api/v1/student-lessons/{dynamic}. |
| DYNAMIC_HTTP_REQUEST | info | lib/video-service.ts:333 | GET /recordings could be served by 18 handlers, more than max_ambiguous_targets (12); the URL is too open to link. |

## Debugging plan

These are static trace candidates. Repository Lens adds no logger, span, dependency or build hook to the application.

Start with `repolens analyze --query student-lessons`. If you add runtime telemetry, carry one trace or request id across the client, handler and store boundaries; record route templates, status, duration and error class, and exclude bodies, authorization headers, cookies and secrets.

| Request | Direction | Static chain | First check | Resolution |
|---|---|---|---|---|
| `POST /api/v1/student-lessons/{lessonId}` | feature endpoint | lib/video-service.ts:139 → lib/video-service.ts:229 → POST /api/v1/student-lessons/{lessonId} → app/api/v1/student-lessons/[lessonId]/route.ts:47 → ActivityLog → AgeAssessmentLesson → Exercise → SessionPlanItem → StudentAgeAssessment → StudentSessionEnrollment | the client and handler locations, then each store boundary | exact |
| `GET /api/v1/student-lessons/{lessonId}` | feature endpoint | no static caller found → GET /api/v1/student-lessons/{lessonId} → app/api/v1/student-lessons/[lessonId]/route.ts:33 → AgeAssessmentLesson → Exercise → SessionPlanItem → StudentAgeAssessment | the client and handler locations, then each store boundary | exact |

## Not known from the source

- Business purpose and rules: the source shows what the code touches, not why.
- Authorization: middleware, guards and server-action checks are not modelled.
- Request and response shapes the source does not declare as models.
- Runtime behaviour: which branches run, feature flags, environment configuration.
