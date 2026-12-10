<!-- produced by repolens 0.3.0 caa2bc821d20 source 8cf541b77cd0 extras sqlglot,tree-sitter -->
# Feature group: forgot-password

A feature group is a route area named by its first path segment, not a business feature. Rename it and write its purpose; the facts below are what the source shows.

> The analysis was incomplete, so this page may miss evidence. See index.md.

```mermaid
mindmap
  root(("forgot-password"))
    m1["Pages"]
      m2["/forgot-password"]
    m3["Code: frontend"]
      m4["app/forgot-password/page.tsx"]
```

## Endpoints

None found.

## Pages

| Route | File |
|---|---|
| `/forgot-password` | app/forgot-password/page.tsx |

## Files by layer

| File | Layer |
|---|---|
| app/forgot-password/page.tsx | frontend |

## Calls to other groups

- `POST /api/auth/forgot-password`

## Gaps

No diagnostics in this group's files or endpoints.

## Debugging plan

These are static trace candidates. Repository Lens adds no logger, span, dependency or build hook to the application.

Start with `repolens analyze --query forgot-password`. If you add runtime telemetry, carry one trace or request id across the client, handler and store boundaries; record route templates, status, duration and error class, and exclude bodies, authorization headers, cookies and secrets.

| Request | Direction | Static chain | First check | Resolution |
|---|---|---|---|---|
| `POST /api/auth/forgot-password` | outbound request | no static caller found → POST /api/auth/forgot-password → app/api/auth/forgot-password/route.ts:11 → AuditEvent → Invitation → PasswordResetRequest → User | the client and handler locations, then each store boundary | exact |

## Not known from the source

- Business purpose and rules: the source shows what the code touches, not why.
- Authorization: middleware, guards and server-action checks are not modelled.
- Request and response shapes the source does not declare as models.
- Runtime behaviour: which branches run, feature flags, environment configuration.
