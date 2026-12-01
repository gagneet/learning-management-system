<!-- produced by repolens 0.3.0 caa2bc821d20 source 8cf541b77cd0 extras sqlglot,tree-sitter -->
# Feature group: financial

A feature group is a route area named by its first path segment, not a business feature. Rename it and write its purpose; the facts below are what the source shows.

> The analysis was incomplete, so this page may miss evidence. See index.md.

```mermaid
mindmap
  root(("financial"))
    m1["API"]
      m2["GET /api/financial/transactions"]
      m3["POST /api/financial/transactions"]
      m4["GET /api/financial/reports"]
    m5["Code: router"]
      m6["app/api/financial/reports/route.ts"]
      m7["app/api/financial/transactions/route.ts"]
    m8["Code: service"]
      m9["lib/audit.ts"]
    m10["Code: model"]
      m11["prisma/migrations/20260412232000_baseline_existing_schema/migration.sql"]
      m12["prisma/migrations/20261201020000_centre_curriculum_timezone_decimal_amounts/migr"]
      m13["prisma/schema.prisma"]
    m14["Stores"]
      m15["User (PostgreSQL table)"]
      m16["FinancialTransaction (PostgreSQL table)"]
      m17["AuditEvent (PostgreSQL table)"]
    m18["Gaps"]
      m19["API_HANDLER_WITHOUT_STATIC_CALLER app/api/financial/reports/route.ts"]
      m20["API_HANDLER_WITHOUT_STATIC_CALLER app/api/financial/transactions/route.ts"]
      m21["API_HANDLER_WITHOUT_STATIC_CALLER app/api/financial/transactions/route.ts"]
```

## Endpoints

| Method | Path | Handler | Callers | Stores | Resolution |
|---|---|---|---|---|---|
| GET | `/api/financial/transactions` | app/api/financial/transactions/route.ts:12 | none found | FinancialTransaction, User | exact |
| POST | `/api/financial/transactions` | app/api/financial/transactions/route.ts:131 | none found | AuditEvent, FinancialTransaction, User | exact |
| GET | `/api/financial/reports` | app/api/financial/reports/route.ts:9 | none found | FinancialTransaction | exact |

## Pages

None found.

## Files by layer

| File | Layer |
|---|---|
| app/api/financial/reports/route.ts | router |
| app/api/financial/transactions/route.ts | router |
| lib/audit.ts | service |
| prisma/migrations/20260412232000_baseline_existing_schema/migration.sql | model |
| prisma/migrations/20261201020000_centre_curriculum_timezone_decimal_amounts/migration.sql | model |
| prisma/schema.prisma | model |

## Gaps

| Code | Severity | Evidence | Message |
|---|---|---|---|
| API_HANDLER_WITHOUT_STATIC_CALLER | info | app/api/financial/reports/route.ts | No static frontend caller was found for GET /api/financial/reports. |
| API_HANDLER_WITHOUT_STATIC_CALLER | info | app/api/financial/transactions/route.ts | No static frontend caller was found for GET /api/financial/transactions. |
| API_HANDLER_WITHOUT_STATIC_CALLER | info | app/api/financial/transactions/route.ts | No static frontend caller was found for POST /api/financial/transactions. |

## Debugging plan

These are static trace candidates. Repository Lens adds no logger, span, dependency or build hook to the application.

Start with `repolens analyze --query financial`. If you add runtime telemetry, carry one trace or request id across the client, handler and store boundaries; record route templates, status, duration and error class, and exclude bodies, authorization headers, cookies and secrets.

| Request | Direction | Static chain | First check | Resolution |
|---|---|---|---|---|
| `GET /api/financial/transactions` | feature endpoint | no static caller found → GET /api/financial/transactions → app/api/financial/transactions/route.ts:12 → FinancialTransaction → User | the client and handler locations, then each store boundary | exact |
| `POST /api/financial/transactions` | feature endpoint | no static caller found → POST /api/financial/transactions → app/api/financial/transactions/route.ts:131 → AuditEvent → FinancialTransaction → User | the client and handler locations, then each store boundary | exact |
| `GET /api/financial/reports` | feature endpoint | no static caller found → GET /api/financial/reports → app/api/financial/reports/route.ts:9 → FinancialTransaction | the client and handler locations, then each store boundary | exact |

## Not known from the source

- Business purpose and rules: the source shows what the code touches, not why.
- Authorization: middleware, guards and server-action checks are not modelled.
- Request and response shapes the source does not declare as models.
- Runtime behaviour: which branches run, feature flags, environment configuration.
