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
      m14["lib/academic/promotion-attempt-db.ts"]
      m15["lib/audit.ts"]
      m16["lib/gamification-utils.ts"]
      m17["lib/marking/ownership-db.ts"]
      m18["lib/notifications-db.ts"]
      m19["lib/request-cache.ts"]
      m20["lib/tutor-student-access.ts"]
    m21["Code: model"]
      m22["prisma/migrations/20260412232000_baseline_existing_schema/migration.sql"]
      m23["prisma/migrations/20260412232500_remove_legacy_unmanaged_tables/migration.sql"]
      m24["prisma/migrations/20260413011500_restore_assessment_and_admin_logs/migration.sql"]
      m25["prisma/migrations/20261201020000_centre_curriculum_timezone_decimal_amounts/migr"]
      m26["prisma/migrations/20261201060000_remove_legacy_level_exercises/migration.sql"]
      m27["prisma/migrations/20261202090000_gamification_consolidate/migration.sql"]
      m28["prisma/migrations/20261209150000_skill_map/migration.sql"]
      m29["prisma/migrations/20261210100000_people_management/migration.sql"]
      m30["prisma/migrations/20261214090000_forgot_password/migration.sql"]
      m31["prisma/migrations/20261216090000_notification_settled_at/migration.sql"]
      m32["prisma/migrations/20261217090000_notification_user_created_index/migration.sql"]
      m33["prisma/schema.prisma"]
    m34["Code: frontend"]
      m35["app/dashboard/tutor/students/#91;studentId#93;/promote/PromoteStudentClient.tsx"]
    m36["Stores"]
      m37["AgePromotionTest (PostgreSQL table)"]
      m38["User (PostgreSQL table)"]
      m39["AgePromotionAttempt (PostgreSQL table)"]
      m40["Center (PostgreSQL table)"]
      m41["XPTransaction (PostgreSQL table)"]
      m42["GamificationProfile (PostgreSQL table)"]
      m43["StudentAgeAssessment (PostgreSQL table)"]
      m44["Notification (PostgreSQL table)"]
      m45["AuditEvent (PostgreSQL table)"]
      m46["AgeAssessmentLesson (PostgreSQL table)"]
      m47["AgeAssessmentHistory (PostgreSQL table)"]
      m48["AssessmentAge (PostgreSQL table)"]
    m49["Gaps"]
      m50["API_HANDLER_WITHOUT_STATIC_CALLER app/api/v1/promotion-tests/#91;id#93;/attempts/route"]
      m51["API_HANDLER_WITHOUT_STATIC_CALLER app/api/v1/promotion-tests/#91;id#93;/route.ts"]
      m52["API_HANDLER_WITHOUT_STATIC_CALLER app/api/v1/promotion-tests/#91;id#93;/route.ts"]
      m53["API_HANDLER_WITHOUT_STATIC_CALLER app/api/v1/promotion-tests/route.ts"]
      m54["API_HANDLER_WITHOUT_STATIC_CALLER app/api/v1/promotion-tests/route.ts"]
```

## Endpoints

| Method | Path | Handler | Callers | Stores | Resolution |
|---|---|---|---|---|---|
| GET | `/api/v1/promotion-tests/{id}/attempts` | app/api/v1/promotion-tests/[id]/attempts/route.ts:99 | none found | AgePromotionAttempt, AgePromotionTest, Center, User | exact |
| POST | `/api/v1/promotion-tests/{id}/attempts` | app/api/v1/promotion-tests/[id]/attempts/route.ts:236 | app/dashboard/tutor/students/[studentId]/promote/PromoteStudentClient.tsx:143 | AgeAssessmentHistory, AgeAssessmentLesson, AgePromotionAttempt, AgePromotionTest, AssessmentAge, AuditEvent, Center, GamificationProfile, Notification, StudentAgeAssessment, User, XPTransaction | exact |
| POST | `/api/v1/promotion-tests` | app/api/v1/promotion-tests/route.ts:129 | none found | AgePromotionTest, AssessmentAge, AuditEvent | exact |
| PATCH | `/api/v1/promotion-tests/{id}` | app/api/v1/promotion-tests/[id]/route.ts:123 | none found | AgePromotionAttempt, AgePromotionTest, AuditEvent | exact |
| GET | `/api/v1/promotion-tests` | app/api/v1/promotion-tests/route.ts:38 | none found | AgePromotionTest | exact |
| GET | `/api/v1/promotion-tests/{id}` | app/api/v1/promotion-tests/[id]/route.ts:33 | none found | AgePromotionTest | exact |

## Pages

None found.

## Files by layer

| File | Layer |
|---|---|
| app/api/v1/promotion-tests/[id]/attempts/route.ts | router |
| app/api/v1/promotion-tests/[id]/route.ts | router |
| app/api/v1/promotion-tests/route.ts | router |
| app/dashboard/tutor/students/[studentId]/promote/PromoteStudentClient.tsx | frontend |
| lib/academic/curriculum.ts | service |
| lib/academic/promotion-attempt-db.ts | service |
| lib/audit.ts | service |
| lib/gamification-utils.ts | service |
| lib/marking/ownership-db.ts | service |
| lib/notifications-db.ts | service |
| lib/request-cache.ts | service |
| lib/tutor-student-access.ts | service |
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
| prisma/migrations/20261217090000_notification_user_created_index/migration.sql | model |
| prisma/schema.prisma | model |

## Gaps

| Code | Severity | Evidence | Message |
|---|---|---|---|
| API_HANDLER_WITHOUT_STATIC_CALLER | info | app/api/v1/promotion-tests/[id]/attempts/route.ts | No static frontend caller was found for GET /api/v1/promotion-tests/{dynamic}/attempts. |
| API_HANDLER_WITHOUT_STATIC_CALLER | info | app/api/v1/promotion-tests/[id]/route.ts | No static frontend caller was found for GET /api/v1/promotion-tests/{dynamic}. |
| API_HANDLER_WITHOUT_STATIC_CALLER | info | app/api/v1/promotion-tests/[id]/route.ts | No static frontend caller was found for PATCH /api/v1/promotion-tests/{dynamic}. |
| API_HANDLER_WITHOUT_STATIC_CALLER | info | app/api/v1/promotion-tests/route.ts | No static frontend caller was found for GET /api/v1/promotion-tests. |
| API_HANDLER_WITHOUT_STATIC_CALLER | info | app/api/v1/promotion-tests/route.ts | No static frontend caller was found for POST /api/v1/promotion-tests. |

## Debugging plan

These are static trace candidates. Repository Lens adds no logger, span, dependency or build hook to the application.

Start with `repolens analyze --query promotion-tests`. If you add runtime telemetry, carry one trace or request id across the client, handler and store boundaries; record route templates, status, duration and error class, and exclude bodies, authorization headers, cookies and secrets.

| Request | Direction | Static chain | First check | Resolution |
|---|---|---|---|---|
| `GET /api/v1/promotion-tests/{id}/attempts` | feature endpoint | no static caller found → GET /api/v1/promotion-tests/{id}/attempts → app/api/v1/promotion-tests/[id]/attempts/route.ts:99 → AgePromotionAttempt → AgePromotionTest → Center → User | the client and handler locations, then each store boundary | exact |
| `POST /api/v1/promotion-tests/{id}/attempts` | feature endpoint | app/dashboard/tutor/students/[studentId]/promote/PromoteStudentClient.tsx:143 → POST /api/v1/promotion-tests/{id}/attempts → app/api/v1/promotion-tests/[id]/attempts/route.ts:236 → AgeAssessmentHistory → AgeAssessmentLesson → AgePromotionAttempt → AgePromotionTest → AssessmentAge → AuditEvent → Center → GamificationProfile → Notification → StudentAgeAssessment → User → XPTransaction | the client and handler locations, then each store boundary | exact |
| `POST /api/v1/promotion-tests` | feature endpoint | no static caller found → POST /api/v1/promotion-tests → app/api/v1/promotion-tests/route.ts:129 → AgePromotionTest → AssessmentAge → AuditEvent | the client and handler locations, then each store boundary | exact |
| `PATCH /api/v1/promotion-tests/{id}` | feature endpoint | no static caller found → PATCH /api/v1/promotion-tests/{id} → app/api/v1/promotion-tests/[id]/route.ts:123 → AgePromotionAttempt → AgePromotionTest → AuditEvent | the client and handler locations, then each store boundary | exact |
| `GET /api/v1/promotion-tests` | feature endpoint | no static caller found → GET /api/v1/promotion-tests → app/api/v1/promotion-tests/route.ts:38 → AgePromotionTest | the client and handler locations, then each store boundary | exact |
| `GET /api/v1/promotion-tests/{id}` | feature endpoint | no static caller found → GET /api/v1/promotion-tests/{id} → app/api/v1/promotion-tests/[id]/route.ts:33 → AgePromotionTest | the client and handler locations, then each store boundary | exact |

## Not known from the source

- Business purpose and rules: the source shows what the code touches, not why.
- Authorization: middleware, guards and server-action checks are not modelled.
- Request and response shapes the source does not declare as models.
- Runtime behaviour: which branches run, feature flags, environment configuration.
