<!-- produced by repolens 0.3.0 caa2bc821d20 source 8cf541b77cd0 extras sqlglot,tree-sitter -->
# Feature group: awards

A feature group is a route area named by its first path segment, not a business feature. Rename it and write its purpose; the facts below are what the source shows.

> The analysis was incomplete, so this page may miss evidence. See index.md.

```mermaid
mindmap
  root(("awards"))
    m1["API"]
      m2["GET /api/v1/awards"]
      m3["DELETE /api/v1/awards/#123;id#125;"]
      m4["POST /api/v1/awards"]
      m5["PATCH /api/v1/awards/#123;id#125;"]
      m6["POST /api/v1/awards/#123;id#125;/redeem"]
      m7["GET /api/v1/awards/#123;id#125;"]
    m8["Code: router"]
      m9["app/api/v1/awards/#91;id#93;/redeem/route.ts"]
      m10["app/api/v1/awards/#91;id#93;/route.ts"]
      m11["app/api/v1/awards/route.ts"]
    m12["Code: service"]
      m13["lib/audit.ts"]
      m14["lib/gamification-utils.ts"]
      m15["lib/notifications-db.ts"]
      m16["lib/request-cache.ts"]
    m17["Code: model"]
      m18["prisma/migrations/20260412232000_baseline_existing_schema/migration.sql"]
      m19["prisma/migrations/20261201020000_centre_curriculum_timezone_decimal_amounts/migr"]
      m20["prisma/migrations/20261202090000_gamification_consolidate/migration.sql"]
      m21["prisma/migrations/20261210100000_people_management/migration.sql"]
      m22["prisma/migrations/20261214090000_forgot_password/migration.sql"]
      m23["prisma/migrations/20261216090000_notification_settled_at/migration.sql"]
      m24["prisma/migrations/20261217090000_notification_user_created_index/migration.sql"]
      m25["prisma/schema.prisma"]
    m26["Code: frontend"]
      m27["components/student-awards/ChoosePrizeButton.tsx"]
    m28["Stores"]
      m29["Center (PostgreSQL table)"]
      m30["User (PostgreSQL table)"]
      m31["Award (PostgreSQL table)"]
      m32["GamificationProfile (PostgreSQL table)"]
      m33["AwardRedemption (PostgreSQL table)"]
      m34["AuditEvent (PostgreSQL table)"]
      m35["Notification (PostgreSQL table)"]
      m36["XPTransaction (PostgreSQL table)"]
    m37["Gaps"]
      m38["API_HANDLER_WITHOUT_STATIC_CALLER app/api/v1/awards/#91;id#93;/route.ts"]
      m39["API_HANDLER_WITHOUT_STATIC_CALLER app/api/v1/awards/#91;id#93;/route.ts"]
      m40["API_HANDLER_WITHOUT_STATIC_CALLER app/api/v1/awards/#91;id#93;/route.ts"]
      m41["API_HANDLER_WITHOUT_STATIC_CALLER app/api/v1/awards/route.ts"]
      m42["API_HANDLER_WITHOUT_STATIC_CALLER app/api/v1/awards/route.ts"]
```

## Endpoints

| Method | Path | Handler | Callers | Stores | Resolution |
|---|---|---|---|---|---|
| GET | `/api/v1/awards` | app/api/v1/awards/route.ts:21 | none found | Award, Center, GamificationProfile, User | exact |
| DELETE | `/api/v1/awards/{id}` | app/api/v1/awards/[id]/route.ts:73 | none found | AuditEvent, Award, AwardRedemption | exact |
| POST | `/api/v1/awards` | app/api/v1/awards/route.ts:131 | none found | AuditEvent, Award | exact |
| PATCH | `/api/v1/awards/{id}` | app/api/v1/awards/[id]/route.ts:49 | none found | AuditEvent, Award | exact |
| POST | `/api/v1/awards/{id}/redeem` | app/api/v1/awards/[id]/redeem/route.ts:20 | components/student-awards/ChoosePrizeButton.tsx:18 | AuditEvent, Award, AwardRedemption, Center, GamificationProfile, Notification, User, XPTransaction | exact |
| GET | `/api/v1/awards/{id}` | app/api/v1/awards/[id]/route.ts:23 | none found | Award, Center | exact |

## Pages

None found.

## Files by layer

| File | Layer |
|---|---|
| app/api/v1/awards/[id]/redeem/route.ts | router |
| app/api/v1/awards/[id]/route.ts | router |
| app/api/v1/awards/route.ts | router |
| components/student-awards/ChoosePrizeButton.tsx | frontend |
| lib/audit.ts | service |
| lib/gamification-utils.ts | service |
| lib/notifications-db.ts | service |
| lib/request-cache.ts | service |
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
| API_HANDLER_WITHOUT_STATIC_CALLER | info | app/api/v1/awards/[id]/route.ts | No static frontend caller was found for DELETE /api/v1/awards/{dynamic}. |
| API_HANDLER_WITHOUT_STATIC_CALLER | info | app/api/v1/awards/[id]/route.ts | No static frontend caller was found for GET /api/v1/awards/{dynamic}. |
| API_HANDLER_WITHOUT_STATIC_CALLER | info | app/api/v1/awards/[id]/route.ts | No static frontend caller was found for PATCH /api/v1/awards/{dynamic}. |
| API_HANDLER_WITHOUT_STATIC_CALLER | info | app/api/v1/awards/route.ts | No static frontend caller was found for GET /api/v1/awards. |
| API_HANDLER_WITHOUT_STATIC_CALLER | info | app/api/v1/awards/route.ts | No static frontend caller was found for POST /api/v1/awards. |

## Debugging plan

These are static trace candidates. Repository Lens adds no logger, span, dependency or build hook to the application.

Start with `repolens analyze --query awards`. If you add runtime telemetry, carry one trace or request id across the client, handler and store boundaries; record route templates, status, duration and error class, and exclude bodies, authorization headers, cookies and secrets.

| Request | Direction | Static chain | First check | Resolution |
|---|---|---|---|---|
| `GET /api/v1/awards` | feature endpoint | no static caller found → GET /api/v1/awards → app/api/v1/awards/route.ts:21 → Award → Center → GamificationProfile → User | the client and handler locations, then each store boundary | exact |
| `DELETE /api/v1/awards/{id}` | feature endpoint | no static caller found → DELETE /api/v1/awards/{id} → app/api/v1/awards/[id]/route.ts:73 → AuditEvent → Award → AwardRedemption | the client and handler locations, then each store boundary | exact |
| `POST /api/v1/awards` | feature endpoint | no static caller found → POST /api/v1/awards → app/api/v1/awards/route.ts:131 → AuditEvent → Award | the client and handler locations, then each store boundary | exact |
| `PATCH /api/v1/awards/{id}` | feature endpoint | no static caller found → PATCH /api/v1/awards/{id} → app/api/v1/awards/[id]/route.ts:49 → AuditEvent → Award | the client and handler locations, then each store boundary | exact |
| `POST /api/v1/awards/{id}/redeem` | feature endpoint | components/student-awards/ChoosePrizeButton.tsx:18 → POST /api/v1/awards/{id}/redeem → app/api/v1/awards/[id]/redeem/route.ts:20 → AuditEvent → Award → AwardRedemption → Center → GamificationProfile → Notification → User → XPTransaction | the client and handler locations, then each store boundary | exact |
| `GET /api/v1/awards/{id}` | feature endpoint | no static caller found → GET /api/v1/awards/{id} → app/api/v1/awards/[id]/route.ts:23 → Award → Center | the client and handler locations, then each store boundary | exact |

## Not known from the source

- Business purpose and rules: the source shows what the code touches, not why.
- Authorization: middleware, guards and server-action checks are not modelled.
- Request and response shapes the source does not declare as models.
- Runtime behaviour: which branches run, feature flags, environment configuration.
