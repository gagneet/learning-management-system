<!-- produced by repolens 0.3.0 caa2bc821d20 source 8cf541b77cd0 extras sqlglot,tree-sitter -->
# Feature group: group-goals

A feature group is a route area named by its first path segment, not a business feature. Rename it and write its purpose; the facts below are what the source shows.

> The analysis was incomplete, so this page may miss evidence. See index.md.

```mermaid
mindmap
  root(("group-goals"))
    m1["API"]
      m2["POST /api/v1/group-goals"]
    m3["Code: router"]
      m4["app/api/v1/group-goals/route.ts"]
    m5["Code: service"]
      m6["lib/audit.ts"]
      m7["lib/notifications-db.ts"]
      m8["lib/request-cache.ts"]
    m9["Code: model"]
      m10["prisma/migrations/20260412232000_baseline_existing_schema/migration.sql"]
      m11["prisma/migrations/20261201020000_centre_curriculum_timezone_decimal_amounts/migr"]
      m12["prisma/migrations/20261201030000_tutoring_group_size/migration.sql"]
      m13["prisma/migrations/20261202150000_rewards_mastery/migration.sql"]
      m14["prisma/migrations/20261202170000_rewards_keep_history/migration.sql"]
      m15["prisma/migrations/20261210100000_people_management/migration.sql"]
      m16["prisma/migrations/20261214090000_forgot_password/migration.sql"]
      m17["prisma/migrations/20261216090000_notification_settled_at/migration.sql"]
      m18["prisma/migrations/20261217090000_notification_user_created_index/migration.sql"]
      m19["prisma/schema.prisma"]
    m20["Code: frontend"]
      m21["components/rewards/GroupGoalForm.tsx"]
    m22["Stores"]
      m23["Center (PostgreSQL table)"]
      m24["AuditEvent (PostgreSQL table)"]
      m25["ClassCohort (PostgreSQL table)"]
      m26["User (PostgreSQL table)"]
      m27["GroupGoal (PostgreSQL table)"]
      m28["Notification (PostgreSQL table)"]
```

## Endpoints

| Method | Path | Handler | Callers | Stores | Resolution |
|---|---|---|---|---|---|
| POST | `/api/v1/group-goals` | app/api/v1/group-goals/route.ts:26 | components/rewards/GroupGoalForm.tsx:23 | AuditEvent, Center, ClassCohort, GroupGoal, Notification, User | exact |

## Pages

None found.

## Files by layer

| File | Layer |
|---|---|
| app/api/v1/group-goals/route.ts | router |
| components/rewards/GroupGoalForm.tsx | frontend |
| lib/audit.ts | service |
| lib/notifications-db.ts | service |
| lib/request-cache.ts | service |
| prisma/migrations/20260412232000_baseline_existing_schema/migration.sql | model |
| prisma/migrations/20261201020000_centre_curriculum_timezone_decimal_amounts/migration.sql | model |
| prisma/migrations/20261201030000_tutoring_group_size/migration.sql | model |
| prisma/migrations/20261202150000_rewards_mastery/migration.sql | model |
| prisma/migrations/20261202170000_rewards_keep_history/migration.sql | model |
| prisma/migrations/20261210100000_people_management/migration.sql | model |
| prisma/migrations/20261214090000_forgot_password/migration.sql | model |
| prisma/migrations/20261216090000_notification_settled_at/migration.sql | model |
| prisma/migrations/20261217090000_notification_user_created_index/migration.sql | model |
| prisma/schema.prisma | model |

## Gaps

No diagnostics in this group's files or endpoints.

## Debugging plan

These are static trace candidates. Repository Lens adds no logger, span, dependency or build hook to the application.

Start with `repolens analyze --query group-goals`. If you add runtime telemetry, carry one trace or request id across the client, handler and store boundaries; record route templates, status, duration and error class, and exclude bodies, authorization headers, cookies and secrets.

| Request | Direction | Static chain | First check | Resolution |
|---|---|---|---|---|
| `POST /api/v1/group-goals` | feature endpoint | components/rewards/GroupGoalForm.tsx:23 → POST /api/v1/group-goals → app/api/v1/group-goals/route.ts:26 → AuditEvent → Center → ClassCohort → GroupGoal → Notification → User | the client and handler locations, then each store boundary | exact |

## Not known from the source

- Business purpose and rules: the source shows what the code touches, not why.
- Authorization: middleware, guards and server-action checks are not modelled.
- Request and response shapes the source does not declare as models.
- Runtime behaviour: which branches run, feature flags, environment configuration.
