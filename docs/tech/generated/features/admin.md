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
      m4["/admin/courses"]
      m5["/admin/login-logs"]
      m6["/admin/classes/#123;id#125;/schedule"]
      m7["/admin/classes/create"]
      m8["/admin/settings"]
      m9["/admin/users"]
      m10["/admin/classes"]
      m11["/admin/assessments/#123;levelId#125;"]
      m12["/admin/analytics"]
    m13["Code: service"]
      m14["lib/academic/route-helpers.ts"]
      m15["lib/tutoring/close-settings.ts"]
      m16["lib/tutoring/mastery-rules-db.ts"]
    m17["Code: model"]
      m18["prisma/migrations/20260412232000_baseline_existing_schema/migration.sql"]
      m19["prisma/migrations/20260412232500_remove_legacy_unmanaged_tables/migration.sql"]
      m20["prisma/migrations/20260413011500_restore_assessment_and_admin_logs/migration.sql"]
      m21["prisma/migrations/20261201020000_centre_curriculum_timezone_decimal_amounts/migr"]
      m22["prisma/migrations/20261201030000_tutoring_group_size/migration.sql"]
      m23["prisma/migrations/20261208140000_session_wrap_up/migration.sql"]
      m24["prisma/schema.prisma"]
    m25["Code: frontend"]
      m26["app/admin/analytics/page.tsx"]
      m27["app/admin/assessments/#91;levelId#93;/page.tsx"]
      m28["app/admin/assessments/page.tsx"]
      m29["app/admin/classes/#91;id#93;/edit/page.tsx"]
      m30["app/admin/classes/#91;id#93;/schedule/page.tsx"]
      m31["app/admin/classes/create/page.tsx"]
      m32["app/admin/classes/page.tsx"]
      m33["app/admin/courses/page.tsx"]
      m34["app/admin/login-logs/page.tsx"]
      m35["app/admin/settings/page.tsx"]
      m36["app/admin/users/page.tsx"]
    m37["Stores"]
      m38["AssessmentAge (PostgreSQL table)"]
      m39["ClassCohort (PostgreSQL table)"]
      m40["User (PostgreSQL table)"]
      m41["Course (PostgreSQL table)"]
      m42["AdminLoginLog (PostgreSQL table)"]
      m43["Center (PostgreSQL table)"]
      m44["PlatformSetting (PostgreSQL table)"]
      m45["Enrollment (PostgreSQL table)"]
```

## Endpoints

None found.

## Pages

| Route | File |
|---|---|
| `/admin/assessments` | app/admin/assessments/page.tsx |
| `/admin/classes/{id}/edit` | app/admin/classes/[id]/edit/page.tsx |
| `/admin/courses` | app/admin/courses/page.tsx |
| `/admin/login-logs` | app/admin/login-logs/page.tsx |
| `/admin/classes/{id}/schedule` | app/admin/classes/[id]/schedule/page.tsx |
| `/admin/classes/create` | app/admin/classes/create/page.tsx |
| `/admin/settings` | app/admin/settings/page.tsx |
| `/admin/users` | app/admin/users/page.tsx |
| `/admin/classes` | app/admin/classes/page.tsx |
| `/admin/assessments/{levelId}` | app/admin/assessments/[levelId]/page.tsx |
| `/admin/analytics` | app/admin/analytics/page.tsx |

## Files by layer

| File | Layer |
|---|---|
| app/admin/analytics/page.tsx | frontend |
| app/admin/assessments/[levelId]/page.tsx | frontend |
| app/admin/assessments/page.tsx | frontend |
| app/admin/classes/[id]/edit/page.tsx | frontend |
| app/admin/classes/[id]/schedule/page.tsx | frontend |
| app/admin/classes/create/page.tsx | frontend |
| app/admin/classes/page.tsx | frontend |
| app/admin/courses/page.tsx | frontend |
| app/admin/login-logs/page.tsx | frontend |
| app/admin/settings/page.tsx | frontend |
| app/admin/users/page.tsx | frontend |
| lib/academic/route-helpers.ts | service |
| lib/tutoring/close-settings.ts | service |
| lib/tutoring/mastery-rules-db.ts | service |
| prisma/migrations/20260412232000_baseline_existing_schema/migration.sql | model |
| prisma/migrations/20260412232500_remove_legacy_unmanaged_tables/migration.sql | model |
| prisma/migrations/20260413011500_restore_assessment_and_admin_logs/migration.sql | model |
| prisma/migrations/20261201020000_centre_curriculum_timezone_decimal_amounts/migration.sql | model |
| prisma/migrations/20261201030000_tutoring_group_size/migration.sql | model |
| prisma/migrations/20261208140000_session_wrap_up/migration.sql | model |
| prisma/schema.prisma | model |

## Calls to other groups

- `PATCH /api/v1/assessment-levels/{dynamic}`
- `DELETE /api/academic/classes/{dynamic}/members`
- `POST /api/academic/classes/{dynamic}/members`
- `PATCH /api/academic/classes/{dynamic}`
- `POST /api/academic/classes/{dynamic}/schedule`
- `POST /api/academic/classes`
- `PUT /api/academic/centre-settings/privacy`
- `PUT /api/academic/centre-settings/supervisor-money`
- `PUT /api/academic/centre-settings/session-close`
- `PUT /api/academic/platform-settings/session-close`
- `PUT /api/academic/sessions/{dynamic}`
- `PUT /api/academic/centre-settings/gamification`
- `PUT /api/academic/centre-settings`
- `PUT /api/academic/centre-settings/session-reports`
- `PUT /api/academic/centre-settings/payment`
- `POST /api/v1/promotion-tests`

## Gaps

No diagnostics in this group's files or endpoints.

## Debugging plan

These are static trace candidates. Repository Lens adds no logger, span, dependency or build hook to the application.

Start with `repolens analyze --query admin`. If you add runtime telemetry, carry one trace or request id across the client, handler and store boundaries; record route templates, status, duration and error class, and exclude bodies, authorization headers, cookies and secrets.

| Request | Direction | Static chain | First check | Resolution |
|---|---|---|---|---|
| `PATCH /api/v1/assessment-levels/{id}` | outbound request | no static caller found → PATCH /api/v1/assessment-levels/{id} → app/api/v1/assessment-levels/[id]/route.ts:102 → AssessmentAge → AuditEvent | the client and handler locations, then each store boundary | exact |
| `DELETE /api/academic/classes/{id}/members` | outbound request | no static caller found → DELETE /api/academic/classes/{id}/members → app/api/academic/classes/[id]/members/route.ts:84 → AuditEvent → ClassCohort → ClassMembership | the client and handler locations, then each store boundary | exact |
| `POST /api/academic/classes/{id}/members` | outbound request | no static caller found → POST /api/academic/classes/{id}/members → app/api/academic/classes/[id]/members/route.ts:12 → AuditEvent → ClassCohort → ClassMembership → User | the client and handler locations, then each store boundary | exact |
| `PATCH /api/academic/classes/{id}` | outbound request | no static caller found → PATCH /api/academic/classes/{id} → app/api/academic/classes/[id]/route.ts:12 → AuditEvent → Center → ClassCohort → User | the client and handler locations, then each store boundary | exact |
| `POST /api/academic/classes/{id}/schedule` | outbound request | no static caller found → POST /api/academic/classes/{id}/schedule → app/api/academic/classes/[id]/schedule/route.ts:74 → AuditEvent → Center → ClassCohort → ClassMembership → ClassScheduleRule → Session | the client and handler locations, then each store boundary | exact |
| `POST /api/academic/classes` | outbound request | no static caller found → POST /api/academic/classes → app/api/academic/classes/route.ts:68 → AuditEvent → Center → ClassCohort → User | the client and handler locations, then each store boundary | exact |
| `PUT /api/academic/centre-settings/privacy` | outbound request | no static caller found → PUT /api/academic/centre-settings/privacy → app/api/academic/centre-settings/privacy/route.ts:31 → AuditEvent → Center | the client and handler locations, then each store boundary | exact |
| `PUT /api/academic/centre-settings/supervisor-money` | outbound request | no static caller found → PUT /api/academic/centre-settings/supervisor-money → app/api/academic/centre-settings/supervisor-money/route.ts:31 → AuditEvent → Center | the client and handler locations, then each store boundary | exact |
| `PUT /api/academic/centre-settings/session-close` | outbound request | no static caller found → PUT /api/academic/centre-settings/session-close → app/api/academic/centre-settings/session-close/route.ts:39 → AuditEvent → Center → PlatformSetting | the client and handler locations, then each store boundary | exact |
| `PUT /api/academic/platform-settings/session-close` | outbound request | no static caller found → PUT /api/academic/platform-settings/session-close → app/api/academic/platform-settings/session-close/route.ts:22 → AuditEvent → PlatformSetting | the client and handler locations, then each store boundary | exact |
| `PUT /api/academic/sessions/{sessionId}` | outbound request | no static caller found → PUT /api/academic/sessions/{sessionId} → app/api/academic/sessions/[sessionId]/route.ts:151 → AttendanceRecord → AuditEvent → CatchUpPackage → Center → HelpRequest → Session → StudentSessionEnrollment | the client and handler locations, then each store boundary | exact |
| `PUT /api/academic/centre-settings/gamification` | outbound request | no static caller found → PUT /api/academic/centre-settings/gamification → app/api/academic/centre-settings/gamification/route.ts:31 → AuditEvent → Center | the client and handler locations, then each store boundary | exact |
| `PUT /api/academic/centre-settings` | outbound request | no static caller found → PUT /api/academic/centre-settings → app/api/academic/centre-settings/route.ts:38 → AuditEvent → Center | the client and handler locations, then each store boundary | exact |
| `PUT /api/academic/centre-settings/session-reports` | outbound request | no static caller found → PUT /api/academic/centre-settings/session-reports → app/api/academic/centre-settings/session-reports/route.ts:22 → AuditEvent → Center | the client and handler locations, then each store boundary | exact |
| `PUT /api/academic/centre-settings/payment` | outbound request | no static caller found → PUT /api/academic/centre-settings/payment → app/api/academic/centre-settings/payment/route.ts:29 → AuditEvent → Center | the client and handler locations, then each store boundary | exact |
| `POST /api/v1/promotion-tests` | outbound request | no static caller found → POST /api/v1/promotion-tests → app/api/v1/promotion-tests/route.ts:134 → AgePromotionTest → AssessmentAge → AuditEvent | the client and handler locations, then each store boundary | exact |

## Not known from the source

- Business purpose and rules: the source shows what the code touches, not why.
- Authorization: middleware, guards and server-action checks are not modelled.
- Request and response shapes the source does not declare as models.
- Runtime behaviour: which branches run, feature flags, environment configuration.
