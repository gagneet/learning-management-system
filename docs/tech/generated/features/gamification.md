<!-- produced by repolens 0.3.0 caa2bc821d20 source 8cf541b77cd0 extras sqlglot,tree-sitter -->
# Feature group: gamification

A feature group is a route area named by its first path segment, not a business feature. Rename it and write its purpose; the facts below are what the source shows.

> The analysis was incomplete, so this page may miss evidence. See index.md.

```mermaid
mindmap
  root(("gamification"))
    m1["API"]
      m2["POST /api/gamification/award-badge"]
      m3["GET /api/gamification/#123;userId#125;"]
      m4["POST /api/gamification/award-xp"]
    m5["Code: router"]
      m6["app/api/gamification/#91;userId#93;/route.ts"]
      m7["app/api/gamification/award-badge/route.ts"]
      m8["app/api/gamification/award-xp/route.ts"]
    m9["Code: service"]
      m10["lib/audit.ts"]
      m11["lib/gamification-utils.ts"]
    m12["Code: model"]
      m13["prisma/migrations/20260412232000_baseline_existing_schema/migration.sql"]
      m14["prisma/schema.prisma"]
    m15["Stores"]
      m16["AuditEvent (PostgreSQL table)"]
      m17["User (PostgreSQL table)"]
      m18["GamificationProfile (PostgreSQL table)"]
      m19["Badge (PostgreSQL table)"]
      m20["XPTransaction (PostgreSQL table)"]
    m21["Gaps"]
      m22["API_HANDLER_WITHOUT_STATIC_CALLER app/api/gamification/#91;userId#93;/route.ts"]
      m23["API_HANDLER_WITHOUT_STATIC_CALLER app/api/gamification/award-badge/route.ts"]
      m24["API_HANDLER_WITHOUT_STATIC_CALLER app/api/gamification/award-xp/route.ts"]
```

## Endpoints

| Method | Path | Handler | Callers | Stores | Resolution |
|---|---|---|---|---|---|
| POST | `/api/gamification/award-badge` | app/api/gamification/award-badge/route.ts:8 | none found | AuditEvent, Badge, GamificationProfile, User | exact |
| GET | `/api/gamification/{userId}` | app/api/gamification/[userId]/route.ts:6 | none found | GamificationProfile, User | exact |
| POST | `/api/gamification/award-xp` | app/api/gamification/award-xp/route.ts:12 | none found | AuditEvent, GamificationProfile, User, XPTransaction | exact |

## Pages

None found.

## Files by layer

| File | Layer |
|---|---|
| app/api/gamification/[userId]/route.ts | router |
| app/api/gamification/award-badge/route.ts | router |
| app/api/gamification/award-xp/route.ts | router |
| lib/audit.ts | service |
| lib/gamification-utils.ts | service |
| prisma/migrations/20260412232000_baseline_existing_schema/migration.sql | model |
| prisma/schema.prisma | model |

## Gaps

| Code | Severity | Evidence | Message |
|---|---|---|---|
| API_HANDLER_WITHOUT_STATIC_CALLER | info | app/api/gamification/[userId]/route.ts | No static frontend caller was found for GET /api/gamification/{dynamic}. |
| API_HANDLER_WITHOUT_STATIC_CALLER | info | app/api/gamification/award-badge/route.ts | No static frontend caller was found for POST /api/gamification/award-badge. |
| API_HANDLER_WITHOUT_STATIC_CALLER | info | app/api/gamification/award-xp/route.ts | No static frontend caller was found for POST /api/gamification/award-xp. |

## Debugging plan

These are static trace candidates. Repository Lens adds no logger, span, dependency or build hook to the application.

Start with `repolens analyze --query gamification`. If you add runtime telemetry, carry one trace or request id across the client, handler and store boundaries; record route templates, status, duration and error class, and exclude bodies, authorization headers, cookies and secrets.

| Request | Direction | Static chain | First check | Resolution |
|---|---|---|---|---|
| `POST /api/gamification/award-badge` | feature endpoint | no static caller found → POST /api/gamification/award-badge → app/api/gamification/award-badge/route.ts:8 → AuditEvent → Badge → GamificationProfile → User | the client and handler locations, then each store boundary | exact |
| `GET /api/gamification/{userId}` | feature endpoint | no static caller found → GET /api/gamification/{userId} → app/api/gamification/[userId]/route.ts:6 → GamificationProfile → User | the client and handler locations, then each store boundary | exact |
| `POST /api/gamification/award-xp` | feature endpoint | no static caller found → POST /api/gamification/award-xp → app/api/gamification/award-xp/route.ts:12 → AuditEvent → GamificationProfile → User → XPTransaction | the client and handler locations, then each store boundary | exact |

## Not known from the source

- Business purpose and rules: the source shows what the code touches, not why.
- Authorization: middleware, guards and server-action checks are not modelled.
- Request and response shapes the source does not declare as models.
- Runtime behaviour: which branches run, feature flags, environment configuration.
