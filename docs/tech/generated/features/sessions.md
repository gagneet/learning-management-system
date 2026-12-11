<!-- produced by repolens 0.3.0 caa2bc821d20 source 8cf541b77cd0 extras sqlglot,tree-sitter -->
# Feature group: sessions

A feature group is a route area named by its first path segment, not a business feature. Rename it and write its purpose; the facts below are what the source shows.

> The analysis was incomplete, so this page may miss evidence. See index.md.

```mermaid
mindmap
  root(("sessions"))
    m1["API"]
      m2["GET /api/sessions/#123;id#125;"]
      m3["POST /api/sessions/#123;id#125;/video/create"]
      m4["PUT /api/sessions/#123;id#125;"]
      m5["DELETE /api/sessions/#123;id#125;/video/create"]
      m6["GET /api/sessions/#123;id#125;/video/token"]
    m7["Code: router"]
      m8["app/api/sessions/#91;id#93;/route.ts"]
      m9["app/api/sessions/#91;id#93;/video/create/route.ts"]
      m10["app/api/sessions/#91;id#93;/video/token/route.ts"]
    m11["Code: service"]
      m12["app/api/academic/sessions/#91;sessionId#93;/route.ts"]
      m13["lib/academic/route-helpers.ts"]
      m14["lib/audit.ts"]
      m15["lib/catchups.ts"]
      m16["lib/help-requests-db.ts"]
      m17["lib/notifications-db.ts"]
      m18["lib/tutor-student-access.ts"]
      m19["lib/tutoring/booking-conflicts.ts"]
      m20["lib/tutoring/consent.ts"]
      m21["lib/tutoring/session-end.ts"]
    m22["Code: model"]
      m23["prisma/migrations/20260412232000_baseline_existing_schema/migration.sql"]
      m24["prisma/migrations/20261201020000_centre_curriculum_timezone_decimal_amounts/migr"]
      m25["prisma/migrations/20261201030000_tutoring_group_size/migration.sql"]
      m26["prisma/migrations/20261201060000_remove_legacy_level_exercises/migration.sql"]
      m27["prisma/migrations/20261201120000_guardian_consent/migration.sql"]
      m28["prisma/migrations/20261208120000_enrollment_ended/migration.sql"]
      m29["prisma/migrations/20261208140000_session_wrap_up/migration.sql"]
      m30["prisma/migrations/20261209130000_attendance_location/migration.sql"]
      m31["prisma/migrations/20261209140000_attendance_parent_notice/migration.sql"]
      m32["prisma/migrations/20261210100000_people_management/migration.sql"]
      m33["prisma/migrations/20261214090000_forgot_password/migration.sql"]
      m34["prisma/migrations/20261216090000_notification_settled_at/migration.sql"]
      m35["prisma/schema.prisma"]
    m36["Stores"]
      m37["Session (PostgreSQL table)"]
      m38["User (PostgreSQL table)"]
      m39["Center (PostgreSQL table)"]
      m40["AuditEvent (PostgreSQL table)"]
      m41["GuardianConsent (PostgreSQL table)"]
      m42["HelpRequest (PostgreSQL table)"]
      m43["Notification (PostgreSQL table)"]
      m44["AttendanceRecord (PostgreSQL table)"]
      m45["CatchUpPackage (PostgreSQL table)"]
      m46["StudentSessionEnrollment (PostgreSQL table)"]
      m47["VideoParticipant (PostgreSQL table)"]
    m48["Gaps"]
      m49["API_HANDLER_WITHOUT_STATIC_CALLER app/api/academic/sessions/#91;sessionId#93;/route.ts"]
      m50["API_HANDLER_WITHOUT_STATIC_CALLER app/api/sessions/#91;id#93;/route.ts"]
      m51["API_HANDLER_WITHOUT_STATIC_CALLER app/api/sessions/#91;id#93;/route.ts"]
      m52["API_HANDLER_WITHOUT_STATIC_CALLER app/api/sessions/#91;id#93;/video/create/route.ts"]
      m53["API_HANDLER_WITHOUT_STATIC_CALLER app/api/sessions/#91;id#93;/video/create/route.ts"]
      m54["API_HANDLER_WITHOUT_STATIC_CALLER app/api/sessions/#91;id#93;/video/token/route.ts"]
```

## Endpoints

| Method | Path | Handler | Callers | Stores | Resolution |
|---|---|---|---|---|---|
| GET | `/api/sessions/{id}` | app/api/sessions/[id]/route.ts:7 | none found | Center, Session, User | exact |
| POST | `/api/sessions/{id}/video/create` | app/api/sessions/[id]/video/create/route.ts:16 | none found | AuditEvent, GuardianConsent, Session | exact |
| PUT | `/api/sessions/{id}` | app/api/sessions/[id]/route.ts:17 | none found | AttendanceRecord, AuditEvent, CatchUpPackage, Center, HelpRequest, Notification, Session, StudentSessionEnrollment | exact |
| DELETE | `/api/sessions/{id}/video/create` | app/api/sessions/[id]/video/create/route.ts:155 | none found | AuditEvent, Session | exact |
| GET | `/api/sessions/{id}/video/token` | app/api/sessions/[id]/video/token/route.ts:13 | none found | GuardianConsent, Session, VideoParticipant | exact |

## Pages

None found.

## Files by layer

| File | Layer |
|---|---|
| app/api/academic/sessions/[sessionId]/route.ts | service |
| app/api/sessions/[id]/route.ts | router |
| app/api/sessions/[id]/video/create/route.ts | router |
| app/api/sessions/[id]/video/token/route.ts | router |
| lib/academic/route-helpers.ts | service |
| lib/audit.ts | service |
| lib/catchups.ts | service |
| lib/help-requests-db.ts | service |
| lib/notifications-db.ts | service |
| lib/tutor-student-access.ts | service |
| lib/tutoring/booking-conflicts.ts | service |
| lib/tutoring/consent.ts | service |
| lib/tutoring/session-end.ts | service |
| prisma/migrations/20260412232000_baseline_existing_schema/migration.sql | model |
| prisma/migrations/20261201020000_centre_curriculum_timezone_decimal_amounts/migration.sql | model |
| prisma/migrations/20261201030000_tutoring_group_size/migration.sql | model |
| prisma/migrations/20261201060000_remove_legacy_level_exercises/migration.sql | model |
| prisma/migrations/20261201120000_guardian_consent/migration.sql | model |
| prisma/migrations/20261208120000_enrollment_ended/migration.sql | model |
| prisma/migrations/20261208140000_session_wrap_up/migration.sql | model |
| prisma/migrations/20261209130000_attendance_location/migration.sql | model |
| prisma/migrations/20261209140000_attendance_parent_notice/migration.sql | model |
| prisma/migrations/20261210100000_people_management/migration.sql | model |
| prisma/migrations/20261214090000_forgot_password/migration.sql | model |
| prisma/migrations/20261216090000_notification_settled_at/migration.sql | model |
| prisma/schema.prisma | model |

## Gaps

| Code | Severity | Evidence | Message |
|---|---|---|---|
| API_HANDLER_WITHOUT_STATIC_CALLER | info | app/api/academic/sessions/[sessionId]/route.ts | No static frontend caller was found for GET /api/academic/sessions/{dynamic}. |
| API_HANDLER_WITHOUT_STATIC_CALLER | info | app/api/sessions/[id]/route.ts | No static frontend caller was found for GET /api/sessions/{dynamic}. |
| API_HANDLER_WITHOUT_STATIC_CALLER | info | app/api/sessions/[id]/route.ts | No static frontend caller was found for PUT /api/sessions/{dynamic}. |
| API_HANDLER_WITHOUT_STATIC_CALLER | info | app/api/sessions/[id]/video/create/route.ts | No static frontend caller was found for DELETE /api/sessions/{dynamic}/video/create. |
| API_HANDLER_WITHOUT_STATIC_CALLER | info | app/api/sessions/[id]/video/create/route.ts | No static frontend caller was found for POST /api/sessions/{dynamic}/video/create. |
| API_HANDLER_WITHOUT_STATIC_CALLER | info | app/api/sessions/[id]/video/token/route.ts | No static frontend caller was found for GET /api/sessions/{dynamic}/video/token. |

## Debugging plan

These are static trace candidates. Repository Lens adds no logger, span, dependency or build hook to the application.

Start with `repolens analyze --query sessions`. If you add runtime telemetry, carry one trace or request id across the client, handler and store boundaries; record route templates, status, duration and error class, and exclude bodies, authorization headers, cookies and secrets.

| Request | Direction | Static chain | First check | Resolution |
|---|---|---|---|---|
| `GET /api/sessions/{id}` | feature endpoint | no static caller found → GET /api/sessions/{id} → app/api/sessions/[id]/route.ts:7 → Center → Session → User | the client and handler locations, then each store boundary | exact |
| `POST /api/sessions/{id}/video/create` | feature endpoint | no static caller found → POST /api/sessions/{id}/video/create → app/api/sessions/[id]/video/create/route.ts:16 → AuditEvent → GuardianConsent → Session | the client and handler locations, then each store boundary | exact |
| `PUT /api/sessions/{id}` | feature endpoint | no static caller found → PUT /api/sessions/{id} → app/api/sessions/[id]/route.ts:17 → AttendanceRecord → AuditEvent → CatchUpPackage → Center → HelpRequest → Notification → Session → StudentSessionEnrollment | the client and handler locations, then each store boundary | exact |
| `DELETE /api/sessions/{id}/video/create` | feature endpoint | no static caller found → DELETE /api/sessions/{id}/video/create → app/api/sessions/[id]/video/create/route.ts:155 → AuditEvent → Session | the client and handler locations, then each store boundary | exact |
| `GET /api/sessions/{id}/video/token` | feature endpoint | no static caller found → GET /api/sessions/{id}/video/token → app/api/sessions/[id]/video/token/route.ts:13 → GuardianConsent → Session → VideoParticipant | the client and handler locations, then each store boundary | exact |

## Not known from the source

- Business purpose and rules: the source shows what the code touches, not why.
- Authorization: middleware, guards and server-action checks are not modelled.
- Request and response shapes the source does not declare as models.
- Runtime behaviour: which branches run, feature flags, environment configuration.
