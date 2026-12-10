<!-- produced by repolens 0.3.0 caa2bc821d20 source 8cf541b77cd0 extras sqlglot,tree-sitter -->
# Feature group: gamification

A feature group is a route area named by its first path segment, not a business feature. Rename it and write its purpose; the facts below are what the source shows.

> The analysis was incomplete, so this page may miss evidence. See index.md.

```mermaid
mindmap
  root(("gamification"))
    m1["API"]
      m2["POST /api/gamification/award-badge"]
      m3["POST /api/gamification/award-xp"]
    m4["Code: router"]
      m5["app/api/gamification/award-badge/route.ts"]
      m6["app/api/gamification/award-xp/route.ts"]
    m7["Code: service"]
      m8["lib/audit.ts"]
      m9["lib/gamification-settings.ts"]
      m10["lib/gamification-utils.ts"]
    m11["Code: model"]
      m12["prisma/migrations/20260412232000_baseline_existing_schema/migration.sql"]
      m13["prisma/migrations/20261201020000_centre_curriculum_timezone_decimal_amounts/migr"]
      m14["prisma/migrations/20261202090000_gamification_consolidate/migration.sql"]
      m15["prisma/migrations/20261210100000_people_management/migration.sql"]
      m16["prisma/migrations/20261214090000_forgot_password/migration.sql"]
      m17["prisma/schema.prisma"]
    m18["Stores"]
      m19["Center (PostgreSQL table)"]
      m20["AuditEvent (PostgreSQL table)"]
      m21["User (PostgreSQL table)"]
      m22["BadgeDefinition (PostgreSQL table)"]
      m23["BadgeAward (PostgreSQL table)"]
      m24["XPTransaction (PostgreSQL table)"]
      m25["GamificationProfile (PostgreSQL table)"]
    m26["Gaps"]
      m27["API_HANDLER_WITHOUT_STATIC_CALLER app/api/gamification/award-badge/route.ts"]
      m28["API_HANDLER_WITHOUT_STATIC_CALLER app/api/gamification/award-xp/route.ts"]
```

## Endpoints

| Method | Path | Handler | Callers | Stores | Resolution |
|---|---|---|---|---|---|
| POST | `/api/gamification/award-badge` | app/api/gamification/award-badge/route.ts:15 | none found | AuditEvent, BadgeAward, BadgeDefinition, Center, User | exact |
| POST | `/api/gamification/award-xp` | app/api/gamification/award-xp/route.ts:18 | none found | AuditEvent, Center, GamificationProfile, User, XPTransaction | exact |

## Pages

None found.

## Files by layer

| File | Layer |
|---|---|
| app/api/gamification/award-badge/route.ts | router |
| app/api/gamification/award-xp/route.ts | router |
| lib/audit.ts | service |
| lib/gamification-settings.ts | service |
| lib/gamification-utils.ts | service |
| prisma/migrations/20260412232000_baseline_existing_schema/migration.sql | model |
| prisma/migrations/20261201020000_centre_curriculum_timezone_decimal_amounts/migration.sql | model |
| prisma/migrations/20261202090000_gamification_consolidate/migration.sql | model |
| prisma/migrations/20261210100000_people_management/migration.sql | model |
| prisma/migrations/20261214090000_forgot_password/migration.sql | model |
| prisma/schema.prisma | model |

## Gaps

| Code | Severity | Evidence | Message |
|---|---|---|---|
| API_HANDLER_WITHOUT_STATIC_CALLER | info | app/api/gamification/award-badge/route.ts | No static frontend caller was found for POST /api/gamification/award-badge. |
| API_HANDLER_WITHOUT_STATIC_CALLER | info | app/api/gamification/award-xp/route.ts | No static frontend caller was found for POST /api/gamification/award-xp. |

## Debugging plan

These are static trace candidates. Repository Lens adds no logger, span, dependency or build hook to the application.

Start with `repolens analyze --query gamification`. If you add runtime telemetry, carry one trace or request id across the client, handler and store boundaries; record route templates, status, duration and error class, and exclude bodies, authorization headers, cookies and secrets.

| Request | Direction | Static chain | First check | Resolution |
|---|---|---|---|---|
| `POST /api/gamification/award-badge` | feature endpoint | no static caller found → POST /api/gamification/award-badge → app/api/gamification/award-badge/route.ts:15 → AuditEvent → BadgeAward → BadgeDefinition → Center → User | the client and handler locations, then each store boundary | exact |
| `POST /api/gamification/award-xp` | feature endpoint | no static caller found → POST /api/gamification/award-xp → app/api/gamification/award-xp/route.ts:18 → AuditEvent → Center → GamificationProfile → User → XPTransaction | the client and handler locations, then each store boundary | exact |

## Not known from the source

- Business purpose and rules: the source shows what the code touches, not why.
- Authorization: middleware, guards and server-action checks are not modelled.
- Request and response shapes the source does not declare as models.
- Runtime behaviour: which branches run, feature flags, environment configuration.
