<!-- produced by repolens 0.3.0 caa2bc821d20 source 8cf541b77cd0 extras sqlglot,tree-sitter -->
# Feature group: award-redemptions

A feature group is a route area named by its first path segment, not a business feature. Rename it and write its purpose; the facts below are what the source shows.

> The analysis was incomplete, so this page may miss evidence. See index.md.

```mermaid
mindmap
  root(("award-redemptions"))
    m1["API"]
      m2["PATCH /api/v1/award-redemptions/#123;id#125;"]
      m3["GET /api/v1/award-redemptions"]
      m4["GET /api/v1/award-redemptions/#123;id#125;"]
    m5["Code: router"]
      m6["app/api/v1/award-redemptions/#91;id#93;/route.ts"]
      m7["app/api/v1/award-redemptions/route.ts"]
    m8["Code: service"]
      m9["lib/audit.ts"]
      m10["lib/gamification-utils.ts"]
      m11["lib/notifications-db.ts"]
      m12["lib/request-cache.ts"]
      m13["lib/tutor-student-access.ts"]
    m14["Code: model"]
      m15["prisma/migrations/20260412232000_baseline_existing_schema/migration.sql"]
      m16["prisma/migrations/20261201020000_centre_curriculum_timezone_decimal_amounts/migr"]
      m17["prisma/migrations/20261202090000_gamification_consolidate/migration.sql"]
      m18["prisma/migrations/20261210100000_people_management/migration.sql"]
      m19["prisma/migrations/20261214090000_forgot_password/migration.sql"]
      m20["prisma/migrations/20261216090000_notification_settled_at/migration.sql"]
      m21["prisma/migrations/20261217090000_notification_user_created_index/migration.sql"]
      m22["prisma/schema.prisma"]
    m23["Code: frontend"]
      m24["components/rewards/RedemptionDecision.tsx"]
    m25["Stores"]
      m26["Center (PostgreSQL table)"]
      m27["XPTransaction (PostgreSQL table)"]
      m28["GamificationProfile (PostgreSQL table)"]
      m29["AwardRedemption (PostgreSQL table)"]
      m30["Award (PostgreSQL table)"]
      m31["AuditEvent (PostgreSQL table)"]
      m32["Notification (PostgreSQL table)"]
      m33["User (PostgreSQL table)"]
    m34["Gaps"]
      m35["API_HANDLER_WITHOUT_STATIC_CALLER app/api/v1/award-redemptions/#91;id#93;/route.ts"]
      m36["API_HANDLER_WITHOUT_STATIC_CALLER app/api/v1/award-redemptions/route.ts"]
```

## Endpoints

| Method | Path | Handler | Callers | Stores | Resolution |
|---|---|---|---|---|---|
| PATCH | `/api/v1/award-redemptions/{id}` | app/api/v1/award-redemptions/[id]/route.ts:55 | components/rewards/RedemptionDecision.tsx:31 | AuditEvent, Award, AwardRedemption, Center, GamificationProfile, Notification, XPTransaction | exact |
| GET | `/api/v1/award-redemptions` | app/api/v1/award-redemptions/route.ts:13 | none found | AwardRedemption, Center, User | exact |
| GET | `/api/v1/award-redemptions/{id}` | app/api/v1/award-redemptions/[id]/route.ts:26 | none found | AwardRedemption, Center | exact |

## Pages

None found.

## Files by layer

| File | Layer |
|---|---|
| app/api/v1/award-redemptions/[id]/route.ts | router |
| app/api/v1/award-redemptions/route.ts | router |
| components/rewards/RedemptionDecision.tsx | frontend |
| lib/audit.ts | service |
| lib/gamification-utils.ts | service |
| lib/notifications-db.ts | service |
| lib/request-cache.ts | service |
| lib/tutor-student-access.ts | service |
| prisma/migrations/20260412232000_baseline_existing_schema/migration.sql | model |
| prisma/migrations/20261201020000_centre_curriculum_timezone_decimal_amounts/migration.sql | model |
| prisma/migrations/20261202090000_gamification_consolidate/migration.sql | model |
| prisma/migrations/20261210100000_people_management/migration.sql | model |
| prisma/migrations/20261214090000_forgot_password/migration.sql | model |
| prisma/migrations/20261216090000_notification_settled_at/migration.sql | model |
| prisma/migrations/20261217090000_notification_user_created_index/migration.sql | model |
| prisma/schema.prisma | model |

## Gaps

| Code | Severity | Evidence | Message |
|---|---|---|---|
| API_HANDLER_WITHOUT_STATIC_CALLER | info | app/api/v1/award-redemptions/[id]/route.ts | No static frontend caller was found for GET /api/v1/award-redemptions/{dynamic}. |
| API_HANDLER_WITHOUT_STATIC_CALLER | info | app/api/v1/award-redemptions/route.ts | No static frontend caller was found for GET /api/v1/award-redemptions. |

## Debugging plan

These are static trace candidates. Repository Lens adds no logger, span, dependency or build hook to the application.

Start with `repolens analyze --query award-redemptions`. If you add runtime telemetry, carry one trace or request id across the client, handler and store boundaries; record route templates, status, duration and error class, and exclude bodies, authorization headers, cookies and secrets.

| Request | Direction | Static chain | First check | Resolution |
|---|---|---|---|---|
| `PATCH /api/v1/award-redemptions/{id}` | feature endpoint | components/rewards/RedemptionDecision.tsx:31 → PATCH /api/v1/award-redemptions/{id} → app/api/v1/award-redemptions/[id]/route.ts:55 → AuditEvent → Award → AwardRedemption → Center → GamificationProfile → Notification → XPTransaction | the client and handler locations, then each store boundary | exact |
| `GET /api/v1/award-redemptions` | feature endpoint | no static caller found → GET /api/v1/award-redemptions → app/api/v1/award-redemptions/route.ts:13 → AwardRedemption → Center → User | the client and handler locations, then each store boundary | exact |
| `GET /api/v1/award-redemptions/{id}` | feature endpoint | no static caller found → GET /api/v1/award-redemptions/{id} → app/api/v1/award-redemptions/[id]/route.ts:26 → AwardRedemption → Center | the client and handler locations, then each store boundary | exact |

## Not known from the source

- Business purpose and rules: the source shows what the code touches, not why.
- Authorization: middleware, guards and server-action checks are not modelled.
- Request and response shapes the source does not declare as models.
- Runtime behaviour: which branches run, feature flags, environment configuration.
