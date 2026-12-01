<!-- produced by repolens 0.3.0 caa2bc821d20 source 8cf541b77cd0 extras sqlglot,tree-sitter -->
# Feature group: attendance

A feature group is a route area named by its first path segment, not a business feature. Rename it and write its purpose; the facts below are what the source shows.

> The analysis was incomplete, so this page may miss evidence. See index.md.

```mermaid
mindmap
  root(("attendance"))
    m1["API"]
      m2["POST /api/attendance"]
      m3["GET /api/attendance"]
    m4["Code: router"]
      m5["app/api/attendance/route.ts"]
    m6["Code: service"]
      m7["lib/audit.ts"]
      m8["lib/catchups.ts"]
    m9["Code: model"]
      m10["prisma/migrations/20260412232000_baseline_existing_schema/migration.sql"]
      m11["prisma/migrations/20261201030000_tutoring_group_size/migration.sql"]
      m12["prisma/schema.prisma"]
    m13["Stores"]
      m14["Session (PostgreSQL table)"]
      m15["AttendanceRecord (PostgreSQL table)"]
      m16["AuditEvent (PostgreSQL table)"]
      m17["CatchUpPackage (PostgreSQL table)"]
    m18["Gaps"]
      m19["API_HANDLER_WITHOUT_STATIC_CALLER app/api/attendance/route.ts"]
      m20["API_HANDLER_WITHOUT_STATIC_CALLER app/api/attendance/route.ts"]
```

## Endpoints

| Method | Path | Handler | Callers | Stores | Resolution |
|---|---|---|---|---|---|
| POST | `/api/attendance` | app/api/attendance/route.ts:28 | none found | AttendanceRecord, AuditEvent, CatchUpPackage, Session | exact |
| GET | `/api/attendance` | app/api/attendance/route.ts:175 | none found | AttendanceRecord | exact |

## Pages

None found.

## Files by layer

| File | Layer |
|---|---|
| app/api/attendance/route.ts | router |
| lib/audit.ts | service |
| lib/catchups.ts | service |
| prisma/migrations/20260412232000_baseline_existing_schema/migration.sql | model |
| prisma/migrations/20261201030000_tutoring_group_size/migration.sql | model |
| prisma/schema.prisma | model |

## Gaps

| Code | Severity | Evidence | Message |
|---|---|---|---|
| API_HANDLER_WITHOUT_STATIC_CALLER | info | app/api/attendance/route.ts | No static frontend caller was found for GET /api/attendance. |
| API_HANDLER_WITHOUT_STATIC_CALLER | info | app/api/attendance/route.ts | No static frontend caller was found for POST /api/attendance. |

## Debugging plan

These are static trace candidates. Repository Lens adds no logger, span, dependency or build hook to the application.

Start with `repolens analyze --query attendance`. If you add runtime telemetry, carry one trace or request id across the client, handler and store boundaries; record route templates, status, duration and error class, and exclude bodies, authorization headers, cookies and secrets.

| Request | Direction | Static chain | First check | Resolution |
|---|---|---|---|---|
| `POST /api/attendance` | feature endpoint | no static caller found → POST /api/attendance → app/api/attendance/route.ts:28 → AttendanceRecord → AuditEvent → CatchUpPackage → Session | the client and handler locations, then each store boundary | exact |
| `GET /api/attendance` | feature endpoint | no static caller found → GET /api/attendance → app/api/attendance/route.ts:175 → AttendanceRecord | the client and handler locations, then each store boundary | exact |

## Not known from the source

- Business purpose and rules: the source shows what the code touches, not why.
- Authorization: middleware, guards and server-action checks are not modelled.
- Request and response shapes the source does not declare as models.
- Runtime behaviour: which branches run, feature flags, environment configuration.
