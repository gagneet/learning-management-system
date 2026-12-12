<!-- produced by repolens 0.3.0 caa2bc821d20 source 8cf541b77cd0 extras sqlglot,tree-sitter -->
# Feature group: catchups

A feature group is a route area named by its first path segment, not a business feature. Rename it and write its purpose; the facts below are what the source shows.

> The analysis was incomplete, so this page may miss evidence. See index.md.

```mermaid
mindmap
  root(("catchups"))
    m1["API"]
      m2["PATCH /api/catchups/#123;id#125;"]
    m3["Code: router"]
      m4["app/api/catchups/#91;id#93;/route.ts"]
    m5["Code: service"]
      m6["lib/audit.ts"]
      m7["lib/notifications-db.ts"]
      m8["lib/request-cache.ts"]
      m9["lib/rewards/badges.ts"]
      m10["lib/tutoring/mastery-rules-db.ts"]
    m11["Code: model"]
      m12["prisma/migrations/20260412232000_baseline_existing_schema/migration.sql"]
      m13["prisma/migrations/20260412232500_remove_legacy_unmanaged_tables/migration.sql"]
      m14["prisma/migrations/20260413011500_restore_assessment_and_admin_logs/migration.sql"]
      m15["prisma/migrations/20261201020000_centre_curriculum_timezone_decimal_amounts/migr"]
      m16["prisma/migrations/20261201150000_spelling_age/migration.sql"]
      m17["prisma/migrations/20261208140000_session_wrap_up/migration.sql"]
      m18["prisma/migrations/20261209130000_attendance_location/migration.sql"]
      m19["prisma/migrations/20261209140000_attendance_parent_notice/migration.sql"]
      m20["prisma/migrations/20261209143000_academic_profile_mastery_rules/migration.sql"]
      m21["prisma/migrations/20261210100000_people_management/migration.sql"]
      m22["prisma/migrations/20261214090000_forgot_password/migration.sql"]
      m23["prisma/migrations/20261216090000_notification_settled_at/migration.sql"]
      m24["prisma/migrations/20261217090000_notification_user_created_index/migration.sql"]
      m25["prisma/schema.prisma"]
    m26["Code: frontend"]
      m27["app/dashboard/student/catchups/#91;id#93;/StudentCatchUpActions.tsx"]
      m28["components/catchups/CatchUpControls.tsx"]
    m29["Stores"]
      m30["Center (PostgreSQL table)"]
      m31["AgeLessonCompletion (PostgreSQL table)"]
      m32["StudentAgeAssessment (PostgreSQL table)"]
      m33["AgeAssessmentHistory (PostgreSQL table)"]
      m34["CatchUpPackage (PostgreSQL table)"]
      m35["SessionOutcome (PostgreSQL table)"]
      m36["AttendanceRecord (PostgreSQL table)"]
      m37["AcademicProfile (PostgreSQL table)"]
      m38["AuditEvent (PostgreSQL table)"]
      m39["User (PostgreSQL table)"]
      m40["BadgeDefinition (PostgreSQL table)"]
      m41["BadgeAward (PostgreSQL table)"]
      m42["Notification (PostgreSQL table)"]
```

## Endpoints

| Method | Path | Handler | Callers | Stores | Resolution |
|---|---|---|---|---|---|
| PATCH | `/api/catchups/{id}` | app/api/catchups/[id]/route.ts:18 | app/dashboard/student/catchups/[id]/StudentCatchUpActions.tsx:22, components/catchups/CatchUpControls.tsx:38 | AcademicProfile, AgeAssessmentHistory, AgeLessonCompletion, AttendanceRecord, AuditEvent, BadgeAward, BadgeDefinition, CatchUpPackage, Center, Notification, SessionOutcome, StudentAgeAssessment, User | exact |

## Pages

None found.

## Files by layer

| File | Layer |
|---|---|
| app/api/catchups/[id]/route.ts | router |
| app/dashboard/student/catchups/[id]/StudentCatchUpActions.tsx | frontend |
| components/catchups/CatchUpControls.tsx | frontend |
| lib/audit.ts | service |
| lib/notifications-db.ts | service |
| lib/request-cache.ts | service |
| lib/rewards/badges.ts | service |
| lib/tutoring/mastery-rules-db.ts | service |
| prisma/migrations/20260412232000_baseline_existing_schema/migration.sql | model |
| prisma/migrations/20260412232500_remove_legacy_unmanaged_tables/migration.sql | model |
| prisma/migrations/20260413011500_restore_assessment_and_admin_logs/migration.sql | model |
| prisma/migrations/20261201020000_centre_curriculum_timezone_decimal_amounts/migration.sql | model |
| prisma/migrations/20261201150000_spelling_age/migration.sql | model |
| prisma/migrations/20261208140000_session_wrap_up/migration.sql | model |
| prisma/migrations/20261209130000_attendance_location/migration.sql | model |
| prisma/migrations/20261209140000_attendance_parent_notice/migration.sql | model |
| prisma/migrations/20261209143000_academic_profile_mastery_rules/migration.sql | model |
| prisma/migrations/20261210100000_people_management/migration.sql | model |
| prisma/migrations/20261214090000_forgot_password/migration.sql | model |
| prisma/migrations/20261216090000_notification_settled_at/migration.sql | model |
| prisma/migrations/20261217090000_notification_user_created_index/migration.sql | model |
| prisma/schema.prisma | model |

## Gaps

No diagnostics in this group's files or endpoints.

## Debugging plan

These are static trace candidates. Repository Lens adds no logger, span, dependency or build hook to the application.

Start with `repolens analyze --query catchups`. If you add runtime telemetry, carry one trace or request id across the client, handler and store boundaries; record route templates, status, duration and error class, and exclude bodies, authorization headers, cookies and secrets.

| Request | Direction | Static chain | First check | Resolution |
|---|---|---|---|---|
| `PATCH /api/catchups/{id}` | feature endpoint | app/dashboard/student/catchups/[id]/StudentCatchUpActions.tsx:22 → components/catchups/CatchUpControls.tsx:38 → PATCH /api/catchups/{id} → app/api/catchups/[id]/route.ts:18 → AcademicProfile → AgeAssessmentHistory → AgeLessonCompletion → AttendanceRecord → AuditEvent → BadgeAward → BadgeDefinition → CatchUpPackage → Center → Notification → SessionOutcome → StudentAgeAssessment → User | the client and handler locations, then each store boundary | exact |

## Not known from the source

- Business purpose and rules: the source shows what the code touches, not why.
- Authorization: middleware, guards and server-action checks are not modelled.
- Request and response shapes the source does not declare as models.
- Runtime behaviour: which branches run, feature flags, environment configuration.
