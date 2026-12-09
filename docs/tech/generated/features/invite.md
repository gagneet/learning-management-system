<!-- produced by repolens 0.3.0 caa2bc821d20 source 8cf541b77cd0 extras sqlglot,tree-sitter -->
# Feature group: invite

A feature group is a route area named by its first path segment, not a business feature. Rename it and write its purpose; the facts below are what the source shows.

> The analysis was incomplete, so this page may miss evidence. See index.md.

```mermaid
mindmap
  root(("invite"))
    m1["Pages"]
      m2["/invite/#123;token#125;"]
    m3["Code: model"]
      m4["prisma/migrations/20261211100000_invitations/migration.sql"]
      m5["prisma/schema.prisma"]
    m6["Code: frontend"]
      m7["app/invite/#91;token#93;/page.tsx"]
    m8["Stores"]
      m9["Invitation (PostgreSQL table)"]
```

## Endpoints

None found.

## Pages

| Route | File |
|---|---|
| `/invite/{token}` | app/invite/[token]/page.tsx |

## Files by layer

| File | Layer |
|---|---|
| app/invite/[token]/page.tsx | frontend |
| prisma/migrations/20261211100000_invitations/migration.sql | model |
| prisma/schema.prisma | model |

## Calls to other groups

- `POST /api/invitations/accept`

## Gaps

No diagnostics in this group's files or endpoints.

## Debugging plan

These are static trace candidates. Repository Lens adds no logger, span, dependency or build hook to the application.

Start with `repolens analyze --query invite`. If you add runtime telemetry, carry one trace or request id across the client, handler and store boundaries; record route templates, status, duration and error class, and exclude bodies, authorization headers, cookies and secrets.

| Request | Direction | Static chain | First check | Resolution |
|---|---|---|---|---|
| `POST /api/invitations/accept` | outbound request | no static caller found → POST /api/invitations/accept → app/api/invitations/accept/route.ts:18 → AuditEvent → Invitation → User | the client and handler locations, then each store boundary | exact |

## Not known from the source

- Business purpose and rules: the source shows what the code touches, not why.
- Authorization: middleware, guards and server-action checks are not modelled.
- Request and response shapes the source does not declare as models.
- Runtime behaviour: which branches run, feature flags, environment configuration.
