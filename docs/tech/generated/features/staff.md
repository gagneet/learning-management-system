<!-- produced by repolens 0.3.0 caa2bc821d20 source 8cf541b77cd0 extras sqlglot,tree-sitter -->
# Feature group: staff

A feature group is a route area named by its first path segment, not a business feature. Rename it and write its purpose; the facts below are what the source shows.

> The analysis was incomplete, so this page may miss evidence. See index.md.

```mermaid
mindmap
  root(("staff"))
    m1["API"]
      m2["POST /api/v1/staff"]
    m3["Code: router"]
      m4["app/api/v1/staff/route.ts"]
    m5["Code: service"]
      m6["lib/academic/route-helpers.ts"]
      m7["lib/audit.ts"]
    m8["Code: model"]
      m9["prisma/migrations/20260412232000_baseline_existing_schema/migration.sql"]
      m10["prisma/migrations/20261201020000_centre_curriculum_timezone_decimal_amounts/migr"]
      m11["prisma/migrations/20261210100000_people_management/migration.sql"]
      m12["prisma/migrations/20261214090000_forgot_password/migration.sql"]
      m13["prisma/schema.prisma"]
    m14["Stores"]
      m15["Center (PostgreSQL table)"]
      m16["AuditEvent (PostgreSQL table)"]
      m17["User (PostgreSQL table)"]
    m18["Gaps"]
      m19["API_HANDLER_WITHOUT_STATIC_CALLER app/api/v1/staff/route.ts"]
```

## Endpoints

| Method | Path | Handler | Callers | Stores | Resolution |
|---|---|---|---|---|---|
| POST | `/api/v1/staff` | app/api/v1/staff/route.ts:16 | none found | AuditEvent, Center, User | exact |

## Pages

None found.

## Files by layer

| File | Layer |
|---|---|
| app/api/v1/staff/route.ts | router |
| lib/academic/route-helpers.ts | service |
| lib/audit.ts | service |
| prisma/migrations/20260412232000_baseline_existing_schema/migration.sql | model |
| prisma/migrations/20261201020000_centre_curriculum_timezone_decimal_amounts/migration.sql | model |
| prisma/migrations/20261210100000_people_management/migration.sql | model |
| prisma/migrations/20261214090000_forgot_password/migration.sql | model |
| prisma/schema.prisma | model |

## Gaps

| Code | Severity | Evidence | Message |
|---|---|---|---|
| API_HANDLER_WITHOUT_STATIC_CALLER | info | app/api/v1/staff/route.ts | No static frontend caller was found for POST /api/v1/staff. |

## Debugging plan

These are static trace candidates. Repository Lens adds no logger, span, dependency or build hook to the application.

Start with `repolens analyze --query staff`. If you add runtime telemetry, carry one trace or request id across the client, handler and store boundaries; record route templates, status, duration and error class, and exclude bodies, authorization headers, cookies and secrets.

| Request | Direction | Static chain | First check | Resolution |
|---|---|---|---|---|
| `POST /api/v1/staff` | feature endpoint | no static caller found → POST /api/v1/staff → app/api/v1/staff/route.ts:16 → AuditEvent → Center → User | the client and handler locations, then each store boundary | exact |

## Not known from the source

- Business purpose and rules: the source shows what the code touches, not why.
- Authorization: middleware, guards and server-action checks are not modelled.
- Request and response shapes the source does not declare as models.
- Runtime behaviour: which branches run, feature flags, environment configuration.
