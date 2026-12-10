<!-- produced by repolens 0.3.0 caa2bc821d20 source 8cf541b77cd0 extras sqlglot,tree-sitter -->
# Feature group: tutor-stars

A feature group is a route area named by its first path segment, not a business feature. Rename it and write its purpose; the facts below are what the source shows.

> The analysis was incomplete, so this page may miss evidence. See index.md.

```mermaid
mindmap
  root(("tutor-stars"))
    m1["API"]
      m2["GET /api/v1/tutor-stars"]
      m3["POST /api/v1/tutor-stars"]
    m4["Code: router"]
      m5["app/api/v1/tutor-stars/route.ts"]
    m6["Code: service"]
      m7["lib/audit.ts"]
      m8["lib/gamification-settings.ts"]
      m9["lib/gamification-utils.ts"]
      m10["lib/rewards/load.ts"]
    m11["Code: model"]
      m12["prisma/migrations/20260412232000_baseline_existing_schema/migration.sql"]
      m13["prisma/migrations/20261201020000_centre_curriculum_timezone_decimal_amounts/migr"]
      m14["prisma/migrations/20261202090000_gamification_consolidate/migration.sql"]
      m15["prisma/migrations/20261202150000_rewards_mastery/migration.sql"]
      m16["prisma/migrations/20261202170000_rewards_keep_history/migration.sql"]
      m17["prisma/migrations/20261210100000_people_management/migration.sql"]
      m18["prisma/migrations/20261214090000_forgot_password/migration.sql"]
      m19["prisma/schema.prisma"]
    m20["Code: frontend"]
      m21["components/tutoring/GiveStar.tsx"]
    m22["Stores"]
      m23["TutorStar (PostgreSQL table)"]
      m24["User (PostgreSQL table)"]
      m25["XPTransaction (PostgreSQL table)"]
      m26["GamificationProfile (PostgreSQL table)"]
      m27["Center (PostgreSQL table)"]
      m28["AuditEvent (PostgreSQL table)"]
    m29["Gaps"]
      m30["API_HANDLER_WITHOUT_STATIC_CALLER app/api/v1/tutor-stars/route.ts"]
```

## Endpoints

| Method | Path | Handler | Callers | Stores | Resolution |
|---|---|---|---|---|---|
| GET | `/api/v1/tutor-stars` | app/api/v1/tutor-stars/route.ts:61 | none found | TutorStar, User | exact |
| POST | `/api/v1/tutor-stars` | app/api/v1/tutor-stars/route.ts:22 | components/tutoring/GiveStar.tsx:28 | AuditEvent, Center, GamificationProfile, TutorStar, User, XPTransaction | exact |

## Pages

None found.

## Files by layer

| File | Layer |
|---|---|
| app/api/v1/tutor-stars/route.ts | router |
| components/tutoring/GiveStar.tsx | frontend |
| lib/audit.ts | service |
| lib/gamification-settings.ts | service |
| lib/gamification-utils.ts | service |
| lib/rewards/load.ts | service |
| prisma/migrations/20260412232000_baseline_existing_schema/migration.sql | model |
| prisma/migrations/20261201020000_centre_curriculum_timezone_decimal_amounts/migration.sql | model |
| prisma/migrations/20261202090000_gamification_consolidate/migration.sql | model |
| prisma/migrations/20261202150000_rewards_mastery/migration.sql | model |
| prisma/migrations/20261202170000_rewards_keep_history/migration.sql | model |
| prisma/migrations/20261210100000_people_management/migration.sql | model |
| prisma/migrations/20261214090000_forgot_password/migration.sql | model |
| prisma/schema.prisma | model |

## Gaps

| Code | Severity | Evidence | Message |
|---|---|---|---|
| API_HANDLER_WITHOUT_STATIC_CALLER | info | app/api/v1/tutor-stars/route.ts | No static frontend caller was found for GET /api/v1/tutor-stars. |

## Debugging plan

These are static trace candidates. Repository Lens adds no logger, span, dependency or build hook to the application.

Start with `repolens analyze --query tutor-stars`. If you add runtime telemetry, carry one trace or request id across the client, handler and store boundaries; record route templates, status, duration and error class, and exclude bodies, authorization headers, cookies and secrets.

| Request | Direction | Static chain | First check | Resolution |
|---|---|---|---|---|
| `GET /api/v1/tutor-stars` | feature endpoint | no static caller found → GET /api/v1/tutor-stars → app/api/v1/tutor-stars/route.ts:61 → TutorStar → User | the client and handler locations, then each store boundary | exact |
| `POST /api/v1/tutor-stars` | feature endpoint | components/tutoring/GiveStar.tsx:28 → POST /api/v1/tutor-stars → app/api/v1/tutor-stars/route.ts:22 → AuditEvent → Center → GamificationProfile → TutorStar → User → XPTransaction | the client and handler locations, then each store boundary | exact |

## Not known from the source

- Business purpose and rules: the source shows what the code touches, not why.
- Authorization: middleware, guards and server-action checks are not modelled.
- Request and response shapes the source does not declare as models.
- Runtime behaviour: which branches run, feature flags, environment configuration.
