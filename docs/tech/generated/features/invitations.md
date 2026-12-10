<!-- produced by repolens 0.3.0 caa2bc821d20 source 8cf541b77cd0 extras sqlglot,tree-sitter -->
# Feature group: invitations

A feature group is a route area named by its first path segment, not a business feature. Rename it and write its purpose; the facts below are what the source shows.

> The analysis was incomplete, so this page may miss evidence. See index.md.

```mermaid
mindmap
  root(("invitations"))
    m1["API"]
      m2["POST /api/invitations/accept"]
    m3["Code: router"]
      m4["app/api/invitations/accept/route.ts"]
    m5["Code: service"]
      m6["lib/audit.ts"]
    m7["Code: model"]
      m8["prisma/migrations/20260412232000_baseline_existing_schema/migration.sql"]
      m9["prisma/migrations/20261210100000_people_management/migration.sql"]
      m10["prisma/migrations/20261211100000_invitations/migration.sql"]
      m11["prisma/migrations/20261214090000_forgot_password/migration.sql"]
      m12["prisma/schema.prisma"]
    m13["Code: frontend"]
      m14["app/invite/#91;token#93;/InviteForm.tsx"]
    m15["Stores"]
      m16["AuditEvent (PostgreSQL table)"]
      m17["Invitation (PostgreSQL table)"]
      m18["User (PostgreSQL table)"]
```

## Endpoints

| Method | Path | Handler | Callers | Stores | Resolution |
|---|---|---|---|---|---|
| POST | `/api/invitations/accept` | app/api/invitations/accept/route.ts:18 | app/invite/[token]/InviteForm.tsx:24 | AuditEvent, Invitation, User | exact |

## Pages

None found.

## Files by layer

| File | Layer |
|---|---|
| app/api/invitations/accept/route.ts | router |
| app/invite/[token]/InviteForm.tsx | frontend |
| lib/audit.ts | service |
| prisma/migrations/20260412232000_baseline_existing_schema/migration.sql | model |
| prisma/migrations/20261210100000_people_management/migration.sql | model |
| prisma/migrations/20261211100000_invitations/migration.sql | model |
| prisma/migrations/20261214090000_forgot_password/migration.sql | model |
| prisma/schema.prisma | model |

## Gaps

No diagnostics in this group's files or endpoints.

## Debugging plan

These are static trace candidates. Repository Lens adds no logger, span, dependency or build hook to the application.

Start with `repolens analyze --query invitations`. If you add runtime telemetry, carry one trace or request id across the client, handler and store boundaries; record route templates, status, duration and error class, and exclude bodies, authorization headers, cookies and secrets.

| Request | Direction | Static chain | First check | Resolution |
|---|---|---|---|---|
| `POST /api/invitations/accept` | feature endpoint | app/invite/[token]/InviteForm.tsx:24 → POST /api/invitations/accept → app/api/invitations/accept/route.ts:18 → AuditEvent → Invitation → User | the client and handler locations, then each store boundary | exact |

## Not known from the source

- Business purpose and rules: the source shows what the code touches, not why.
- Authorization: middleware, guards and server-action checks are not modelled.
- Request and response shapes the source does not declare as models.
- Runtime behaviour: which branches run, feature flags, environment configuration.
