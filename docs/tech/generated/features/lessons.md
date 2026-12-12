<!-- produced by repolens 0.3.0 caa2bc821d20 source 8cf541b77cd0 extras sqlglot,tree-sitter -->
# Feature group: lessons

A feature group is a route area named by its first path segment, not a business feature. Rename it and write its purpose; the facts below are what the source shows.

> The analysis was incomplete, so this page may miss evidence. See index.md.

```mermaid
mindmap
  root(("lessons"))
    m1["API"]
      m2["DELETE /api/v1/lessons/#123;lessonId#125;/centre-copy"]
      m3["PATCH /api/v1/lessons/#123;lessonId#125;"]
      m4["GET /api/v1/lessons/#123;lessonId#125;"]
      m5["POST /api/v1/lessons/#123;lessonId#125;/centre-copy"]
      m6["PUT /api/v1/lessons/#123;lessonId#125;/plan"]
      m7["POST /api/v1/lessons/#123;lessonId#125;/suggestions"]
    m8["Code: router"]
      m9["app/api/v1/lessons/#91;lessonId#93;/centre-copy/route.ts"]
      m10["app/api/v1/lessons/#91;lessonId#93;/plan/route.ts"]
      m11["app/api/v1/lessons/#91;lessonId#93;/route.ts"]
      m12["app/api/v1/lessons/#91;lessonId#93;/suggestions/route.ts"]
    m13["Code: service"]
      m14["lib/audit.ts"]
      m15["lib/curriculum/centre-lessons-db.ts"]
      m16["lib/curriculum/lesson-suggestions.ts"]
      m17["lib/exercises.ts"]
      m18["lib/notifications-db.ts"]
    m19["Code: model"]
      m20["prisma/migrations/20260412232000_baseline_existing_schema/migration.sql"]
      m21["prisma/migrations/20260412232500_remove_legacy_unmanaged_tables/migration.sql"]
      m22["prisma/migrations/20260413011500_restore_assessment_and_admin_logs/migration.sql"]
      m23["prisma/migrations/20261201020000_centre_curriculum_timezone_decimal_amounts/migr"]
      m24["prisma/migrations/20261201050000_session_plan/migration.sql"]
      m25["prisma/migrations/20261201060000_remove_legacy_level_exercises/migration.sql"]
      m26["prisma/migrations/20261208160000_plan_item_carry_over/migration.sql"]
      m27["prisma/migrations/20261209150000_skill_map/migration.sql"]
      m28["prisma/migrations/20261210100000_people_management/migration.sql"]
      m29["prisma/migrations/20261214090000_forgot_password/migration.sql"]
      m30["prisma/migrations/20261216090000_notification_settled_at/migration.sql"]
      m31["prisma/migrations/20261217090000_notification_user_created_index/migration.sql"]
      m32["prisma/schema.prisma"]
    m33["Code: frontend"]
      m34["app/admin/assessments/#91;levelId#93;/AssessmentLevelDetailClient.tsx"]
      m35["components/curriculum/CentreLessonActions.tsx"]
    m36["Stores"]
      m37["AgeAssessmentLesson (PostgreSQL table)"]
      m38["Exercise (PostgreSQL table)"]
      m39["AuditEvent (PostgreSQL table)"]
      m40["SessionPlanItem (PostgreSQL table)"]
      m41["User (PostgreSQL table)"]
      m42["ApprovalRequest (PostgreSQL table)"]
      m43["Notification (PostgreSQL table)"]
    m44["Gaps"]
      m45["API_HANDLER_WITHOUT_STATIC_CALLER app/api/v1/lessons/#91;lessonId#93;/plan/route.ts"]
      m46["API_HANDLER_WITHOUT_STATIC_CALLER app/api/v1/lessons/#91;lessonId#93;/route.ts"]
      m47["API_HANDLER_WITHOUT_STATIC_CALLER app/api/v1/lessons/#91;lessonId#93;/suggestions/rout"]
      m48["DYNAMIC_HTTP_REQUEST components/curriculum/CentreLessonActions.tsx:29"]
```

## Endpoints

| Method | Path | Handler | Callers | Stores | Resolution |
|---|---|---|---|---|---|
| DELETE | `/api/v1/lessons/{lessonId}/centre-copy` | app/api/v1/lessons/[lessonId]/centre-copy/route.ts:34 | components/curriculum/CentreLessonActions.tsx:29 | AgeAssessmentLesson, AuditEvent, Exercise, SessionPlanItem | exact |
| PATCH | `/api/v1/lessons/{lessonId}` | app/api/v1/lessons/[lessonId]/route.ts:26 | app/admin/assessments/[levelId]/AssessmentLevelDetailClient.tsx:238 | AgeAssessmentLesson, AuditEvent, Exercise | exact |
| GET | `/api/v1/lessons/{lessonId}` | app/api/v1/lessons/[lessonId]/route.ts:174 | none found | AgeAssessmentLesson | exact |
| POST | `/api/v1/lessons/{lessonId}/centre-copy` | app/api/v1/lessons/[lessonId]/centre-copy/route.ts:17 | components/curriculum/CentreLessonActions.tsx:29 | AgeAssessmentLesson, AuditEvent, Exercise, SessionPlanItem | exact |
| PUT | `/api/v1/lessons/{lessonId}/plan` | app/api/v1/lessons/[lessonId]/plan/route.ts:17 | none found | AgeAssessmentLesson, AuditEvent, Exercise | exact |
| POST | `/api/v1/lessons/{lessonId}/suggestions` | app/api/v1/lessons/[lessonId]/suggestions/route.ts:17 | none found | AgeAssessmentLesson, ApprovalRequest, AuditEvent, Notification, User | exact |

## Pages

None found.

## Files by layer

| File | Layer |
|---|---|
| app/admin/assessments/[levelId]/AssessmentLevelDetailClient.tsx | frontend |
| app/api/v1/lessons/[lessonId]/centre-copy/route.ts | router |
| app/api/v1/lessons/[lessonId]/plan/route.ts | router |
| app/api/v1/lessons/[lessonId]/route.ts | router |
| app/api/v1/lessons/[lessonId]/suggestions/route.ts | router |
| components/curriculum/CentreLessonActions.tsx | frontend |
| lib/audit.ts | service |
| lib/curriculum/centre-lessons-db.ts | service |
| lib/curriculum/lesson-suggestions.ts | service |
| lib/exercises.ts | service |
| lib/notifications-db.ts | service |
| prisma/migrations/20260412232000_baseline_existing_schema/migration.sql | model |
| prisma/migrations/20260412232500_remove_legacy_unmanaged_tables/migration.sql | model |
| prisma/migrations/20260413011500_restore_assessment_and_admin_logs/migration.sql | model |
| prisma/migrations/20261201020000_centre_curriculum_timezone_decimal_amounts/migration.sql | model |
| prisma/migrations/20261201050000_session_plan/migration.sql | model |
| prisma/migrations/20261201060000_remove_legacy_level_exercises/migration.sql | model |
| prisma/migrations/20261208160000_plan_item_carry_over/migration.sql | model |
| prisma/migrations/20261209150000_skill_map/migration.sql | model |
| prisma/migrations/20261210100000_people_management/migration.sql | model |
| prisma/migrations/20261214090000_forgot_password/migration.sql | model |
| prisma/migrations/20261216090000_notification_settled_at/migration.sql | model |
| prisma/migrations/20261217090000_notification_user_created_index/migration.sql | model |
| prisma/schema.prisma | model |

## Gaps

| Code | Severity | Evidence | Message |
|---|---|---|---|
| API_HANDLER_WITHOUT_STATIC_CALLER | info | app/api/v1/lessons/[lessonId]/plan/route.ts | No static frontend caller was found for PUT /api/v1/lessons/{dynamic}/plan. |
| API_HANDLER_WITHOUT_STATIC_CALLER | info | app/api/v1/lessons/[lessonId]/route.ts | No static frontend caller was found for GET /api/v1/lessons/{dynamic}. |
| API_HANDLER_WITHOUT_STATIC_CALLER | info | app/api/v1/lessons/[lessonId]/suggestions/route.ts | No static frontend caller was found for POST /api/v1/lessons/{dynamic}/suggestions. |
| DYNAMIC_HTTP_REQUEST | info | components/curriculum/CentreLessonActions.tsx:29 | HTTP URL or method requires runtime values. |

## Debugging plan

These are static trace candidates. Repository Lens adds no logger, span, dependency or build hook to the application.

Start with `repolens analyze --query lessons`. If you add runtime telemetry, carry one trace or request id across the client, handler and store boundaries; record route templates, status, duration and error class, and exclude bodies, authorization headers, cookies and secrets.

| Request | Direction | Static chain | First check | Resolution |
|---|---|---|---|---|
| `DELETE /api/v1/lessons/{lessonId}/centre-copy` | feature endpoint | components/curriculum/CentreLessonActions.tsx:29 → DELETE /api/v1/lessons/{lessonId}/centre-copy → app/api/v1/lessons/[lessonId]/centre-copy/route.ts:34 → AgeAssessmentLesson → AuditEvent → Exercise → SessionPlanItem | the client and handler locations, then each store boundary | exact |
| `PATCH /api/v1/lessons/{lessonId}` | feature endpoint | app/admin/assessments/[levelId]/AssessmentLevelDetailClient.tsx:238 → PATCH /api/v1/lessons/{lessonId} → app/api/v1/lessons/[lessonId]/route.ts:26 → AgeAssessmentLesson → AuditEvent → Exercise | the client and handler locations, then each store boundary | exact |
| `GET /api/v1/lessons/{lessonId}` | feature endpoint | no static caller found → GET /api/v1/lessons/{lessonId} → app/api/v1/lessons/[lessonId]/route.ts:174 → AgeAssessmentLesson | the client and handler locations, then each store boundary | exact |
| `POST /api/v1/lessons/{lessonId}/centre-copy` | feature endpoint | components/curriculum/CentreLessonActions.tsx:29 → POST /api/v1/lessons/{lessonId}/centre-copy → app/api/v1/lessons/[lessonId]/centre-copy/route.ts:17 → AgeAssessmentLesson → AuditEvent → Exercise → SessionPlanItem | the client and handler locations, then each store boundary | exact |
| `PUT /api/v1/lessons/{lessonId}/plan` | feature endpoint | no static caller found → PUT /api/v1/lessons/{lessonId}/plan → app/api/v1/lessons/[lessonId]/plan/route.ts:17 → AgeAssessmentLesson → AuditEvent → Exercise | the client and handler locations, then each store boundary | exact |
| `POST /api/v1/lessons/{lessonId}/suggestions` | feature endpoint | no static caller found → POST /api/v1/lessons/{lessonId}/suggestions → app/api/v1/lessons/[lessonId]/suggestions/route.ts:17 → AgeAssessmentLesson → ApprovalRequest → AuditEvent → Notification → User | the client and handler locations, then each store boundary | exact |

## Not known from the source

- Business purpose and rules: the source shows what the code touches, not why.
- Authorization: middleware, guards and server-action checks are not modelled.
- Request and response shapes the source does not declare as models.
- Runtime behaviour: which branches run, feature flags, environment configuration.
