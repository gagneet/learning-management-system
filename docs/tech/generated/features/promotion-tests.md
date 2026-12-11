<!-- produced by repolens 0.3.0 caa2bc821d20 source 8cf541b77cd0 extras sqlglot,tree-sitter -->
# Feature group: promotion-tests

A feature group is a route area named by its first path segment, not a business feature. Rename it and write its purpose; the facts below are what the source shows.

> The analysis was incomplete, so this page may miss evidence. See index.md.

```mermaid
mindmap
  root(("promotion-tests"))
    m1["API"]
      m2["GET /api/v1/promotion-tests/#123;id#125;/attempts"]
      m3["POST /api/v1/promotion-tests/#123;id#125;/attempts"]
      m4["POST /api/v1/promotion-tests"]
      m5["PATCH /api/v1/promotion-tests/#123;id#125;"]
      m6["GET /api/v1/promotion-tests"]
      m7["GET /api/v1/promotion-tests/#123;id#125;"]
    m8["Code: router"]
      m9["app/api/v1/promotion-tests/#91;id#93;/attempts/route.ts"]
      m10["app/api/v1/promotion-tests/#91;id#93;/route.ts"]
      m11["app/api/v1/promotion-tests/route.ts"]
    m12["Code: service"]
      m13["lib/academic/curriculum.ts"]
      m14["lib/audit.ts"]
      m15["lib/gamification-utils.ts"]
      m16["lib/notifications-db.ts"]
    m17["Code: model"]
      m18["prisma/migrations/20260412232000_baseline_existing_schema/migration.sql"]
      m19["prisma/migrations/20260412232500_remove_legacy_unmanaged_tables/migration.sql"]
      m20["prisma/migrations/20260413011500_restore_assessment_and_admin_logs/migration.sql"]
      m21["prisma/migrations/20261201020000_centre_curriculum_timezone_decimal_amounts/migr"]
      m22["prisma/migrations/20261201060000_remove_legacy_level_exercises/migration.sql"]
      m23["prisma/migrations/20261202090000_gamification_consolidate/migration.sql"]
      m24["prisma/migrations/20261209150000_skill_map/migration.sql"]
      m25["prisma/migrations/20261210100000_people_management/migration.sql"]
      m26["prisma/migrations/20261214090000_forgot_password/migration.sql"]
      m27["prisma/migrations/20261216090000_notification_settled_at/migration.sql"]
      m28["prisma/schema.prisma"]
    m29["Code: frontend"]
      m30["app/admin/assessments/#91;levelId#93;/AssessmentLevelDetailClient.tsx"]
      m31["app/dashboard/tutor/students/#91;studentId#93;/promote/PromoteStudentClient.tsx"]
    m32["Stores"]
      m33["AgePromotionTest (PostgreSQL table)"]
      m34["User (PostgreSQL table)"]
      m35["AgePromotionAttempt (PostgreSQL table)"]
      m36["XPTransaction (PostgreSQL table)"]
      m37["GamificationProfile (PostgreSQL table)"]
      m38["StudentAgeAssessment (PostgreSQL table)"]
      m39["Notification (PostgreSQL table)"]
      m40["AssessmentAge (PostgreSQL table)"]
      m41["AuditEvent (PostgreSQL table)"]
      m42["AgeAssessmentLesson (PostgreSQL table)"]
      m43["AgeAssessmentHistory (PostgreSQL table)"]
    m44["Gaps"]
      m45["API_HANDLER_WITHOUT_STATIC_CALLER app/api/v1/promotion-tests/#91;id#93;/attempts/route"]
      m46["API_HANDLER_WITHOUT_STATIC_CALLER app/api/v1/promotion-tests/#91;id#93;/route.ts"]
      m47["API_HANDLER_WITHOUT_STATIC_CALLER app/api/v1/promotion-tests/#91;id#93;/route.ts"]
      m48["API_HANDLER_WITHOUT_STATIC_CALLER app/api/v1/promotion-tests/route.ts"]
```

## Endpoints

| Method | Path | Handler | Callers | Stores | Resolution |
|---|---|---|---|---|---|
| GET | `/api/v1/promotion-tests/{id}/attempts` | app/api/v1/promotion-tests/[id]/attempts/route.ts:124 | none found | AgePromotionAttempt, AgePromotionTest, User | exact |
| POST | `/api/v1/promotion-tests/{id}/attempts` | app/api/v1/promotion-tests/[id]/attempts/route.ts:255 | app/dashboard/tutor/students/[studentId]/promote/PromoteStudentClient.tsx:146 | AgeAssessmentHistory, AgeAssessmentLesson, AgePromotionAttempt, AgePromotionTest, AssessmentAge, AuditEvent, GamificationProfile, Notification, StudentAgeAssessment, XPTransaction | exact |
| POST | `/api/v1/promotion-tests` | app/api/v1/promotion-tests/route.ts:134 | app/admin/assessments/[levelId]/AssessmentLevelDetailClient.tsx:733 | AgePromotionTest, AssessmentAge, AuditEvent | exact |
| PATCH | `/api/v1/promotion-tests/{id}` | app/api/v1/promotion-tests/[id]/route.ts:117 | none found | AgePromotionTest, AuditEvent | exact |
| GET | `/api/v1/promotion-tests` | app/api/v1/promotion-tests/route.ts:38 | none found | AgePromotionTest | exact |
| GET | `/api/v1/promotion-tests/{id}` | app/api/v1/promotion-tests/[id]/route.ts:36 | none found | AgePromotionTest | exact |

## Pages

None found.

## Files by layer

| File | Layer |
|---|---|
| app/admin/assessments/[levelId]/AssessmentLevelDetailClient.tsx | frontend |
| app/api/v1/promotion-tests/[id]/attempts/route.ts | router |
| app/api/v1/promotion-tests/[id]/route.ts | router |
| app/api/v1/promotion-tests/route.ts | router |
| app/dashboard/tutor/students/[studentId]/promote/PromoteStudentClient.tsx | frontend |
| lib/academic/curriculum.ts | service |
| lib/audit.ts | service |
| lib/gamification-utils.ts | service |
| lib/notifications-db.ts | service |
| prisma/migrations/20260412232000_baseline_existing_schema/migration.sql | model |
| prisma/migrations/20260412232500_remove_legacy_unmanaged_tables/migration.sql | model |
| prisma/migrations/20260413011500_restore_assessment_and_admin_logs/migration.sql | model |
| prisma/migrations/20261201020000_centre_curriculum_timezone_decimal_amounts/migration.sql | model |
| prisma/migrations/20261201060000_remove_legacy_level_exercises/migration.sql | model |
| prisma/migrations/20261202090000_gamification_consolidate/migration.sql | model |
| prisma/migrations/20261209150000_skill_map/migration.sql | model |
| prisma/migrations/20261210100000_people_management/migration.sql | model |
| prisma/migrations/20261214090000_forgot_password/migration.sql | model |
| prisma/migrations/20261216090000_notification_settled_at/migration.sql | model |
| prisma/schema.prisma | model |

## Gaps

| Code | Severity | Evidence | Message |
|---|---|---|---|
| API_HANDLER_WITHOUT_STATIC_CALLER | info | app/api/v1/promotion-tests/[id]/attempts/route.ts | No static frontend caller was found for GET /api/v1/promotion-tests/{dynamic}/attempts. |
| API_HANDLER_WITHOUT_STATIC_CALLER | info | app/api/v1/promotion-tests/[id]/route.ts | No static frontend caller was found for GET /api/v1/promotion-tests/{dynamic}. |
| API_HANDLER_WITHOUT_STATIC_CALLER | info | app/api/v1/promotion-tests/[id]/route.ts | No static frontend caller was found for PATCH /api/v1/promotion-tests/{dynamic}. |
| API_HANDLER_WITHOUT_STATIC_CALLER | info | app/api/v1/promotion-tests/route.ts | No static frontend caller was found for GET /api/v1/promotion-tests. |

## Debugging plan

These are static trace candidates. Repository Lens adds no logger, span, dependency or build hook to the application.

Start with `repolens analyze --query promotion-tests`. If you add runtime telemetry, carry one trace or request id across the client, handler and store boundaries; record route templates, status, duration and error class, and exclude bodies, authorization headers, cookies and secrets.

| Request | Direction | Static chain | First check | Resolution |
|---|---|---|---|---|
| `GET /api/v1/promotion-tests/{id}/attempts` | feature endpoint | no static caller found → GET /api/v1/promotion-tests/{id}/attempts → app/api/v1/promotion-tests/[id]/attempts/route.ts:124 → AgePromotionAttempt → AgePromotionTest → User | the client and handler locations, then each store boundary | exact |
| `POST /api/v1/promotion-tests/{id}/attempts` | feature endpoint | app/dashboard/tutor/students/[studentId]/promote/PromoteStudentClient.tsx:146 → POST /api/v1/promotion-tests/{id}/attempts → app/api/v1/promotion-tests/[id]/attempts/route.ts:255 → AgeAssessmentHistory → AgeAssessmentLesson → AgePromotionAttempt → AgePromotionTest → AssessmentAge → AuditEvent → GamificationProfile → Notification → StudentAgeAssessment → XPTransaction | the client and handler locations, then each store boundary | exact |
| `POST /api/v1/promotion-tests` | feature endpoint | app/admin/assessments/[levelId]/AssessmentLevelDetailClient.tsx:733 → POST /api/v1/promotion-tests → app/api/v1/promotion-tests/route.ts:134 → AgePromotionTest → AssessmentAge → AuditEvent | the client and handler locations, then each store boundary | exact |
| `PATCH /api/v1/promotion-tests/{id}` | feature endpoint | no static caller found → PATCH /api/v1/promotion-tests/{id} → app/api/v1/promotion-tests/[id]/route.ts:117 → AgePromotionTest → AuditEvent | the client and handler locations, then each store boundary | exact |
| `GET /api/v1/promotion-tests` | feature endpoint | no static caller found → GET /api/v1/promotion-tests → app/api/v1/promotion-tests/route.ts:38 → AgePromotionTest | the client and handler locations, then each store boundary | exact |
| `GET /api/v1/promotion-tests/{id}` | feature endpoint | no static caller found → GET /api/v1/promotion-tests/{id} → app/api/v1/promotion-tests/[id]/route.ts:36 → AgePromotionTest | the client and handler locations, then each store boundary | exact |

## Not known from the source

- Business purpose and rules: the source shows what the code touches, not why.
- Authorization: middleware, guards and server-action checks are not modelled.
- Request and response shapes the source does not declare as models.
- Runtime behaviour: which branches run, feature flags, environment configuration.
