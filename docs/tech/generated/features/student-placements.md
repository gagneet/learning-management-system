<!-- produced by repolens 0.3.0 caa2bc821d20 source 8cf541b77cd0 extras sqlglot,tree-sitter -->
# Feature group: student-placements

A feature group is a route area named by its first path segment, not a business feature. Rename it and write its purpose; the facts below are what the source shows.

> The analysis was incomplete, so this page may miss evidence. See index.md.

```mermaid
mindmap
  root(("student-placements"))
    m1["API"]
      m2["GET /api/v1/student-placements"]
      m3["POST /api/v1/student-placements/bulk"]
      m4["GET /api/v1/student-placements/#123;id#125;/lesson-completions"]
      m5["POST /api/v1/student-placements"]
      m6["GET /api/v1/student-placements/#123;id#125;"]
      m7["POST /api/v1/student-placements/#123;id#125;/lesson-completions"]
      m8["PATCH /api/v1/student-placements/#123;id#125;"]
    m9["Code: router"]
      m10["app/api/v1/student-placements/#91;id#93;/lesson-completions/route.ts"]
      m11["app/api/v1/student-placements/#91;id#93;/route.ts"]
      m12["app/api/v1/student-placements/bulk/route.ts"]
      m13["app/api/v1/student-placements/route.ts"]
    m14["Code: service"]
      m15["lib/academic/curriculum.ts"]
      m16["lib/academic/lesson-progress.ts"]
      m17["lib/academic/promotion-readiness-db.ts"]
      m18["lib/audit.ts"]
      m19["lib/gamification-utils.ts"]
      m20["lib/marking/ownership-db.ts"]
      m21["lib/notifications-db.ts"]
      m22["lib/request-cache.ts"]
      m23["lib/rewards/badges.ts"]
      m24["lib/tutor-student-access.ts"]
      m25["lib/tutoring/mastery-rules-db.ts"]
    m26["Code: model"]
      m27["prisma/migrations/20260412232000_baseline_existing_schema/migration.sql"]
      m28["prisma/migrations/20260412232500_remove_legacy_unmanaged_tables/migration.sql"]
      m29["prisma/migrations/20260413011500_restore_assessment_and_admin_logs/migration.sql"]
      m30["prisma/migrations/20261201020000_centre_curriculum_timezone_decimal_amounts/migr"]
      m31["prisma/migrations/20261201030000_tutoring_group_size/migration.sql"]
      m32["prisma/migrations/20261201060000_remove_legacy_level_exercises/migration.sql"]
      m33["prisma/migrations/20261201150000_spelling_age/migration.sql"]
      m34["prisma/migrations/20261202090000_gamification_consolidate/migration.sql"]
      m35["prisma/migrations/20261202120000_assessor_role/migration.sql"]
      m36["prisma/migrations/20261208140000_session_wrap_up/migration.sql"]
      m37["prisma/migrations/20261209130000_attendance_location/migration.sql"]
      m38["prisma/migrations/20261209140000_attendance_parent_notice/migration.sql"]
      m39["prisma/migrations/20261209143000_academic_profile_mastery_rules/migration.sql"]
      m40["prisma/migrations/20261209150000_skill_map/migration.sql"]
      m41["prisma/migrations/20261210100000_people_management/migration.sql"]
      m42["prisma/migrations/20261214090000_forgot_password/migration.sql"]
      m43["prisma/migrations/20261216090000_notification_settled_at/migration.sql"]
      m44["prisma/migrations/20261217090000_notification_user_created_index/migration.sql"]
      m45["prisma/schema.prisma"]
    m46["Code: frontend"]
      m47["app/dashboard/student/assessment/#91;placementId#93;/lesson/#91;lessonId#93;/LessonDetailCli"]
      m48["app/dashboard/tutor/assessment/AssessmentGridClient.tsx"]
      m49["app/dashboard/tutor/marking/TutorMarkingQueue.tsx"]
    m50["Stores"]
      m51["User (PostgreSQL table)"]
      m52["StudentAgeAssessment (PostgreSQL table)"]
      m53["Center (PostgreSQL table)"]
      m54["AssessmentAge (PostgreSQL table)"]
      m55["AuditEvent (PostgreSQL table)"]
      m56["AgeAssessmentHistory (PostgreSQL table)"]
      m57["AgeLessonCompletion (PostgreSQL table)"]
      m58["XPTransaction (PostgreSQL table)"]
      m59["GamificationProfile (PostgreSQL table)"]
      m60["AgeAssessmentLesson (PostgreSQL table)"]
      m61["CatchUpPackage (PostgreSQL table)"]
      m62["SessionOutcome (PostgreSQL table)"]
      m63["AttendanceRecord (PostgreSQL table)"]
      m64["AcademicProfile (PostgreSQL table)"]
      m65["Notification (PostgreSQL table)"]
      m66["PlatformSetting (PostgreSQL table)"]
      m67["Session (PostgreSQL table)"]
      m68["WorkMark (PostgreSQL table)"]
      m69["AgePromotionTest (PostgreSQL table)"]
      m70["BadgeDefinition (PostgreSQL table)"]
      m71["BadgeAward (PostgreSQL table)"]
    m72["Gaps"]
      m73["API_HANDLER_WITHOUT_STATIC_CALLER app/api/v1/student-placements/#91;id#93;/lesson-comp"]
      m74["API_HANDLER_WITHOUT_STATIC_CALLER app/api/v1/student-placements/#91;id#93;/route.ts"]
      m75["API_HANDLER_WITHOUT_STATIC_CALLER app/api/v1/student-placements/#91;id#93;/route.ts"]
      m76["API_HANDLER_WITHOUT_STATIC_CALLER app/api/v1/student-placements/route.ts"]
```

## Endpoints

| Method | Path | Handler | Callers | Stores | Resolution |
|---|---|---|---|---|---|
| GET | `/api/v1/student-placements` | app/api/v1/student-placements/route.ts:13 | none found | StudentAgeAssessment, User | exact |
| POST | `/api/v1/student-placements/bulk` | app/api/v1/student-placements/bulk/route.ts:30 | app/dashboard/tutor/assessment/AssessmentGridClient.tsx:130 | AgeAssessmentHistory, AssessmentAge, AuditEvent, Center, StudentAgeAssessment, User | exact |
| GET | `/api/v1/student-placements/{id}/lesson-completions` | app/api/v1/student-placements/[id]/lesson-completions/route.ts:27 | none found | AgeLessonCompletion, Center, StudentAgeAssessment, User | exact |
| POST | `/api/v1/student-placements` | app/api/v1/student-placements/route.ts:128 | none found | AgeAssessmentHistory, AssessmentAge, AuditEvent, StudentAgeAssessment, User | exact |
| GET | `/api/v1/student-placements/{id}` | app/api/v1/student-placements/[id]/route.ts:21 | none found | Center, StudentAgeAssessment, User | exact |
| POST | `/api/v1/student-placements/{id}/lesson-completions` | app/api/v1/student-placements/[id]/lesson-completions/route.ts:121 | app/dashboard/student/assessment/[placementId]/lesson/[lessonId]/LessonDetailClient.tsx:120, app/dashboard/tutor/marking/TutorMarkingQueue.tsx:274 | AcademicProfile, AgeAssessmentHistory, AgeAssessmentLesson, AgeLessonCompletion, AgePromotionTest, AttendanceRecord, AuditEvent, BadgeAward, BadgeDefinition, CatchUpPackage, Center, GamificationProfile, Notification, PlatformSetting, Session, SessionOutcome, StudentAgeAssessment, User, WorkMark, XPTransaction | exact |
| PATCH | `/api/v1/student-placements/{id}` | app/api/v1/student-placements/[id]/route.ts:194 | none found | AgeAssessmentHistory, AssessmentAge, AuditEvent, StudentAgeAssessment | exact |

## Pages

None found.

## Files by layer

| File | Layer |
|---|---|
| app/api/v1/student-placements/[id]/lesson-completions/route.ts | router |
| app/api/v1/student-placements/[id]/route.ts | router |
| app/api/v1/student-placements/bulk/route.ts | router |
| app/api/v1/student-placements/route.ts | router |
| app/dashboard/student/assessment/[placementId]/lesson/[lessonId]/LessonDetailClient.tsx | frontend |
| app/dashboard/tutor/assessment/AssessmentGridClient.tsx | frontend |
| app/dashboard/tutor/marking/TutorMarkingQueue.tsx | frontend |
| lib/academic/curriculum.ts | service |
| lib/academic/lesson-progress.ts | service |
| lib/academic/promotion-readiness-db.ts | service |
| lib/audit.ts | service |
| lib/gamification-utils.ts | service |
| lib/marking/ownership-db.ts | service |
| lib/notifications-db.ts | service |
| lib/request-cache.ts | service |
| lib/rewards/badges.ts | service |
| lib/tutor-student-access.ts | service |
| lib/tutoring/mastery-rules-db.ts | service |
| prisma/migrations/20260412232000_baseline_existing_schema/migration.sql | model |
| prisma/migrations/20260412232500_remove_legacy_unmanaged_tables/migration.sql | model |
| prisma/migrations/20260413011500_restore_assessment_and_admin_logs/migration.sql | model |
| prisma/migrations/20261201020000_centre_curriculum_timezone_decimal_amounts/migration.sql | model |
| prisma/migrations/20261201030000_tutoring_group_size/migration.sql | model |
| prisma/migrations/20261201060000_remove_legacy_level_exercises/migration.sql | model |
| prisma/migrations/20261201150000_spelling_age/migration.sql | model |
| prisma/migrations/20261202090000_gamification_consolidate/migration.sql | model |
| prisma/migrations/20261202120000_assessor_role/migration.sql | model |
| prisma/migrations/20261208140000_session_wrap_up/migration.sql | model |
| prisma/migrations/20261209130000_attendance_location/migration.sql | model |
| prisma/migrations/20261209140000_attendance_parent_notice/migration.sql | model |
| prisma/migrations/20261209143000_academic_profile_mastery_rules/migration.sql | model |
| prisma/migrations/20261209150000_skill_map/migration.sql | model |
| prisma/migrations/20261210100000_people_management/migration.sql | model |
| prisma/migrations/20261214090000_forgot_password/migration.sql | model |
| prisma/migrations/20261216090000_notification_settled_at/migration.sql | model |
| prisma/migrations/20261217090000_notification_user_created_index/migration.sql | model |
| prisma/schema.prisma | model |

## Gaps

| Code | Severity | Evidence | Message |
|---|---|---|---|
| API_HANDLER_WITHOUT_STATIC_CALLER | info | app/api/v1/student-placements/[id]/lesson-completions/route.ts | No static frontend caller was found for GET /api/v1/student-placements/{dynamic}/lesson-completions. |
| API_HANDLER_WITHOUT_STATIC_CALLER | info | app/api/v1/student-placements/[id]/route.ts | No static frontend caller was found for GET /api/v1/student-placements/{dynamic}. |
| API_HANDLER_WITHOUT_STATIC_CALLER | info | app/api/v1/student-placements/[id]/route.ts | No static frontend caller was found for PATCH /api/v1/student-placements/{dynamic}. |
| API_HANDLER_WITHOUT_STATIC_CALLER | info | app/api/v1/student-placements/route.ts | No static frontend caller was found for POST /api/v1/student-placements. |

## Debugging plan

These are static trace candidates. Repository Lens adds no logger, span, dependency or build hook to the application.

Start with `repolens analyze --query student-placements`. If you add runtime telemetry, carry one trace or request id across the client, handler and store boundaries; record route templates, status, duration and error class, and exclude bodies, authorization headers, cookies and secrets.

| Request | Direction | Static chain | First check | Resolution |
|---|---|---|---|---|
| `GET /api/v1/student-placements` | feature endpoint | no static caller found → GET /api/v1/student-placements → app/api/v1/student-placements/route.ts:13 → StudentAgeAssessment → User | the client and handler locations, then each store boundary | exact |
| `POST /api/v1/student-placements/bulk` | feature endpoint | app/dashboard/tutor/assessment/AssessmentGridClient.tsx:130 → POST /api/v1/student-placements/bulk → app/api/v1/student-placements/bulk/route.ts:30 → AgeAssessmentHistory → AssessmentAge → AuditEvent → Center → StudentAgeAssessment → User | the client and handler locations, then each store boundary | exact |
| `GET /api/v1/student-placements/{id}/lesson-completions` | feature endpoint | no static caller found → GET /api/v1/student-placements/{id}/lesson-completions → app/api/v1/student-placements/[id]/lesson-completions/route.ts:27 → AgeLessonCompletion → Center → StudentAgeAssessment → User | the client and handler locations, then each store boundary | exact |
| `POST /api/v1/student-placements` | feature endpoint | no static caller found → POST /api/v1/student-placements → app/api/v1/student-placements/route.ts:128 → AgeAssessmentHistory → AssessmentAge → AuditEvent → StudentAgeAssessment → User | the client and handler locations, then each store boundary | exact |
| `GET /api/v1/student-placements/{id}` | feature endpoint | no static caller found → GET /api/v1/student-placements/{id} → app/api/v1/student-placements/[id]/route.ts:21 → Center → StudentAgeAssessment → User | the client and handler locations, then each store boundary | exact |
| `POST /api/v1/student-placements/{id}/lesson-completions` | feature endpoint | app/dashboard/student/assessment/[placementId]/lesson/[lessonId]/LessonDetailClient.tsx:120 → app/dashboard/tutor/marking/TutorMarkingQueue.tsx:274 → POST /api/v1/student-placements/{id}/lesson-completions → app/api/v1/student-placements/[id]/lesson-completions/route.ts:121 → AcademicProfile → AgeAssessmentHistory → AgeAssessmentLesson → AgeLessonCompletion → AgePromotionTest → AttendanceRecord → AuditEvent → BadgeAward → BadgeDefinition → CatchUpPackage → Center → GamificationProfile → Notification → PlatformSetting → Session → SessionOutcome → StudentAgeAssessment → User → WorkMark → XPTransaction | the client and handler locations, then each store boundary | exact |
| `PATCH /api/v1/student-placements/{id}` | feature endpoint | no static caller found → PATCH /api/v1/student-placements/{id} → app/api/v1/student-placements/[id]/route.ts:194 → AgeAssessmentHistory → AssessmentAge → AuditEvent → StudentAgeAssessment | the client and handler locations, then each store boundary | exact |

## Not known from the source

- Business purpose and rules: the source shows what the code touches, not why.
- Authorization: middleware, guards and server-action checks are not modelled.
- Request and response shapes the source does not declare as models.
- Runtime behaviour: which branches run, feature flags, environment configuration.
