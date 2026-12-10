<!-- produced by repolens 0.3.0 caa2bc821d20 source 8cf541b77cd0 extras sqlglot,tree-sitter -->
# Feature group: auth

A feature group is a route area named by its first path segment, not a business feature. Rename it and write its purpose; the facts below are what the source shows.

> The analysis was incomplete, so this page may miss evidence. See index.md.

```mermaid
mindmap
  root(("auth"))
    m1["API"]
      m2["POST /api/auth/forgot-password"]
      m3["POST /api/auth/#123;nextauth#125;"]
      m4["GET /api/auth/#123;nextauth#125;"]
    m5["Code: router"]
      m6["app/api/auth/#91;...nextauth#93;/route.ts"]
      m7["app/api/auth/forgot-password/route.ts"]
    m8["Code: service"]
      m9["lib/audit.ts"]
      m10["lib/password-reset.ts"]
    m11["Code: model"]
      m12["prisma/migrations/20260412232000_baseline_existing_schema/migration.sql"]
      m13["prisma/migrations/20261210100000_people_management/migration.sql"]
      m14["prisma/migrations/20261211100000_invitations/migration.sql"]
      m15["prisma/migrations/20261214090000_forgot_password/migration.sql"]
      m16["prisma/schema.prisma"]
    m17["Code: frontend"]
      m18["app/forgot-password/ForgotForm.tsx"]
      m19["lib/video-service.ts"]
    m20["Stores"]
      m21["AuditEvent (PostgreSQL table)"]
      m22["Invitation (PostgreSQL table)"]
      m23["PasswordResetRequest (PostgreSQL table)"]
      m24["User (PostgreSQL table)"]
    m25["Gaps"]
      m26["DYNAMIC_HTTP_REQUEST lib/video-service.ts:333"]
```

## Endpoints

| Method | Path | Handler | Callers | Stores | Resolution |
|---|---|---|---|---|---|
| POST | `/api/auth/forgot-password` | app/api/auth/forgot-password/route.ts:11 | app/forgot-password/ForgotForm.tsx:20 | AuditEvent, Invitation, PasswordResetRequest, User | exact |
| POST | `/api/auth/{nextauth}` | app/api/auth/[...nextauth]/route.ts:None | lib/video-service.ts:139, lib/video-service.ts:229, lib/video-service.ts:258, lib/video-service.ts:285 |  | exact |
| GET | `/api/auth/{nextauth}` | app/api/auth/[...nextauth]/route.ts:None | lib/video-service.ts:164, lib/video-service.ts:309 |  | exact |

## Pages

None found.

## Files by layer

| File | Layer |
|---|---|
| app/api/auth/[...nextauth]/route.ts | router |
| app/api/auth/forgot-password/route.ts | router |
| app/forgot-password/ForgotForm.tsx | frontend |
| lib/audit.ts | service |
| lib/password-reset.ts | service |
| lib/video-service.ts | frontend |
| prisma/migrations/20260412232000_baseline_existing_schema/migration.sql | model |
| prisma/migrations/20261210100000_people_management/migration.sql | model |
| prisma/migrations/20261211100000_invitations/migration.sql | model |
| prisma/migrations/20261214090000_forgot_password/migration.sql | model |
| prisma/schema.prisma | model |

## Gaps

| Code | Severity | Evidence | Message |
|---|---|---|---|
| DYNAMIC_HTTP_REQUEST | info | lib/video-service.ts:333 | GET /recordings could be served by 18 handlers, more than max_ambiguous_targets (12); the URL is too open to link. |

## Debugging plan

These are static trace candidates. Repository Lens adds no logger, span, dependency or build hook to the application.

Start with `repolens analyze --query auth`. If you add runtime telemetry, carry one trace or request id across the client, handler and store boundaries; record route templates, status, duration and error class, and exclude bodies, authorization headers, cookies and secrets.

| Request | Direction | Static chain | First check | Resolution |
|---|---|---|---|---|
| `POST /api/auth/forgot-password` | feature endpoint | app/forgot-password/ForgotForm.tsx:20 → POST /api/auth/forgot-password → app/api/auth/forgot-password/route.ts:11 → AuditEvent → Invitation → PasswordResetRequest → User | the client and handler locations, then each store boundary | exact |
| `POST /api/auth/{nextauth}` | feature endpoint | lib/video-service.ts:139 → lib/video-service.ts:229 → lib/video-service.ts:258 → lib/video-service.ts:285 → POST /api/auth/{nextauth} → app/api/auth/[...nextauth]/route.ts:None | the client and handler locations, then each store boundary | exact |
| `GET /api/auth/{nextauth}` | feature endpoint | lib/video-service.ts:164 → lib/video-service.ts:309 → GET /api/auth/{nextauth} → app/api/auth/[...nextauth]/route.ts:None | the client and handler locations, then each store boundary | exact |

## Not known from the source

- Business purpose and rules: the source shows what the code touches, not why.
- Authorization: middleware, guards and server-action checks are not modelled.
- Request and response shapes the source does not declare as models.
- Runtime behaviour: which branches run, feature flags, environment configuration.
