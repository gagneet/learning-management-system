<!-- produced by repolens 0.3.0 caa2bc821d20 source 8cf541b77cd0 extras sqlglot,tree-sitter -->
# Feature group: families

A feature group is a route area named by its first path segment, not a business feature. Rename it and write its purpose; the facts below are what the source shows.

> The analysis was incomplete, so this page may miss evidence. See index.md.

```mermaid
mindmap
  root(("families"))
    m1["API"]
      m2["POST /api/v1/families"]
      m3["POST /api/v1/families/#123;id#125;/students"]
    m4["Code: router"]
      m5["app/api/v1/families/#91;id#93;/students/route.ts"]
      m6["app/api/v1/families/route.ts"]
    m7["Code: service"]
      m8["lib/academic/route-helpers.ts"]
      m9["lib/audit.ts"]
    m10["Code: model"]
      m11["prisma/migrations/20260412232000_baseline_existing_schema/migration.sql"]
      m12["prisma/migrations/20261201020000_centre_curriculum_timezone_decimal_amounts/migr"]
      m13["prisma/migrations/20261210100000_people_management/migration.sql"]
      m14["prisma/migrations/20261214090000_forgot_password/migration.sql"]
      m15["prisma/schema.prisma"]
    m16["Stores"]
      m17["Center (PostgreSQL table)"]
      m18["AuditEvent (PostgreSQL table)"]
      m19["User (PostgreSQL table)"]
    m20["Gaps"]
      m21["API_HANDLER_WITHOUT_STATIC_CALLER app/api/v1/families/#91;id#93;/students/route.ts"]
      m22["API_HANDLER_WITHOUT_STATIC_CALLER app/api/v1/families/route.ts"]
```

## Endpoints

| Method | Path | Handler | Callers | Stores | Resolution |
|---|---|---|---|---|---|
| POST | `/api/v1/families` | app/api/v1/families/route.ts:15 | none found | AuditEvent, Center, User | exact |
| POST | `/api/v1/families/{id}/students` | app/api/v1/families/[id]/students/route.ts:16 | none found | AuditEvent, Center, User | exact |

## Pages

None found.

## Files by layer

| File | Layer |
|---|---|
| app/api/v1/families/[id]/students/route.ts | router |
| app/api/v1/families/route.ts | router |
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
| API_HANDLER_WITHOUT_STATIC_CALLER | info | app/api/v1/families/[id]/students/route.ts | No static frontend caller was found for POST /api/v1/families/{dynamic}/students. |
| API_HANDLER_WITHOUT_STATIC_CALLER | info | app/api/v1/families/route.ts | No static frontend caller was found for POST /api/v1/families. |

## Debugging plan

These are static trace candidates. Repository Lens adds no logger, span, dependency or build hook to the application.

Start with `repolens analyze --query families`. If you add runtime telemetry, carry one trace or request id across the client, handler and store boundaries; record route templates, status, duration and error class, and exclude bodies, authorization headers, cookies and secrets.

| Request | Direction | Static chain | First check | Resolution |
|---|---|---|---|---|
| `POST /api/v1/families` | feature endpoint | no static caller found → POST /api/v1/families → app/api/v1/families/route.ts:15 → AuditEvent → Center → User | the client and handler locations, then each store boundary | exact |
| `POST /api/v1/families/{id}/students` | feature endpoint | no static caller found → POST /api/v1/families/{id}/students → app/api/v1/families/[id]/students/route.ts:16 → AuditEvent → Center → User | the client and handler locations, then each store boundary | exact |

## Not known from the source

- Business purpose and rules: the source shows what the code touches, not why.
- Authorization: middleware, guards and server-action checks are not modelled.
- Request and response shapes the source does not declare as models.
- Runtime behaviour: which branches run, feature flags, environment configuration.
