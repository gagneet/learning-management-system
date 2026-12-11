<!-- produced by repolens 0.3.0 caa2bc821d20 source 8cf541b77cd0 extras sqlglot,tree-sitter -->
# Feature group: admin

A feature group is a route area named by its first path segment, not a business feature. Rename it and write its purpose; the facts below are what the source shows.

> The analysis was incomplete, so this page may miss evidence. See index.md.

```mermaid
mindmap
  root(("admin"))
    m1["Pages"]
      m2["/admin/assessments"]
      m3["/admin/classes/#123;id#125;/edit"]
      m4["/admin/assessments/#123;levelId#125;/lessons/#123;lessonId#125;"]
      m5["/admin/users/staff/new"]
      m6["/admin/courses"]
      m7["/admin/users/import"]
      m8["/admin/login-logs"]
      m9["/admin/classes/#123;id#125;/schedule"]
      m10["/admin/classes/create"]
      m11["/admin/settings"]
      m12["/admin/users"]
      m13["/admin/classes"]
      m14["/admin/assessments/#123;levelId#125;"]
      m15["/admin/skill-map"]
      m16["/admin/enquiries"]
      m17["/admin/users/families/new"]
      m18["/admin/analytics"]
      m19["/admin/assessments/#123;levelId#125;/lessons/new"]
      m20["/admin/users/#123;id#125;"]
    m21["Code: service"]
      m22["lib/academic/promotion-readiness-db.ts"]
      m23["lib/academic/route-helpers.ts"]
      m24["lib/centre-scope.ts"]
      m25["lib/curriculum/step-store.ts"]
      m26["lib/marketing/enquiry.ts"]
      m27["lib/people-db.ts"]
      m28["lib/staff-db.ts"]
      m29["lib/tutoring/close-settings.ts"]
      m30["lib/tutoring/mastery-rules-db.ts"]
    m31["Code: model"]
      m32["prisma/migrations/20260412232000_baseline_existing_schema/migration.sql"]
      m33["prisma/migrations/20260412232500_remove_legacy_unmanaged_tables/migration.sql"]
      m34["prisma/migrations/20260413011500_restore_assessment_and_admin_logs/migration.sql"]
      m35["prisma/migrations/20261201020000_centre_curriculum_timezone_decimal_amounts/migr"]
      m36["prisma/migrations/20261201030000_tutoring_group_size/migration.sql"]
      m37["prisma/migrations/20261201060000_remove_legacy_level_exercises/migration.sql"]
      m38["prisma/migrations/20261202120000_assessor_role/migration.sql"]
      m39["prisma/migrations/20261208120000_enrollment_ended/migration.sql"]
      m40["prisma/migrations/20261208140000_session_wrap_up/migration.sql"]
      m41["prisma/migrations/20261209130000_attendance_location/migration.sql"]
      m42["prisma/migrations/20261209140000_attendance_parent_notice/migration.sql"]
      m43["prisma/migrations/20261209150000_skill_map/migration.sql"]
      m44["prisma/migrations/20261210100000_people_management/migration.sql"]
      m45["prisma/migrations/20261211100000_invitations/migration.sql"]
      m46["prisma/migrations/20261213100000_enquiries/migration.sql"]
      m47["prisma/migrations/20261214090000_forgot_password/migration.sql"]
      m48["prisma/schema.prisma"]
    m49["Code: frontend"]
      m50["app/admin/analytics/page.tsx"]
      m51["app/admin/assessments/#91;levelId#93;/lessons/#91;lessonId#93;/page.tsx"]
      m52["app/admin/assessments/#91;levelId#93;/lessons/new/page.tsx"]
      m53["app/admin/assessments/#91;levelId#93;/page.tsx"]
      m54["app/admin/assessments/page.tsx"]
      m55["app/admin/classes/#91;id#93;/edit/page.tsx"]
      m56["app/admin/classes/#91;id#93;/schedule/page.tsx"]
      m57["app/admin/classes/create/page.tsx"]
      m58["app/admin/classes/page.tsx"]
      m59["app/admin/courses/page.tsx"]
      m60["app/admin/enquiries/page.tsx"]
      m61["app/admin/login-logs/page.tsx"]
      m62["app/admin/settings/page.tsx"]
      m63["app/admin/skill-map/page.tsx"]
      m64["app/admin/users/#91;id#93;/page.tsx"]
      m65["app/admin/users/families/new/page.tsx"]
      m66["app/admin/users/import/page.tsx"]
      m67["app/admin/users/page.tsx"]
      m68["app/admin/users/staff/new/page.tsx"]
    m69["Stores"]
      m70["AssessmentAge (PostgreSQL table)"]
      m71["ClassCohort (PostgreSQL table)"]
      m72["User (PostgreSQL table)"]
      m73["AgeAssessmentLesson (PostgreSQL table)"]
      m74["Center (PostgreSQL table)"]
      m75["Course (PostgreSQL table)"]
      m76["AdminLoginLog (PostgreSQL table)"]
      m77["Session (PostgreSQL table)"]
      m78["PlatformSetting (PostgreSQL table)"]
      m79["SkillStep (PostgreSQL table)"]
      m80["Enquiry (PostgreSQL table)"]
      m81["StudentSessionEnrollment (PostgreSQL table)"]
      m82["AttendanceRecord (PostgreSQL table)"]
      m83["AgeLessonCompletion (PostgreSQL table)"]
      m84["Invitation (PostgreSQL table)"]
      m85["ApprovalRequest (PostgreSQL table)"]
      m86["WorkMark (PostgreSQL table)"]
```

## Endpoints

None found.

## Pages

| Route | File |
|---|---|
| `/admin/assessments` | app/admin/assessments/page.tsx |
| `/admin/classes/{id}/edit` | app/admin/classes/[id]/edit/page.tsx |
| `/admin/assessments/{levelId}/lessons/{lessonId}` | app/admin/assessments/[levelId]/lessons/[lessonId]/page.tsx |
| `/admin/users/staff/new` | app/admin/users/staff/new/page.tsx |
| `/admin/courses` | app/admin/courses/page.tsx |
| `/admin/users/import` | app/admin/users/import/page.tsx |
| `/admin/login-logs` | app/admin/login-logs/page.tsx |
| `/admin/classes/{id}/schedule` | app/admin/classes/[id]/schedule/page.tsx |
| `/admin/classes/create` | app/admin/classes/create/page.tsx |
| `/admin/settings` | app/admin/settings/page.tsx |
| `/admin/users` | app/admin/users/page.tsx |
| `/admin/classes` | app/admin/classes/page.tsx |
| `/admin/assessments/{levelId}` | app/admin/assessments/[levelId]/page.tsx |
| `/admin/skill-map` | app/admin/skill-map/page.tsx |
| `/admin/enquiries` | app/admin/enquiries/page.tsx |
| `/admin/users/families/new` | app/admin/users/families/new/page.tsx |
| `/admin/analytics` | app/admin/analytics/page.tsx |
| `/admin/assessments/{levelId}/lessons/new` | app/admin/assessments/[levelId]/lessons/new/page.tsx |
| `/admin/users/{id}` | app/admin/users/[id]/page.tsx |

## Files by layer

| File | Layer |
|---|---|
| app/admin/analytics/page.tsx | frontend |
| app/admin/assessments/[levelId]/lessons/[lessonId]/page.tsx | frontend |
| app/admin/assessments/[levelId]/lessons/new/page.tsx | frontend |
| app/admin/assessments/[levelId]/page.tsx | frontend |
| app/admin/assessments/page.tsx | frontend |
| app/admin/classes/[id]/edit/page.tsx | frontend |
| app/admin/classes/[id]/schedule/page.tsx | frontend |
| app/admin/classes/create/page.tsx | frontend |
| app/admin/classes/page.tsx | frontend |
| app/admin/courses/page.tsx | frontend |
| app/admin/enquiries/page.tsx | frontend |
| app/admin/login-logs/page.tsx | frontend |
| app/admin/settings/page.tsx | frontend |
| app/admin/skill-map/page.tsx | frontend |
| app/admin/users/[id]/page.tsx | frontend |
| app/admin/users/families/new/page.tsx | frontend |
| app/admin/users/import/page.tsx | frontend |
| app/admin/users/page.tsx | frontend |
| app/admin/users/staff/new/page.tsx | frontend |
| lib/academic/promotion-readiness-db.ts | service |
| lib/academic/route-helpers.ts | service |
| lib/centre-scope.ts | service |
| lib/curriculum/step-store.ts | service |
| lib/marketing/enquiry.ts | service |
| lib/people-db.ts | service |
| lib/staff-db.ts | service |
| lib/tutoring/close-settings.ts | service |
| lib/tutoring/mastery-rules-db.ts | service |
| prisma/migrations/20260412232000_baseline_existing_schema/migration.sql | model |
| prisma/migrations/20260412232500_remove_legacy_unmanaged_tables/migration.sql | model |
| prisma/migrations/20260413011500_restore_assessment_and_admin_logs/migration.sql | model |
| prisma/migrations/20261201020000_centre_curriculum_timezone_decimal_amounts/migration.sql | model |
| prisma/migrations/20261201030000_tutoring_group_size/migration.sql | model |
| prisma/migrations/20261201060000_remove_legacy_level_exercises/migration.sql | model |
| prisma/migrations/20261202120000_assessor_role/migration.sql | model |
| prisma/migrations/20261208120000_enrollment_ended/migration.sql | model |
| prisma/migrations/20261208140000_session_wrap_up/migration.sql | model |
| prisma/migrations/20261209130000_attendance_location/migration.sql | model |
| prisma/migrations/20261209140000_attendance_parent_notice/migration.sql | model |
| prisma/migrations/20261209150000_skill_map/migration.sql | model |
| prisma/migrations/20261210100000_people_management/migration.sql | model |
| prisma/migrations/20261211100000_invitations/migration.sql | model |
| prisma/migrations/20261213100000_enquiries/migration.sql | model |
| prisma/migrations/20261214090000_forgot_password/migration.sql | model |
| prisma/schema.prisma | model |

## Calls to other groups

- `PATCH /api/v1/assessment-levels/{dynamic}`
- `PATCH /api/academic/classes/{dynamic}`
- `DELETE /api/academic/classes/{dynamic}/members`
- `POST /api/academic/classes/{dynamic}/members`
- `DELETE /api/v1/lessons/{dynamic}/centre-copy`
- `POST /api/v1/lessons/{dynamic}/centre-copy`
- `PATCH /api/v1/courses/{dynamic}`
- `POST /api/v1/people/import`
- `POST /api/v1/people/{dynamic}/invite`
- `POST /api/academic/classes/{dynamic}/schedule`
- `POST /api/academic/classes`
- `PUT /api/academic/centre-settings/terms`
- `PUT /api/academic/centre-settings/session-reports`
- `PUT /api/academic/centre-settings/supervisor-money`
- `PUT /api/academic/centre-settings/gamification`
- `PUT /api/academic/centre-settings/privacy`
- `PUT /api/academic/centre-settings/session-close`
- `PUT /api/academic/platform-settings/session-close`
- `PUT /api/academic/sessions/{dynamic}`
- `PUT /api/academic/students/{dynamic}/mastery-rules`
- `PUT /api/academic/centre-settings/payment`
- `PUT /api/academic/centre-settings`
- `PUT /api/academic/centre-settings/mastery-rules`
- `PUT /api/academic/centre-settings/tutor-student-scope`
- `POST /api/v1/promotion-tests`
- `PATCH /api/v1/skill-steps/{dynamic}`
- `POST /api/v1/people/{dynamic}/handover`
- `POST /api/v1/people/{dynamic}/reset`
- `PATCH /api/v1/people/{dynamic}`

## Gaps

No diagnostics in this group's files or endpoints.

## Debugging plan

These are static trace candidates. Repository Lens adds no logger, span, dependency or build hook to the application.

Start with `repolens analyze --query admin`. If you add runtime telemetry, carry one trace or request id across the client, handler and store boundaries; record route templates, status, duration and error class, and exclude bodies, authorization headers, cookies and secrets.

| Request | Direction | Static chain | First check | Resolution |
|---|---|---|---|---|
| `PATCH /api/v1/assessment-levels/{id}` | outbound request | no static caller found → PATCH /api/v1/assessment-levels/{id} → app/api/v1/assessment-levels/[id]/route.ts:104 → AssessmentAge → AuditEvent | the client and handler locations, then each store boundary | exact |
| `PATCH /api/academic/classes/{id}` | outbound request | no static caller found → PATCH /api/academic/classes/{id} → app/api/academic/classes/[id]/route.ts:13 → AuditEvent → Center → ClassCohort → User | the client and handler locations, then each store boundary | exact |
| `DELETE /api/academic/classes/{id}/members` | outbound request | no static caller found → DELETE /api/academic/classes/{id}/members → app/api/academic/classes/[id]/members/route.ts:84 → AuditEvent → ClassCohort → ClassMembership | the client and handler locations, then each store boundary | exact |
| `POST /api/academic/classes/{id}/members` | outbound request | no static caller found → POST /api/academic/classes/{id}/members → app/api/academic/classes/[id]/members/route.ts:12 → AuditEvent → ClassCohort → ClassMembership → User | the client and handler locations, then each store boundary | exact |
| `DELETE /api/v1/lessons/{lessonId}/centre-copy` | outbound request | no static caller found → DELETE /api/v1/lessons/{lessonId}/centre-copy → app/api/v1/lessons/[lessonId]/centre-copy/route.ts:34 → AgeAssessmentLesson → AuditEvent → Exercise → SessionPlanItem | the client and handler locations, then each store boundary | exact |
| `POST /api/v1/lessons/{lessonId}/centre-copy` | outbound request | no static caller found → POST /api/v1/lessons/{lessonId}/centre-copy → app/api/v1/lessons/[lessonId]/centre-copy/route.ts:17 → AgeAssessmentLesson → AuditEvent → Exercise → SessionPlanItem | the client and handler locations, then each store boundary | exact |
| `PATCH /api/v1/courses/{id}` | outbound request | no static caller found → PATCH /api/v1/courses/{id} → app/api/v1/courses/[id]/route.ts:18 → AuditEvent → Course → Lesson | the client and handler locations, then each store boundary | exact |
| `POST /api/v1/people/import` | outbound request | no static caller found → POST /api/v1/people/import → app/api/v1/people/import/route.ts:19 → AuditEvent → Center → User | the client and handler locations, then each store boundary | exact |
| `POST /api/v1/people/{id}/invite` | outbound request | no static caller found → POST /api/v1/people/{id}/invite → app/api/v1/people/[id]/invite/route.ts:17 → AuditEvent → Center → Invitation → User | the client and handler locations, then each store boundary | exact |
| `POST /api/academic/classes/{id}/schedule` | outbound request | no static caller found → POST /api/academic/classes/{id}/schedule → app/api/academic/classes/[id]/schedule/route.ts:74 → AuditEvent → Center → ClassCohort → ClassMembership → ClassScheduleRule → Session | the client and handler locations, then each store boundary | exact |
| `POST /api/academic/classes` | outbound request | no static caller found → POST /api/academic/classes → app/api/academic/classes/route.ts:69 → AuditEvent → Center → ClassCohort → User | the client and handler locations, then each store boundary | exact |
| `PUT /api/academic/centre-settings/terms` | outbound request | no static caller found → PUT /api/academic/centre-settings/terms → app/api/academic/centre-settings/terms/route.ts:34 → AuditEvent → Center | the client and handler locations, then each store boundary | exact |
| `PUT /api/academic/centre-settings/session-reports` | outbound request | no static caller found → PUT /api/academic/centre-settings/session-reports → app/api/academic/centre-settings/session-reports/route.ts:23 → AuditEvent → Center | the client and handler locations, then each store boundary | exact |
| `PUT /api/academic/centre-settings/supervisor-money` | outbound request | no static caller found → PUT /api/academic/centre-settings/supervisor-money → app/api/academic/centre-settings/supervisor-money/route.ts:32 → AuditEvent → Center | the client and handler locations, then each store boundary | exact |
| `PUT /api/academic/centre-settings/gamification` | outbound request | no static caller found → PUT /api/academic/centre-settings/gamification → app/api/academic/centre-settings/gamification/route.ts:32 → AuditEvent → Center | the client and handler locations, then each store boundary | exact |
| `PUT /api/academic/centre-settings/privacy` | outbound request | no static caller found → PUT /api/academic/centre-settings/privacy → app/api/academic/centre-settings/privacy/route.ts:32 → AuditEvent → Center | the client and handler locations, then each store boundary | exact |
| `PUT /api/academic/centre-settings/session-close` | outbound request | no static caller found → PUT /api/academic/centre-settings/session-close → app/api/academic/centre-settings/session-close/route.ts:40 → AuditEvent → Center → PlatformSetting | the client and handler locations, then each store boundary | exact |
| `PUT /api/academic/platform-settings/session-close` | outbound request | no static caller found → PUT /api/academic/platform-settings/session-close → app/api/academic/platform-settings/session-close/route.ts:22 → AuditEvent → PlatformSetting | the client and handler locations, then each store boundary | exact |
| `PUT /api/academic/sessions/{sessionId}` | outbound request | no static caller found → PUT /api/academic/sessions/{sessionId} → app/api/academic/sessions/[sessionId]/route.ts:165 → AttendanceRecord → AuditEvent → CatchUpPackage → Center → HelpRequest → Notification → Session → StudentSessionEnrollment | the client and handler locations, then each store boundary | exact |
| `PUT /api/academic/students/{studentId}/mastery-rules` | outbound request | no static caller found → PUT /api/academic/students/{studentId}/mastery-rules → app/api/academic/students/[studentId]/mastery-rules/route.ts:52 → AcademicProfile → AuditEvent → Center → PlatformSetting → User | the client and handler locations, then each store boundary | exact |
| `PUT /api/academic/centre-settings/payment` | outbound request | no static caller found → PUT /api/academic/centre-settings/payment → app/api/academic/centre-settings/payment/route.ts:30 → AuditEvent → Center | the client and handler locations, then each store boundary | exact |
| `PUT /api/academic/centre-settings` | outbound request | no static caller found → PUT /api/academic/centre-settings → app/api/academic/centre-settings/route.ts:39 → AuditEvent → Center | the client and handler locations, then each store boundary | exact |
| `PUT /api/academic/centre-settings/mastery-rules` | outbound request | no static caller found → PUT /api/academic/centre-settings/mastery-rules → app/api/academic/centre-settings/mastery-rules/route.ts:31 → AuditEvent → Center → PlatformSetting | the client and handler locations, then each store boundary | exact |
| `PUT /api/academic/centre-settings/tutor-student-scope` | outbound request | no static caller found → PUT /api/academic/centre-settings/tutor-student-scope → app/api/academic/centre-settings/tutor-student-scope/route.ts:31 → AuditEvent → Center | the client and handler locations, then each store boundary | exact |
| `POST /api/v1/promotion-tests` | outbound request | no static caller found → POST /api/v1/promotion-tests → app/api/v1/promotion-tests/route.ts:134 → AgePromotionTest → AssessmentAge → AuditEvent | the client and handler locations, then each store boundary | exact |
| `PATCH /api/v1/skill-steps/{code}` | outbound request | no static caller found → PATCH /api/v1/skill-steps/{code} → app/api/v1/skill-steps/[code]/route.ts:22 → AgeAssessmentLesson → AuditEvent → SkillStep | the client and handler locations, then each store boundary | exact |
| `POST /api/v1/people/{id}/handover` | outbound request | no static caller found → POST /api/v1/people/{id}/handover → app/api/v1/people/[id]/handover/route.ts:22 → AuditEvent → Center → Session → User → WorkMark | the client and handler locations, then each store boundary | exact |
| `POST /api/v1/people/{id}/reset` | outbound request | no static caller found → POST /api/v1/people/{id}/reset → app/api/v1/people/[id]/reset/route.ts:20 → AuditEvent → Invitation → Notification → User | the client and handler locations, then each store boundary | exact |
| `PATCH /api/v1/people/{id}` | outbound request | no static caller found → PATCH /api/v1/people/{id} → app/api/v1/people/[id]/route.ts:23 → ApprovalRequest → AuditEvent → Center → Invitation → Session → User → WorkMark | the client and handler locations, then each store boundary | exact |

## Not known from the source

- Business purpose and rules: the source shows what the code touches, not why.
- Authorization: middleware, guards and server-action checks are not modelled.
- Request and response shapes the source does not declare as models.
- Runtime behaviour: which branches run, feature flags, environment configuration.
