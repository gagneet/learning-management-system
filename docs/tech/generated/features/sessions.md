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
      m13["lib/audit.ts"]
      m14["lib/tutoring/consent.ts"]
      m15["lib/tutoring/session-end.ts"]
    m16["Code: model"]
      m17["prisma/migrations/20260412232000_baseline_existing_schema/migration.sql"]
      m18["prisma/migrations/20261201020000_centre_curriculum_timezone_decimal_amounts/migr"]
      m19["prisma/migrations/20261201030000_tutoring_group_size/migration.sql"]
      m20["prisma/migrations/20261201060000_remove_legacy_level_exercises/migration.sql"]
      m21["prisma/migrations/20261201120000_guardian_consent/migration.sql"]
      m22["prisma/migrations/20261208120000_enrollment_ended/migration.sql"]
      m23["prisma/migrations/20261208140000_session_wrap_up/migration.sql"]
      m24["prisma/schema.prisma"]
    m25["Stores"]
      m26["Session (PostgreSQL table)"]
      m27["User (PostgreSQL table)"]
      m28["AuditEvent (PostgreSQL table)"]
      m29["GuardianConsent (PostgreSQL table)"]
      m30["StudentSessionEnrollment (PostgreSQL table)"]
      m31["HelpRequest (PostgreSQL table)"]
      m32["VideoParticipant (PostgreSQL table)"]
    m33["Gaps"]
      m34["API_HANDLER_WITHOUT_STATIC_CALLER app/api/academic/sessions/#91;sessionId#93;/route.ts"]
      m35["API_HANDLER_WITHOUT_STATIC_CALLER app/api/sessions/#91;id#93;/route.ts"]
      m36["API_HANDLER_WITHOUT_STATIC_CALLER app/api/sessions/#91;id#93;/route.ts"]
      m37["API_HANDLER_WITHOUT_STATIC_CALLER app/api/sessions/#91;id#93;/video/create/route.ts"]
      m38["API_HANDLER_WITHOUT_STATIC_CALLER app/api/sessions/#91;id#93;/video/create/route.ts"]
      m39["API_HANDLER_WITHOUT_STATIC_CALLER app/api/sessions/#91;id#93;/video/token/route.ts"]
```

## Endpoints

| Method | Path | Handler | Callers | Stores | Resolution |
|---|---|---|---|---|---|
| GET | `/api/sessions/{id}` | app/api/sessions/[id]/route.ts:7 | none found | Session, User | exact |
| POST | `/api/sessions/{id}/video/create` | app/api/sessions/[id]/video/create/route.ts:16 | none found | AuditEvent, GuardianConsent, Session | exact |
| PUT | `/api/sessions/{id}` | app/api/sessions/[id]/route.ts:17 | none found | AuditEvent, HelpRequest, Session, StudentSessionEnrollment | exact |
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
| lib/audit.ts | service |
| lib/tutoring/consent.ts | service |
| lib/tutoring/session-end.ts | service |
| prisma/migrations/20260412232000_baseline_existing_schema/migration.sql | model |
| prisma/migrations/20261201020000_centre_curriculum_timezone_decimal_amounts/migration.sql | model |
| prisma/migrations/20261201030000_tutoring_group_size/migration.sql | model |
| prisma/migrations/20261201060000_remove_legacy_level_exercises/migration.sql | model |
| prisma/migrations/20261201120000_guardian_consent/migration.sql | model |
| prisma/migrations/20261208120000_enrollment_ended/migration.sql | model |
| prisma/migrations/20261208140000_session_wrap_up/migration.sql | model |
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
| `GET /api/sessions/{id}` | feature endpoint | no static caller found → GET /api/sessions/{id} → app/api/sessions/[id]/route.ts:7 → Session → User | the client and handler locations, then each store boundary | exact |
| `POST /api/sessions/{id}/video/create` | feature endpoint | no static caller found → POST /api/sessions/{id}/video/create → app/api/sessions/[id]/video/create/route.ts:16 → AuditEvent → GuardianConsent → Session | the client and handler locations, then each store boundary | exact |
| `PUT /api/sessions/{id}` | feature endpoint | no static caller found → PUT /api/sessions/{id} → app/api/sessions/[id]/route.ts:17 → AuditEvent → HelpRequest → Session → StudentSessionEnrollment | the client and handler locations, then each store boundary | exact |
| `DELETE /api/sessions/{id}/video/create` | feature endpoint | no static caller found → DELETE /api/sessions/{id}/video/create → app/api/sessions/[id]/video/create/route.ts:155 → AuditEvent → Session | the client and handler locations, then each store boundary | exact |
| `GET /api/sessions/{id}/video/token` | feature endpoint | no static caller found → GET /api/sessions/{id}/video/token → app/api/sessions/[id]/video/token/route.ts:13 → GuardianConsent → Session → VideoParticipant | the client and handler locations, then each store boundary | exact |

## Not known from the source

- Business purpose and rules: the source shows what the code touches, not why.
- Authorization: middleware, guards and server-action checks are not modelled.
- Request and response shapes the source does not declare as models.
- Runtime behaviour: which branches run, feature flags, environment configuration.
