<!-- produced by repolens 0.3.0 caa2bc821d20 source 8cf541b77cd0 extras sqlglot,tree-sitter -->
# Feature group: marking-queue

A feature group is a route area named by its first path segment, not a business feature. Rename it and write its purpose; the facts below are what the source shows.

> The analysis was incomplete, so this page may miss evidence. See index.md.

```mermaid
mindmap
  root(("marking-queue"))
    m1["API"]
      m2["POST /api/v1/marking-queue/marks"]
      m3["POST /api/v1/marking-queue/claim"]
      m4["POST /api/v1/marking-queue/flag"]
      m5["GET /api/v1/marking-queue"]
    m6["Code: router"]
      m7["app/api/v1/marking-queue/claim/route.ts"]
      m8["app/api/v1/marking-queue/flag/route.ts"]
      m9["app/api/v1/marking-queue/marks/route.ts"]
      m10["app/api/v1/marking-queue/route.ts"]
    m11["Code: service"]
      m12["lib/academic/lesson-progress.ts"]
      m13["lib/academic/promotion-attempt-db.ts"]
      m14["lib/academic/promotion-readiness-db.ts"]
      m15["lib/audit.ts"]
      m16["lib/gamification-utils.ts"]
      m17["lib/marking/claim.ts"]
      m18["lib/marking/load.ts"]
      m19["lib/marking/ownership-db.ts"]
      m20["lib/marking/tutor-load.ts"]
      m21["lib/notifications-db.ts"]
      m22["lib/request-cache.ts"]
      m23["lib/rewards/badges.ts"]
      m24["lib/tutoring/mastery-rules-db.ts"]
      m25["lib/tutoring/work-record.ts"]
    m26["Code: model"]
      m27["prisma/migrations/20260412232000_baseline_existing_schema/migration.sql"]
      m28["prisma/migrations/20260412232500_remove_legacy_unmanaged_tables/migration.sql"]
      m29["prisma/migrations/20260413011500_restore_assessment_and_admin_logs/migration.sql"]
      m30["prisma/migrations/20261201020000_centre_curriculum_timezone_decimal_amounts/migr"]
      m31["prisma/migrations/20261201040000_work_record/migration.sql"]
      m32["prisma/migrations/20261201060000_remove_legacy_level_exercises/migration.sql"]
      m33["prisma/migrations/20261201090000_paper_work/migration.sql"]
      m34["prisma/migrations/20261201150000_spelling_age/migration.sql"]
      m35["prisma/migrations/20261202090000_gamification_consolidate/migration.sql"]
      m36["prisma/migrations/20261202120000_assessor_role/migration.sql"]
      m37["prisma/migrations/20261208120000_enrollment_ended/migration.sql"]
      m38["prisma/migrations/20261208140000_session_wrap_up/migration.sql"]
      m39["prisma/migrations/20261208170000_attempt_first_try/migration.sql"]
      m40["prisma/migrations/20261209130000_attendance_location/migration.sql"]
      m41["prisma/migrations/20261209140000_attendance_parent_notice/migration.sql"]
      m42["prisma/migrations/20261209143000_academic_profile_mastery_rules/migration.sql"]
      m43["prisma/migrations/20261209150000_skill_map/migration.sql"]
      m44["prisma/migrations/20261209160000_skill_checks/migration.sql"]
      m45["prisma/migrations/20261210100000_people_management/migration.sql"]
      m46["prisma/migrations/20261214090000_forgot_password/migration.sql"]
      m47["prisma/migrations/20261216090000_notification_settled_at/migration.sql"]
      m48["prisma/migrations/20261217090000_notification_user_created_index/migration.sql"]
      m49["prisma/schema.prisma"]
    m50["Code: frontend"]
      m51["app/dashboard/assessor/AssessorQueue.tsx"]
      m52["app/dashboard/tutor/marking/TutorMarkingQueue.tsx"]
    m53["Stores"]
      m54["XPTransaction (PostgreSQL table)"]
      m55["GamificationProfile (PostgreSQL table)"]
      m56["PaperWork (PostgreSQL table)"]
      m57["HomeworkAssignment (PostgreSQL table)"]
      m58["AgeLessonCompletion (PostgreSQL table)"]
      m59["AgePromotionAttempt (PostgreSQL table)"]
      m60["Center (PostgreSQL table)"]
      m61["AgeAssessmentLesson (PostgreSQL table)"]
      m62["StudentAgeAssessment (PostgreSQL table)"]
      m63["AgeAssessmentHistory (PostgreSQL table)"]
      m64["CatchUpPackage (PostgreSQL table)"]
      m65["SessionOutcome (PostgreSQL table)"]
      m66["AttendanceRecord (PostgreSQL table)"]
      m67["AcademicProfile (PostgreSQL table)"]
      m68["Notification (PostgreSQL table)"]
      m69["StudentSessionEnrollment (PostgreSQL table)"]
      m70["ActivityLog (PostgreSQL table)"]
      m71["AuditEvent (PostgreSQL table)"]
      m72["WorkMark (PostgreSQL table)"]
      m73["User (PostgreSQL table)"]
      m74["BadgeDefinition (PostgreSQL table)"]
      m75["BadgeAward (PostgreSQL table)"]
      m76["AssessmentAge (PostgreSQL table)"]
      m77["ExerciseAttempt (PostgreSQL table)"]
    m78["Gaps"]
      m79["API_HANDLER_WITHOUT_STATIC_CALLER app/api/v1/marking-queue/route.ts"]
```

## Endpoints

| Method | Path | Handler | Callers | Stores | Resolution |
|---|---|---|---|---|---|
| POST | `/api/v1/marking-queue/marks` | app/api/v1/marking-queue/marks/route.ts:19 | app/dashboard/assessor/AssessorQueue.tsx:189 | AcademicProfile, ActivityLog, AgeAssessmentHistory, AgeAssessmentLesson, AgeLessonCompletion, AgePromotionAttempt, AssessmentAge, AttendanceRecord, AuditEvent, BadgeAward, BadgeDefinition, CatchUpPackage, Center, GamificationProfile, HomeworkAssignment, Notification, PaperWork, SessionOutcome, StudentAgeAssessment, StudentSessionEnrollment, User, WorkMark, XPTransaction | exact |
| POST | `/api/v1/marking-queue/claim` | app/api/v1/marking-queue/claim/route.ts:20 | app/dashboard/assessor/AssessorQueue.tsx:167, app/dashboard/tutor/marking/TutorMarkingQueue.tsx:219 | AgeLessonCompletion, AgePromotionAttempt, AuditEvent, HomeworkAssignment, PaperWork, User, WorkMark | exact |
| POST | `/api/v1/marking-queue/flag` | app/api/v1/marking-queue/flag/route.ts:19 | app/dashboard/tutor/marking/TutorMarkingQueue.tsx:251 | AgeLessonCompletion, AuditEvent, HomeworkAssignment, PaperWork, User, WorkMark | exact |
| GET | `/api/v1/marking-queue` | app/api/v1/marking-queue/route.ts:13 | none found | AgeLessonCompletion, AgePromotionAttempt, ExerciseAttempt, HomeworkAssignment, PaperWork, User, WorkMark | exact |

## Pages

None found.

## Files by layer

| File | Layer |
|---|---|
| app/api/v1/marking-queue/claim/route.ts | router |
| app/api/v1/marking-queue/flag/route.ts | router |
| app/api/v1/marking-queue/marks/route.ts | router |
| app/api/v1/marking-queue/route.ts | router |
| app/dashboard/assessor/AssessorQueue.tsx | frontend |
| app/dashboard/tutor/marking/TutorMarkingQueue.tsx | frontend |
| lib/academic/lesson-progress.ts | service |
| lib/academic/promotion-attempt-db.ts | service |
| lib/academic/promotion-readiness-db.ts | service |
| lib/audit.ts | service |
| lib/gamification-utils.ts | service |
| lib/marking/claim.ts | service |
| lib/marking/load.ts | service |
| lib/marking/ownership-db.ts | service |
| lib/marking/tutor-load.ts | service |
| lib/notifications-db.ts | service |
| lib/request-cache.ts | service |
| lib/rewards/badges.ts | service |
| lib/tutoring/mastery-rules-db.ts | service |
| lib/tutoring/work-record.ts | service |
| prisma/migrations/20260412232000_baseline_existing_schema/migration.sql | model |
| prisma/migrations/20260412232500_remove_legacy_unmanaged_tables/migration.sql | model |
| prisma/migrations/20260413011500_restore_assessment_and_admin_logs/migration.sql | model |
| prisma/migrations/20261201020000_centre_curriculum_timezone_decimal_amounts/migration.sql | model |
| prisma/migrations/20261201040000_work_record/migration.sql | model |
| prisma/migrations/20261201060000_remove_legacy_level_exercises/migration.sql | model |
| prisma/migrations/20261201090000_paper_work/migration.sql | model |
| prisma/migrations/20261201150000_spelling_age/migration.sql | model |
| prisma/migrations/20261202090000_gamification_consolidate/migration.sql | model |
| prisma/migrations/20261202120000_assessor_role/migration.sql | model |
| prisma/migrations/20261208120000_enrollment_ended/migration.sql | model |
| prisma/migrations/20261208140000_session_wrap_up/migration.sql | model |
| prisma/migrations/20261208170000_attempt_first_try/migration.sql | model |
| prisma/migrations/20261209130000_attendance_location/migration.sql | model |
| prisma/migrations/20261209140000_attendance_parent_notice/migration.sql | model |
| prisma/migrations/20261209143000_academic_profile_mastery_rules/migration.sql | model |
| prisma/migrations/20261209150000_skill_map/migration.sql | model |
| prisma/migrations/20261209160000_skill_checks/migration.sql | model |
| prisma/migrations/20261210100000_people_management/migration.sql | model |
| prisma/migrations/20261214090000_forgot_password/migration.sql | model |
| prisma/migrations/20261216090000_notification_settled_at/migration.sql | model |
| prisma/migrations/20261217090000_notification_user_created_index/migration.sql | model |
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
| `POST /api/v1/marking-queue/marks` | feature endpoint | app/dashboard/assessor/AssessorQueue.tsx:189 → POST /api/v1/marking-queue/marks → app/api/v1/marking-queue/marks/route.ts:19 → AcademicProfile → ActivityLog → AgeAssessmentHistory → AgeAssessmentLesson → AgeLessonCompletion → AgePromotionAttempt → AssessmentAge → AttendanceRecord → AuditEvent → BadgeAward → BadgeDefinition → CatchUpPackage → Center → GamificationProfile → HomeworkAssignment → Notification → PaperWork → SessionOutcome → StudentAgeAssessment → StudentSessionEnrollment → User → WorkMark → XPTransaction | the client and handler locations, then each store boundary | exact |
| `POST /api/v1/marking-queue/claim` | feature endpoint | app/dashboard/assessor/AssessorQueue.tsx:167 → app/dashboard/tutor/marking/TutorMarkingQueue.tsx:219 → POST /api/v1/marking-queue/claim → app/api/v1/marking-queue/claim/route.ts:20 → AgeLessonCompletion → AgePromotionAttempt → AuditEvent → HomeworkAssignment → PaperWork → User → WorkMark | the client and handler locations, then each store boundary | exact |
| `POST /api/v1/marking-queue/flag` | feature endpoint | app/dashboard/tutor/marking/TutorMarkingQueue.tsx:251 → POST /api/v1/marking-queue/flag → app/api/v1/marking-queue/flag/route.ts:19 → AgeLessonCompletion → AuditEvent → HomeworkAssignment → PaperWork → User → WorkMark | the client and handler locations, then each store boundary | exact |
| `GET /api/v1/marking-queue` | feature endpoint | no static caller found → GET /api/v1/marking-queue → app/api/v1/marking-queue/route.ts:13 → AgeLessonCompletion → AgePromotionAttempt → ExerciseAttempt → HomeworkAssignment → PaperWork → User → WorkMark | the client and handler locations, then each store boundary | exact |

## Not known from the source

- Business purpose and rules: the source shows what the code touches, not why.
- Authorization: middleware, guards and server-action checks are not modelled.
- Request and response shapes the source does not declare as models.
- Runtime behaviour: which branches run, feature flags, environment configuration.
