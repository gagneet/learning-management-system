<!-- produced by repolens 0.3.0 caa2bc821d20 source 8cf541b77cd0 extras sqlglot,tree-sitter -->
# Feature group: catchups

A feature group is a route area named by its first path segment, not a business feature. Rename it and write its purpose; the facts below are what the source shows.

> The analysis was incomplete, so this page may miss evidence. See index.md.

```mermaid
mindmap
  root(("catchups"))
    m1["API"]
      m2["PATCH /api/catchups/#123;id#125;"]
    m3["Code: router"]
      m4["app/api/catchups/#91;id#93;/route.ts"]
    m5["Code: service"]
      m6["lib/audit.ts"]
    m7["Code: model"]
      m8["prisma/migrations/20260412232000_baseline_existing_schema/migration.sql"]
      m9["prisma/schema.prisma"]
    m10["Code: frontend"]
      m11["app/dashboard/student/catchups/#91;id#93;/StudentCatchUpActions.tsx"]
      m12["components/catchups/CatchUpControls.tsx"]
    m13["Stores"]
      m14["AuditEvent (PostgreSQL table)"]
      m15["CatchUpPackage (PostgreSQL table)"]
```

## Endpoints

| Method | Path | Handler | Callers | Stores | Resolution |
|---|---|---|---|---|---|
| PATCH | `/api/catchups/{id}` | app/api/catchups/[id]/route.ts:17 | app/dashboard/student/catchups/[id]/StudentCatchUpActions.tsx:21, components/catchups/CatchUpControls.tsx:37 | AuditEvent, CatchUpPackage | exact |

## Pages

None found.

## Files by layer

| File | Layer |
|---|---|
| app/api/catchups/[id]/route.ts | router |
| app/dashboard/student/catchups/[id]/StudentCatchUpActions.tsx | frontend |
| components/catchups/CatchUpControls.tsx | frontend |
| lib/audit.ts | service |
| prisma/migrations/20260412232000_baseline_existing_schema/migration.sql | model |
| prisma/schema.prisma | model |

## Gaps

No diagnostics in this group's files or endpoints.

## Debugging plan

These are static trace candidates. Repository Lens adds no logger, span, dependency or build hook to the application.

Start with `repolens analyze --query catchups`. If you add runtime telemetry, carry one trace or request id across the client, handler and store boundaries; record route templates, status, duration and error class, and exclude bodies, authorization headers, cookies and secrets.

| Request | Direction | Static chain | First check | Resolution |
|---|---|---|---|---|
| `PATCH /api/catchups/{id}` | feature endpoint | app/dashboard/student/catchups/[id]/StudentCatchUpActions.tsx:21 → components/catchups/CatchUpControls.tsx:37 → PATCH /api/catchups/{id} → app/api/catchups/[id]/route.ts:17 → AuditEvent → CatchUpPackage | the client and handler locations, then each store boundary | exact |

## Not known from the source

- Business purpose and rules: the source shows what the code touches, not why.
- Authorization: middleware, guards and server-action checks are not modelled.
- Request and response shapes the source does not declare as models.
- Runtime behaviour: which branches run, feature flags, environment configuration.
