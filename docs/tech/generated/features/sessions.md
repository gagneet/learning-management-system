<!-- produced by repolens 0.3.0 caa2bc821d20 source 8cf541b77cd0 extras sqlglot,tree-sitter -->
# Feature group: sessions

A feature group is a route area named by its first path segment, not a business feature. Rename it and write its purpose; the facts below are what the source shows.

> The analysis was incomplete, so this page may miss evidence. See index.md.

```mermaid
mindmap
  root(("sessions"))
    m1["API"]
      m2["GET /api/sessions/#123;id#125;"]
      m3["PUT /api/sessions/#123;id#125;"]
    m4["Code: router"]
      m5["app/api/sessions/#91;id#93;/route.ts"]
    m6["Code: service"]
      m7["app/api/academic/sessions/#91;sessionId#93;/route.ts"]
      m8["lib/audit.ts"]
      m9["lib/catchups.ts"]
      m10["lib/help-requests-db.ts"]
      m11["lib/notifications-db.ts"]
      m12["lib/request-cache.ts"]
      m13["lib/tutoring/booking-conflicts.ts"]
      m14["lib/tutoring/session-end.ts"]
    m15["Code: model"]
      m16["prisma/migrations/20260412232000_baseline_existing_schema/migration.sql"]
      m17["prisma/migrations/20261201020000_centre_curriculum_timezone_decimal_amounts/migr"]
      m18["prisma/migrations/20261201030000_tutoring_group_size/migration.sql"]
      m19["prisma/migrations/20261201060000_remove_legacy_level_exercises/migration.sql"]
      m20["prisma/migrations/20261208120000_enrollment_ended/migration.sql"]
      m21["prisma/migrations/20261208140000_session_wrap_up/migration.sql"]
      m22["prisma/migrations/20261209130000_attendance_location/migration.sql"]
      m23["prisma/migrations/20261209140000_attendance_parent_notice/migration.sql"]
      m24["prisma/migrations/20261210100000_people_management/migration.sql"]
      m25["prisma/migrations/20261214090000_forgot_password/migration.sql"]
      m26["prisma/migrations/20261216090000_notification_settled_at/migration.sql"]
      m27["prisma/migrations/20261217090000_notification_user_created_index/migration.sql"]
      m28["prisma/schema.prisma"]
    m29["Stores"]
      m30["Center (PostgreSQL table)"]
      m31["Session (PostgreSQL table)"]
      m32["User (PostgreSQL table)"]
      m33["AttendanceRecord (PostgreSQL table)"]
      m34["CatchUpPackage (PostgreSQL table)"]
      m35["HelpRequest (PostgreSQL table)"]
      m36["AuditEvent (PostgreSQL table)"]
      m37["Notification (PostgreSQL table)"]
      m38["StudentSessionEnrollment (PostgreSQL table)"]
    m39["Gaps"]
      m40["API_HANDLER_WITHOUT_STATIC_CALLER app/api/academic/sessions/#91;sessionId#93;/route.ts"]
      m41["API_HANDLER_WITHOUT_STATIC_CALLER app/api/sessions/#91;id#93;/route.ts"]
      m42["API_HANDLER_WITHOUT_STATIC_CALLER app/api/sessions/#91;id#93;/route.ts"]
```

## Endpoints

| Method | Path | Handler | Callers | Stores | Resolution |
|---|---|---|---|---|---|
| GET | `/api/sessions/{id}` | app/api/sessions/[id]/route.ts:7 | none found | Center, Session, User | exact |
| PUT | `/api/sessions/{id}` | app/api/sessions/[id]/route.ts:17 | none found | AttendanceRecord, AuditEvent, CatchUpPackage, Center, HelpRequest, Notification, Session, StudentSessionEnrollment | exact |

## Pages

None found.

## Files by layer

| File | Layer |
|---|---|
| app/api/academic/sessions/[sessionId]/route.ts | service |
| app/api/sessions/[id]/route.ts | router |
| lib/audit.ts | service |
| lib/catchups.ts | service |
| lib/help-requests-db.ts | service |
| lib/notifications-db.ts | service |
| lib/request-cache.ts | service |
| lib/tutoring/booking-conflicts.ts | service |
| lib/tutoring/session-end.ts | service |
| prisma/migrations/20260412232000_baseline_existing_schema/migration.sql | model |
| prisma/migrations/20261201020000_centre_curriculum_timezone_decimal_amounts/migration.sql | model |
| prisma/migrations/20261201030000_tutoring_group_size/migration.sql | model |
| prisma/migrations/20261201060000_remove_legacy_level_exercises/migration.sql | model |
| prisma/migrations/20261208120000_enrollment_ended/migration.sql | model |
| prisma/migrations/20261208140000_session_wrap_up/migration.sql | model |
| prisma/migrations/20261209130000_attendance_location/migration.sql | model |
| prisma/migrations/20261209140000_attendance_parent_notice/migration.sql | model |
| prisma/migrations/20261210100000_people_management/migration.sql | model |
| prisma/migrations/20261214090000_forgot_password/migration.sql | model |
| prisma/migrations/20261216090000_notification_settled_at/migration.sql | model |
| prisma/migrations/20261217090000_notification_user_created_index/migration.sql | model |
| prisma/schema.prisma | model |

## Gaps

| Code | Severity | Evidence | Message |
|---|---|---|---|
| API_HANDLER_WITHOUT_STATIC_CALLER | info | app/api/academic/sessions/[sessionId]/route.ts | No static frontend caller was found for GET /api/academic/sessions/{dynamic}. |
| API_HANDLER_WITHOUT_STATIC_CALLER | info | app/api/sessions/[id]/route.ts | No static frontend caller was found for GET /api/sessions/{dynamic}. |
| API_HANDLER_WITHOUT_STATIC_CALLER | info | app/api/sessions/[id]/route.ts | No static frontend caller was found for PUT /api/sessions/{dynamic}. |

## Debugging plan

These are static trace candidates. Repository Lens adds no logger, span, dependency or build hook to the application.

Start with `repolens analyze --query sessions`. If you add runtime telemetry, carry one trace or request id across the client, handler and store boundaries; record route templates, status, duration and error class, and exclude bodies, authorization headers, cookies and secrets.

| Request | Direction | Static chain | First check | Resolution |
|---|---|---|---|---|
| `GET /api/sessions/{id}` | feature endpoint | no static caller found → GET /api/sessions/{id} → app/api/sessions/[id]/route.ts:7 → Center → Session → User | the client and handler locations, then each store boundary | exact |
| `PUT /api/sessions/{id}` | feature endpoint | no static caller found → PUT /api/sessions/{id} → app/api/sessions/[id]/route.ts:17 → AttendanceRecord → AuditEvent → CatchUpPackage → Center → HelpRequest → Notification → Session → StudentSessionEnrollment | the client and handler locations, then each store boundary | exact |

## Not known from the source

- Business purpose and rules: the source shows what the code touches, not why.
- Authorization: middleware, guards and server-action checks are not modelled.
- Request and response shapes the source does not declare as models.
- Runtime behaviour: which branches run, feature flags, environment configuration.
