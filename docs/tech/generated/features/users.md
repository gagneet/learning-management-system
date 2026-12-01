<!-- produced by repolens 0.3.0 caa2bc821d20 source 8cf541b77cd0 extras sqlglot,tree-sitter -->
# Feature group: users

A feature group is a route area named by its first path segment, not a business feature. Rename it and write its purpose; the facts below are what the source shows.

> The analysis was incomplete, so this page may miss evidence. See index.md.

```mermaid
mindmap
  root(("users"))
    m1["API"]
      m2["GET /api/users/me"]
      m3["PATCH /api/users/me"]
      m4["PATCH /api/users/theme"]
    m5["Code: router"]
      m6["app/api/users/me/route.ts"]
      m7["app/api/users/theme/route.ts"]
    m8["Code: model"]
      m9["prisma/migrations/20260412232000_baseline_existing_schema/migration.sql"]
      m10["prisma/schema.prisma"]
    m11["Code: frontend"]
      m12["contexts/ThemeContext.tsx"]
    m13["Stores"]
      m14["User (PostgreSQL table)"]
```

## Endpoints

| Method | Path | Handler | Callers | Stores | Resolution |
|---|---|---|---|---|---|
| GET | `/api/users/me` | app/api/users/me/route.ts:5 | app/dashboard/settings/page.tsx:26 | User | exact |
| PATCH | `/api/users/me` | app/api/users/me/route.ts:40 | app/dashboard/settings/page.tsx:52 | User | exact |
| PATCH | `/api/users/theme` | app/api/users/theme/route.ts:18 | contexts/ThemeContext.tsx:95 | User | exact |

## Pages

None found.

## Files by layer

| File | Layer |
|---|---|
| app/api/users/me/route.ts | router |
| app/api/users/theme/route.ts | router |
| contexts/ThemeContext.tsx | frontend |
| prisma/migrations/20260412232000_baseline_existing_schema/migration.sql | model |
| prisma/schema.prisma | model |

## Gaps

No diagnostics in this group's files or endpoints.

## Debugging plan

These are static trace candidates. Repository Lens adds no logger, span, dependency or build hook to the application.

Start with `repolens analyze --query users`. If you add runtime telemetry, carry one trace or request id across the client, handler and store boundaries; record route templates, status, duration and error class, and exclude bodies, authorization headers, cookies and secrets.

| Request | Direction | Static chain | First check | Resolution |
|---|---|---|---|---|
| `GET /api/users/me` | feature endpoint | app/dashboard/settings/page.tsx:26 → GET /api/users/me → app/api/users/me/route.ts:5 → User | the client and handler locations, then each store boundary | exact |
| `PATCH /api/users/me` | feature endpoint | app/dashboard/settings/page.tsx:52 → PATCH /api/users/me → app/api/users/me/route.ts:40 → User | the client and handler locations, then each store boundary | exact |
| `PATCH /api/users/theme` | feature endpoint | contexts/ThemeContext.tsx:95 → PATCH /api/users/theme → app/api/users/theme/route.ts:18 → User | the client and handler locations, then each store boundary | exact |

## Not known from the source

- Business purpose and rules: the source shows what the code touches, not why.
- Authorization: middleware, guards and server-action checks are not modelled.
- Request and response shapes the source does not declare as models.
- Runtime behaviour: which branches run, feature flags, environment configuration.
