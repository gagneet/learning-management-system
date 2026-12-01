<!-- produced by repolens 0.3.0 caa2bc821d20 source 8cf541b77cd0 extras sqlglot,tree-sitter -->
# Feature group: catchups

A feature group is a route area named by its first path segment, not a business feature. Rename it and write its purpose; the facts below are what the source shows.

> The analysis was incomplete, so this page may miss evidence. See index.md.

```mermaid
mindmap
  root(("catchups"))
    m1["API"]
      m2["GET /api/catchups"]
      m3["PATCH /api/catchups/#123;id#125;"]
    m4["Code: router"]
      m5["app/api/catchups/#91;id#93;/route.ts"]
      m6["app/api/catchups/route.ts"]
    m7["Code: service"]
      m8["lib/audit.ts"]
    m9["Code: model"]
      m10["prisma/migrations/20260412232000_baseline_existing_schema/migration.sql"]
      m11["prisma/schema.prisma"]
    m12["Code: frontend"]
      m13["components/catchups/CatchUpControls.tsx"]
    m14["Stores"]
      m15["CatchUpPackage (PostgreSQL table)"]
      m16["AuditEvent (PostgreSQL table)"]
    m17["Gaps"]
      m18["API_HANDLER_WITHOUT_STATIC_CALLER app/api/catchups/route.ts"]
```

## Endpoints

| Method | Path | Handler | Callers | Stores | Resolution |
|---|---|---|---|---|---|
| GET | `/api/catchups` | app/api/catchups/route.ts:22 | none found | CatchUpPackage | exact |
| PATCH | `/api/catchups/{id}` | app/api/catchups/[id]/route.ts:16 | components/catchups/CatchUpControls.tsx:37 | AuditEvent, CatchUpPackage | exact |

## Pages

None found.

## Files by layer

| File | Layer |
|---|---|
| app/api/catchups/[id]/route.ts | router |
| app/api/catchups/route.ts | router |
| components/catchups/CatchUpControls.tsx | frontend |
| lib/audit.ts | service |
| prisma/migrations/20260412232000_baseline_existing_schema/migration.sql | model |
| prisma/schema.prisma | model |

## Gaps

| Code | Severity | Evidence | Message |
|---|---|---|---|
| API_HANDLER_WITHOUT_STATIC_CALLER | info | app/api/catchups/route.ts | No static frontend caller was found for GET /api/catchups. |

## Debugging plan

These are static trace candidates. Repository Lens adds no logger, span, dependency or build hook to the application.

Start with `repolens analyze --query catchups`. If you add runtime telemetry, carry one trace or request id across the client, handler and store boundaries; record route templates, status, duration and error class, and exclude bodies, authorization headers, cookies and secrets.

| Request | Direction | Static chain | First check | Resolution |
|---|---|---|---|---|
| `GET /api/catchups` | feature endpoint | no static caller found → GET /api/catchups → app/api/catchups/route.ts:22 → CatchUpPackage | the client and handler locations, then each store boundary | exact |
| `PATCH /api/catchups/{id}` | feature endpoint | components/catchups/CatchUpControls.tsx:37 → PATCH /api/catchups/{id} → app/api/catchups/[id]/route.ts:16 → AuditEvent → CatchUpPackage | the client and handler locations, then each store boundary | exact |

## Not known from the source

- Business purpose and rules: the source shows what the code touches, not why.
- Authorization: middleware, guards and server-action checks are not modelled.
- Request and response shapes the source does not declare as models.
- Runtime behaviour: which branches run, feature flags, environment configuration.
