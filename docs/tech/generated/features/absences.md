<!-- produced by repolens 0.3.0 caa2bc821d20 source 8cf541b77cd0 extras sqlglot,tree-sitter -->
# Feature group: absences

A feature group is a route area named by its first path segment, not a business feature. Rename it and write its purpose; the facts below are what the source shows.

> The analysis was incomplete, so this page may miss evidence. See index.md.

```mermaid
mindmap
  root(("absences"))
    m1["API"]
      m2["DELETE /api/v1/absences"]
      m3["POST /api/v1/absences"]
    m4["Code: router"]
      m5["app/api/v1/absences/route.ts"]
    m6["Code: service"]
      m7["lib/academic/route-helpers.ts"]
      m8["lib/audit.ts"]
      m9["lib/catchups.ts"]
      m10["lib/notifications-db.ts"]
    m11["Code: model"]
      m12["prisma/migrations/20260412232000_baseline_existing_schema/migration.sql"]
      m13["prisma/migrations/20261201020000_centre_curriculum_timezone_decimal_amounts/migr"]
      m14["prisma/migrations/20261208120000_enrollment_ended/migration.sql"]
      m15["prisma/migrations/20261208140000_session_wrap_up/migration.sql"]
      m16["prisma/migrations/20261209130000_attendance_location/migration.sql"]
      m17["prisma/migrations/20261209140000_attendance_parent_notice/migration.sql"]
      m18["prisma/migrations/20261210100000_people_management/migration.sql"]
      m19["prisma/migrations/20261214090000_forgot_password/migration.sql"]
      m20["prisma/migrations/20261216090000_notification_settled_at/migration.sql"]
      m21["prisma/schema.prisma"]
    m22["Code: frontend"]
      m23["components/parent/ReportAbsenceButton.tsx"]
      m24["components/parent/WithdrawAbsenceButton.tsx"]
    m25["Stores"]
      m26["AttendanceRecord (PostgreSQL table)"]
      m27["CatchUpPackage (PostgreSQL table)"]
      m28["Center (PostgreSQL table)"]
      m29["Notification (PostgreSQL table)"]
      m30["AuditEvent (PostgreSQL table)"]
      m31["User (PostgreSQL table)"]
      m32["StudentSessionEnrollment (PostgreSQL table)"]
```

## Endpoints

| Method | Path | Handler | Callers | Stores | Resolution |
|---|---|---|---|---|---|
| DELETE | `/api/v1/absences` | app/api/v1/absences/route.ts:156 | components/parent/WithdrawAbsenceButton.tsx:35 | AttendanceRecord, AuditEvent, CatchUpPackage, Center, Notification, StudentSessionEnrollment, User | exact |
| POST | `/api/v1/absences` | app/api/v1/absences/route.ts:39 | components/parent/ReportAbsenceButton.tsx:112 | AttendanceRecord, AuditEvent, CatchUpPackage, Center, Notification, StudentSessionEnrollment, User | exact |

## Pages

None found.

## Files by layer

| File | Layer |
|---|---|
| app/api/v1/absences/route.ts | router |
| components/parent/ReportAbsenceButton.tsx | frontend |
| components/parent/WithdrawAbsenceButton.tsx | frontend |
| lib/academic/route-helpers.ts | service |
| lib/audit.ts | service |
| lib/catchups.ts | service |
| lib/notifications-db.ts | service |
| prisma/migrations/20260412232000_baseline_existing_schema/migration.sql | model |
| prisma/migrations/20261201020000_centre_curriculum_timezone_decimal_amounts/migration.sql | model |
| prisma/migrations/20261208120000_enrollment_ended/migration.sql | model |
| prisma/migrations/20261208140000_session_wrap_up/migration.sql | model |
| prisma/migrations/20261209130000_attendance_location/migration.sql | model |
| prisma/migrations/20261209140000_attendance_parent_notice/migration.sql | model |
| prisma/migrations/20261210100000_people_management/migration.sql | model |
| prisma/migrations/20261214090000_forgot_password/migration.sql | model |
| prisma/migrations/20261216090000_notification_settled_at/migration.sql | model |
| prisma/schema.prisma | model |

## Gaps

No diagnostics in this group's files or endpoints.

## Debugging plan

These are static trace candidates. Repository Lens adds no logger, span, dependency or build hook to the application.

Start with `repolens analyze --query absences`. If you add runtime telemetry, carry one trace or request id across the client, handler and store boundaries; record route templates, status, duration and error class, and exclude bodies, authorization headers, cookies and secrets.

| Request | Direction | Static chain | First check | Resolution |
|---|---|---|---|---|
| `DELETE /api/v1/absences` | feature endpoint | components/parent/WithdrawAbsenceButton.tsx:35 → DELETE /api/v1/absences → app/api/v1/absences/route.ts:156 → AttendanceRecord → AuditEvent → CatchUpPackage → Center → Notification → StudentSessionEnrollment → User | the client and handler locations, then each store boundary | exact |
| `POST /api/v1/absences` | feature endpoint | components/parent/ReportAbsenceButton.tsx:112 → POST /api/v1/absences → app/api/v1/absences/route.ts:39 → AttendanceRecord → AuditEvent → CatchUpPackage → Center → Notification → StudentSessionEnrollment → User | the client and handler locations, then each store boundary | exact |

## Not known from the source

- Business purpose and rules: the source shows what the code touches, not why.
- Authorization: middleware, guards and server-action checks are not modelled.
- Request and response shapes the source does not declare as models.
- Runtime behaviour: which branches run, feature flags, environment configuration.
