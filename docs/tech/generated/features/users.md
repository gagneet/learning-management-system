<!-- produced by repolens 0.3.0 caa2bc821d20 source 8cf541b77cd0 extras sqlglot,tree-sitter -->
# Feature group: users

A feature group is a route area named by its first path segment, not a business feature. Rename it and write its purpose; the facts below are what the source shows.

> The analysis was incomplete, so this page may miss evidence. See index.md.

```mermaid
mindmap
  root(("users"))
    m1["API"]
      m2["GET /api/users/me"]
      m3["GET /api/users"]
      m4["PATCH /api/users/me"]
      m5["POST /api/users"]
      m6["PATCH /api/users/theme"]
    m7["Code: router"]
      m8["app/api/users/me/route.ts"]
      m9["app/api/users/route.ts"]
      m10["app/api/users/theme/route.ts"]
    m11["Code: service"]
      m12["lib/audit.ts"]
    m13["Code: model"]
      m14["prisma/migrations/20260412232000_baseline_existing_schema/migration.sql"]
      m15["prisma/migrations/20261201020000_centre_curriculum_timezone_decimal_amounts/migr"]
      m16["prisma/schema.prisma"]
    m17["Code: frontend"]
      m18["contexts/ThemeContext.tsx"]
    m19["Stores"]
      m20["User (PostgreSQL table)"]
      m21["Center (PostgreSQL table)"]
      m22["AuditEvent (PostgreSQL table)"]
    m23["Gaps"]
      m24["API_HANDLER_WITHOUT_STATIC_CALLER app/api/users/route.ts"]
      m25["API_HANDLER_WITHOUT_STATIC_CALLER app/api/users/route.ts"]
```

## Endpoints

| Method | Path | Handler | Callers | Stores | Resolution |
|---|---|---|---|---|---|
| GET | `/api/users/me` | app/api/users/me/route.ts:5 | app/dashboard/settings/page.tsx:26 | User | exact |
| GET | `/api/users` | app/api/users/route.ts:10 | none found | User | exact |
| PATCH | `/api/users/me` | app/api/users/me/route.ts:40 | app/dashboard/settings/page.tsx:52 | User | exact |
| POST | `/api/users` | app/api/users/route.ts:74 | none found | AuditEvent, Center, User | exact |
| PATCH | `/api/users/theme` | app/api/users/theme/route.ts:18 | contexts/ThemeContext.tsx:95 | User | exact |

## Pages

None found.

## Files by layer

| File | Layer |
|---|---|
| app/api/users/me/route.ts | router |
| app/api/users/route.ts | router |
| app/api/users/theme/route.ts | router |
| contexts/ThemeContext.tsx | frontend |
| lib/audit.ts | service |
| prisma/migrations/20260412232000_baseline_existing_schema/migration.sql | model |
| prisma/migrations/20261201020000_centre_curriculum_timezone_decimal_amounts/migration.sql | model |
| prisma/schema.prisma | model |

## Gaps

| Code | Severity | Evidence | Message |
|---|---|---|---|
| API_HANDLER_WITHOUT_STATIC_CALLER | info | app/api/users/route.ts | No static frontend caller was found for GET /api/users. |
| API_HANDLER_WITHOUT_STATIC_CALLER | info | app/api/users/route.ts | No static frontend caller was found for POST /api/users. |

## Debugging plan

These are static trace candidates. Repository Lens adds no logger, span, dependency or build hook to the application.

Start with `repolens analyze --query users`. If you add runtime telemetry, carry one trace or request id across the client, handler and store boundaries; record route templates, status, duration and error class, and exclude bodies, authorization headers, cookies and secrets.

| Request | Direction | Static chain | First check | Resolution |
|---|---|---|---|---|
| `GET /api/users/me` | feature endpoint | app/dashboard/settings/page.tsx:26 → GET /api/users/me → app/api/users/me/route.ts:5 → User | the client and handler locations, then each store boundary | exact |
| `GET /api/users` | feature endpoint | no static caller found → GET /api/users → app/api/users/route.ts:10 → User | the client and handler locations, then each store boundary | exact |
| `PATCH /api/users/me` | feature endpoint | app/dashboard/settings/page.tsx:52 → PATCH /api/users/me → app/api/users/me/route.ts:40 → User | the client and handler locations, then each store boundary | exact |
| `POST /api/users` | feature endpoint | no static caller found → POST /api/users → app/api/users/route.ts:74 → AuditEvent → Center → User | the client and handler locations, then each store boundary | exact |
| `PATCH /api/users/theme` | feature endpoint | contexts/ThemeContext.tsx:95 → PATCH /api/users/theme → app/api/users/theme/route.ts:18 → User | the client and handler locations, then each store boundary | exact |

## Not known from the source

- Business purpose and rules: the source shows what the code touches, not why.
- Authorization: middleware, guards and server-action checks are not modelled.
- Request and response shapes the source does not declare as models.
- Runtime behaviour: which branches run, feature flags, environment configuration.
