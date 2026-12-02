<!-- produced by repolens 0.3.0 caa2bc821d20 source 8cf541b77cd0 extras sqlglot,tree-sitter -->
# Feature group: consents

A feature group is a route area named by its first path segment, not a business feature. Rename it and write its purpose; the facts below are what the source shows.

> The analysis was incomplete, so this page may miss evidence. See index.md.

```mermaid
mindmap
  root(("consents"))
    m1["API"]
      m2["GET /api/v1/consents"]
      m3["POST /api/v1/consents"]
    m4["Code: router"]
      m5["app/api/v1/consents/route.ts"]
    m6["Code: service"]
      m7["lib/audit.ts"]
    m8["Code: model"]
      m9["prisma/migrations/20260412232000_baseline_existing_schema/migration.sql"]
      m10["prisma/migrations/20261201120000_guardian_consent/migration.sql"]
      m11["prisma/schema.prisma"]
    m12["Code: frontend"]
      m13["components/tutoring/ConsentSettings.tsx"]
    m14["Stores"]
      m15["User (PostgreSQL table)"]
      m16["GuardianConsent (PostgreSQL table)"]
      m17["AuditEvent (PostgreSQL table)"]
    m18["Gaps"]
      m19["API_HANDLER_WITHOUT_STATIC_CALLER app/api/v1/consents/route.ts"]
```

## Endpoints

| Method | Path | Handler | Callers | Stores | Resolution |
|---|---|---|---|---|---|
| GET | `/api/v1/consents` | app/api/v1/consents/route.ts:19 | none found | GuardianConsent, User | exact |
| POST | `/api/v1/consents` | app/api/v1/consents/route.ts:37 | components/tutoring/ConsentSettings.tsx:49 | AuditEvent, GuardianConsent, User | exact |

## Pages

None found.

## Files by layer

| File | Layer |
|---|---|
| app/api/v1/consents/route.ts | router |
| components/tutoring/ConsentSettings.tsx | frontend |
| lib/audit.ts | service |
| prisma/migrations/20260412232000_baseline_existing_schema/migration.sql | model |
| prisma/migrations/20261201120000_guardian_consent/migration.sql | model |
| prisma/schema.prisma | model |

## Gaps

| Code | Severity | Evidence | Message |
|---|---|---|---|
| API_HANDLER_WITHOUT_STATIC_CALLER | info | app/api/v1/consents/route.ts | No static frontend caller was found for GET /api/v1/consents. |

## Debugging plan

These are static trace candidates. Repository Lens adds no logger, span, dependency or build hook to the application.

Start with `repolens analyze --query consents`. If you add runtime telemetry, carry one trace or request id across the client, handler and store boundaries; record route templates, status, duration and error class, and exclude bodies, authorization headers, cookies and secrets.

| Request | Direction | Static chain | First check | Resolution |
|---|---|---|---|---|
| `GET /api/v1/consents` | feature endpoint | no static caller found → GET /api/v1/consents → app/api/v1/consents/route.ts:19 → GuardianConsent → User | the client and handler locations, then each store boundary | exact |
| `POST /api/v1/consents` | feature endpoint | components/tutoring/ConsentSettings.tsx:49 → POST /api/v1/consents → app/api/v1/consents/route.ts:37 → AuditEvent → GuardianConsent → User | the client and handler locations, then each store boundary | exact |

## Not known from the source

- Business purpose and rules: the source shows what the code touches, not why.
- Authorization: middleware, guards and server-action checks are not modelled.
- Request and response shapes the source does not declare as models.
- Runtime behaviour: which branches run, feature flags, environment configuration.
