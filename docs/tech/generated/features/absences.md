<!-- produced by repolens 0.3.0 caa2bc821d20 source 8cf541b77cd0 extras sqlglot,tree-sitter -->
# Feature group: absences

A feature group is a route area named by its first path segment, not a business feature. Rename it and write its purpose; the facts below are what the source shows.

> The analysis was incomplete, so this page may miss evidence. See index.md.

```mermaid
mindmap
  root(("absences"))
    m1["API"]
      m2["POST /api/v1/absences"]
    m3["Code: router"]
      m4["app/api/v1/absences/route.ts"]
    m5["Code: service"]
      m6["lib/academic/route-helpers.ts"]
      m7["lib/audit.ts"]
      m8["lib/catchups.ts"]
    m9["Code: model"]
      m10["prisma/migrations/20260412232000_baseline_existing_schema/migration.sql"]
      m11["prisma/migrations/20261201020000_centre_curriculum_timezone_decimal_amounts/migr"]
      m12["prisma/migrations/20261208120000_enrollment_ended/migration.sql"]
      m13["prisma/migrations/20261208140000_session_wrap_up/migration.sql"]
      m14["prisma/migrations/20261209130000_attendance_location/migration.sql"]
      m15["prisma/schema.prisma"]
    m16["Code: frontend"]
      m17["components/parent/ReportAbsenceButton.tsx"]
    m18["Stores"]
      m19["Center (PostgreSQL table)"]
      m20["User (PostgreSQL table)"]
      m21["StudentSessionEnrollment (PostgreSQL table)"]
      m22["AttendanceRecord (PostgreSQL table)"]
      m23["Notification (PostgreSQL table)"]
      m24["AuditEvent (PostgreSQL table)"]
      m25["CatchUpPackage (PostgreSQL table)"]
```

## Endpoints

| Method | Path | Handler | Callers | Stores | Resolution |
|---|---|---|---|---|---|
| POST | `/api/v1/absences` | app/api/v1/absences/route.ts:23 | components/parent/ReportAbsenceButton.tsx:98 | AttendanceRecord, AuditEvent, CatchUpPackage, Center, Notification, StudentSessionEnrollment, User | exact |

## Pages

None found.

## Files by layer

| File | Layer |
|---|---|
| app/api/v1/absences/route.ts | router |
| components/parent/ReportAbsenceButton.tsx | frontend |
| lib/academic/route-helpers.ts | service |
| lib/audit.ts | service |
| lib/catchups.ts | service |
| prisma/migrations/20260412232000_baseline_existing_schema/migration.sql | model |
| prisma/migrations/20261201020000_centre_curriculum_timezone_decimal_amounts/migration.sql | model |
| prisma/migrations/20261208120000_enrollment_ended/migration.sql | model |
| prisma/migrations/20261208140000_session_wrap_up/migration.sql | model |
| prisma/migrations/20261209130000_attendance_location/migration.sql | model |
| prisma/schema.prisma | model |

## Gaps

No diagnostics in this group's files or endpoints.

## Debugging plan

These are static trace candidates. Repository Lens adds no logger, span, dependency or build hook to the application.

Start with `repolens analyze --query absences`. If you add runtime telemetry, carry one trace or request id across the client, handler and store boundaries; record route templates, status, duration and error class, and exclude bodies, authorization headers, cookies and secrets.

| Request | Direction | Static chain | First check | Resolution |
|---|---|---|---|---|
| `POST /api/v1/absences` | feature endpoint | components/parent/ReportAbsenceButton.tsx:98 → POST /api/v1/absences → app/api/v1/absences/route.ts:23 → AttendanceRecord → AuditEvent → CatchUpPackage → Center → Notification → StudentSessionEnrollment → User | the client and handler locations, then each store boundary | exact |

## Not known from the source

- Business purpose and rules: the source shows what the code touches, not why.
- Authorization: middleware, guards and server-action checks are not modelled.
- Request and response shapes the source does not declare as models.
- Runtime behaviour: which branches run, feature flags, environment configuration.
