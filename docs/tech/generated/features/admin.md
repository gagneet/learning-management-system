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
      m12["/admin/courses/new"]
      m13["/admin/analytics"]
    m14["API"]
      m15["POST /api/admin/transfer-user/import"]
      m16["GET /api/admin/login-logs"]
      m17["POST /api/admin/transfer-user/export"]
    m18["Code: router"]
      m19["app/api/admin/login-logs/route.ts"]
      m20["app/api/admin/transfer-user/export/route.ts"]
      m21["app/api/admin/transfer-user/import/route.ts"]
    m22["Code: service"]
      m23["lib/audit.ts"]
    m24["Code: model"]
      m25["prisma/migrations/20260412232000_baseline_existing_schema/migration.sql"]
      m26["prisma/migrations/20260412232500_remove_legacy_unmanaged_tables/migration.sql"]
      m27["prisma/migrations/20260413011500_restore_assessment_and_admin_logs/migration.sql"]
      m28["prisma/migrations/20261201020000_centre_curriculum_timezone_decimal_amounts/migr"]
      m29["prisma/migrations/20261201030000_tutoring_group_size/migration.sql"]
      m30["prisma/schema.prisma"]
    m31["Code: frontend"]
      m32["app/admin/analytics/page.tsx"]
      m33["app/admin/assessments/#91;levelId#93;/page.tsx"]
      m34["app/admin/assessments/page.tsx"]
      m35["app/admin/classes/#91;id#93;/edit/page.tsx"]
      m36["app/admin/classes/#91;id#93;/schedule/page.tsx"]
      m37["app/admin/classes/create/page.tsx"]
      m38["app/admin/classes/page.tsx"]
      m39["app/admin/courses/new/page.tsx"]
      m40["app/admin/courses/page.tsx"]
      m41["app/admin/login-logs/page.tsx"]
      m42["app/admin/settings/page.tsx"]
      m43["app/admin/users/page.tsx"]
    m44["Stores"]
      m45["AssessmentAge (PostgreSQL table)"]
      m46["ClassCohort (PostgreSQL table)"]
      m47["User (PostgreSQL table)"]
      m48["Course (PostgreSQL table)"]
      m49["AdminLoginLog (PostgreSQL table)"]
      m50["Center (PostgreSQL table)"]
      m51["Enrollment (PostgreSQL table)"]
      m52["AcademicProfile (PostgreSQL table)"]
      m53["GamificationProfile (PostgreSQL table)"]
      m54["Badge (PostgreSQL table)"]
      m55["Achievement (PostgreSQL table)"]
      m56["FinancialTransaction (PostgreSQL table)"]
      m57["AuditEvent (PostgreSQL table)"]
      m58["Progress (PostgreSQL table)"]
      m59["SessionAttendance (PostgreSQL table)"]
      m60["ClassMembership (PostgreSQL table)"]
      m61["AttendanceRecord (PostgreSQL table)"]
      m62["Invoice (PostgreSQL table)"]
    m63["Gaps"]
      m64["API_HANDLER_WITHOUT_STATIC_CALLER app/api/admin/login-logs/route.ts"]
      m65["API_HANDLER_WITHOUT_STATIC_CALLER app/api/admin/transfer-user/export/route.ts"]
      m66["API_HANDLER_WITHOUT_STATIC_CALLER app/api/admin/transfer-user/import/route.ts"]
```

## Endpoints

| Method | Path | Handler | Callers | Stores | Resolution |
|---|---|---|---|---|---|
| POST | `/api/admin/transfer-user/import` | app/api/admin/transfer-user/import/route.ts:27 | none found | AcademicProfile, Achievement, AuditEvent, Badge, Center, Course, Enrollment, FinancialTransaction, GamificationProfile, User | exact |
| GET | `/api/admin/login-logs` | app/api/admin/login-logs/route.ts:8 | none found | AdminLoginLog | exact |
| POST | `/api/admin/transfer-user/export` | app/api/admin/transfer-user/export/route.ts:19 | none found | AcademicProfile, AttendanceRecord, AuditEvent, ClassMembership, Enrollment, FinancialTransaction, GamificationProfile, Invoice, Progress, SessionAttendance, User | exact |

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
| `/admin/courses/new` | app/admin/courses/new/page.tsx |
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
| app/admin/courses/new/page.tsx | frontend |
| app/admin/courses/page.tsx | frontend |
| app/admin/login-logs/page.tsx | frontend |
| app/admin/settings/page.tsx | frontend |
| app/admin/users/page.tsx | frontend |
| app/api/admin/login-logs/route.ts | router |
| app/api/admin/transfer-user/export/route.ts | router |
| app/api/admin/transfer-user/import/route.ts | router |
| lib/audit.ts | service |
| prisma/migrations/20260412232000_baseline_existing_schema/migration.sql | model |
| prisma/migrations/20260412232500_remove_legacy_unmanaged_tables/migration.sql | model |
| prisma/migrations/20260413011500_restore_assessment_and_admin_logs/migration.sql | model |
| prisma/migrations/20261201020000_centre_curriculum_timezone_decimal_amounts/migration.sql | model |
| prisma/migrations/20261201030000_tutoring_group_size/migration.sql | model |
| prisma/schema.prisma | model |

## Calls to other groups

- `PATCH /api/v1/assessment-levels/{dynamic}`
- `POST /api/academic/classes/{dynamic}/members`
- `DELETE /api/academic/classes/{dynamic}/members`
- `PATCH /api/academic/classes/{dynamic}`
- `POST /api/academic/classes/{dynamic}/schedule`
- `POST /api/academic/classes`
- `PUT /api/academic/centre-settings`
- `POST /api/v1/promotion-tests`

## Gaps

| Code | Severity | Evidence | Message |
|---|---|---|---|
| API_HANDLER_WITHOUT_STATIC_CALLER | info | app/api/admin/login-logs/route.ts | No static frontend caller was found for GET /api/admin/login-logs. |
| API_HANDLER_WITHOUT_STATIC_CALLER | info | app/api/admin/transfer-user/export/route.ts | No static frontend caller was found for POST /api/admin/transfer-user/export. |
| API_HANDLER_WITHOUT_STATIC_CALLER | info | app/api/admin/transfer-user/import/route.ts | No static frontend caller was found for POST /api/admin/transfer-user/import. |

## Debugging plan

These are static trace candidates. Repository Lens adds no logger, span, dependency or build hook to the application.

Start with `repolens analyze --query admin`. If you add runtime telemetry, carry one trace or request id across the client, handler and store boundaries; record route templates, status, duration and error class, and exclude bodies, authorization headers, cookies and secrets.

| Request | Direction | Static chain | First check | Resolution |
|---|---|---|---|---|
| `POST /api/admin/transfer-user/import` | feature endpoint | no static caller found → POST /api/admin/transfer-user/import → app/api/admin/transfer-user/import/route.ts:27 → AcademicProfile → Achievement → AuditEvent → Badge → Center → Course → Enrollment → FinancialTransaction → GamificationProfile → User | the client and handler locations, then each store boundary | exact |
| `GET /api/admin/login-logs` | feature endpoint | no static caller found → GET /api/admin/login-logs → app/api/admin/login-logs/route.ts:8 → AdminLoginLog | the client and handler locations, then each store boundary | exact |
| `POST /api/admin/transfer-user/export` | feature endpoint | no static caller found → POST /api/admin/transfer-user/export → app/api/admin/transfer-user/export/route.ts:19 → AcademicProfile → AttendanceRecord → AuditEvent → ClassMembership → Enrollment → FinancialTransaction → GamificationProfile → Invoice → Progress → SessionAttendance → User | the client and handler locations, then each store boundary | exact |
| `PATCH /api/v1/assessment-levels/{id}` | outbound request | no static caller found → PATCH /api/v1/assessment-levels/{id} → app/api/v1/assessment-levels/[id]/route.ts:99 → AssessmentAge | the client and handler locations, then each store boundary | exact |
| `POST /api/academic/classes/{id}/members` | outbound request | no static caller found → POST /api/academic/classes/{id}/members → app/api/academic/classes/[id]/members/route.ts:9 → ClassCohort → ClassMembership → User | the client and handler locations, then each store boundary | exact |
| `DELETE /api/academic/classes/{id}/members` | outbound request | no static caller found → DELETE /api/academic/classes/{id}/members → app/api/academic/classes/[id]/members/route.ts:80 → ClassCohort → ClassMembership | the client and handler locations, then each store boundary | exact |
| `PATCH /api/academic/classes/{id}` | outbound request | no static caller found → PATCH /api/academic/classes/{id} → app/api/academic/classes/[id]/route.ts:9 → Center → ClassCohort → User | the client and handler locations, then each store boundary | exact |
| `POST /api/academic/classes/{id}/schedule` | outbound request | no static caller found → POST /api/academic/classes/{id}/schedule → app/api/academic/classes/[id]/schedule/route.ts:62 → Center → ClassCohort → ClassScheduleRule → Session | the client and handler locations, then each store boundary | exact |
| `POST /api/academic/classes` | outbound request | no static caller found → POST /api/academic/classes → app/api/academic/classes/route.ts:65 → Center → ClassCohort → User | the client and handler locations, then each store boundary | exact |
| `PUT /api/academic/centre-settings` | outbound request | no static caller found → PUT /api/academic/centre-settings → app/api/academic/centre-settings/route.ts:37 → AuditEvent → Center | the client and handler locations, then each store boundary | exact |
| `POST /api/v1/promotion-tests` | outbound request | no static caller found → POST /api/v1/promotion-tests → app/api/v1/promotion-tests/route.ts:131 → AgePromotionTest → AssessmentAge | the client and handler locations, then each store boundary | exact |

## Not known from the source

- Business purpose and rules: the source shows what the code touches, not why.
- Authorization: middleware, guards and server-action checks are not modelled.
- Request and response shapes the source does not declare as models.
- Runtime behaviour: which branches run, feature flags, environment configuration.
