<!-- produced by repolens 0.3.0 caa2bc821d20 source 8cf541b77cd0 extras sqlglot,tree-sitter -->
# Feature group: academic-profile

A feature group is a route area named by its first path segment, not a business feature. Rename it and write its purpose; the facts below are what the source shows.

> The analysis was incomplete, so this page may miss evidence. See index.md.

```mermaid
mindmap
  root(("academic-profile"))
    m1["API"]
      m2["PUT /api/academic-profile/#123;userId#125;"]
      m3["GET /api/academic-profile/#123;userId#125;"]
    m4["Code: router"]
      m5["app/api/academic-profile/#91;userId#93;/route.ts"]
    m6["Code: service"]
      m7["lib/audit.ts"]
    m8["Code: model"]
      m9["prisma/migrations/20260412232000_baseline_existing_schema/migration.sql"]
      m10["prisma/schema.prisma"]
    m11["Stores"]
      m12["AuditEvent (PostgreSQL table)"]
      m13["User (PostgreSQL table)"]
      m14["AcademicProfile (PostgreSQL table)"]
    m15["Gaps"]
      m16["API_HANDLER_WITHOUT_STATIC_CALLER app/api/academic-profile/#91;userId#93;/route.ts"]
      m17["API_HANDLER_WITHOUT_STATIC_CALLER app/api/academic-profile/#91;userId#93;/route.ts"]
```

## Endpoints

| Method | Path | Handler | Callers | Stores | Resolution |
|---|---|---|---|---|---|
| PUT | `/api/academic-profile/{userId}` | app/api/academic-profile/[userId]/route.ts:98 | none found | AcademicProfile, AuditEvent, User | exact |
| GET | `/api/academic-profile/{userId}` | app/api/academic-profile/[userId]/route.ts:8 | none found | AcademicProfile, User | exact |

## Pages

None found.

## Files by layer

| File | Layer |
|---|---|
| app/api/academic-profile/[userId]/route.ts | router |
| lib/audit.ts | service |
| prisma/migrations/20260412232000_baseline_existing_schema/migration.sql | model |
| prisma/schema.prisma | model |

## Gaps

| Code | Severity | Evidence | Message |
|---|---|---|---|
| API_HANDLER_WITHOUT_STATIC_CALLER | info | app/api/academic-profile/[userId]/route.ts | No static frontend caller was found for GET /api/academic-profile/{dynamic}. |
| API_HANDLER_WITHOUT_STATIC_CALLER | info | app/api/academic-profile/[userId]/route.ts | No static frontend caller was found for PUT /api/academic-profile/{dynamic}. |

## Debugging plan

These are static trace candidates. Repository Lens adds no logger, span, dependency or build hook to the application.

Start with `repolens analyze --query academic-profile`. If you add runtime telemetry, carry one trace or request id across the client, handler and store boundaries; record route templates, status, duration and error class, and exclude bodies, authorization headers, cookies and secrets.

| Request | Direction | Static chain | First check | Resolution |
|---|---|---|---|---|
| `PUT /api/academic-profile/{userId}` | feature endpoint | no static caller found → PUT /api/academic-profile/{userId} → app/api/academic-profile/[userId]/route.ts:98 → AcademicProfile → AuditEvent → User | the client and handler locations, then each store boundary | exact |
| `GET /api/academic-profile/{userId}` | feature endpoint | no static caller found → GET /api/academic-profile/{userId} → app/api/academic-profile/[userId]/route.ts:8 → AcademicProfile → User | the client and handler locations, then each store boundary | exact |

## Not known from the source

- Business purpose and rules: the source shows what the code touches, not why.
- Authorization: middleware, guards and server-action checks are not modelled.
- Request and response shapes the source does not declare as models.
- Runtime behaviour: which branches run, feature flags, environment configuration.
