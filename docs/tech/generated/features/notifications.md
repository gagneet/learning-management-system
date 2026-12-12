<!-- produced by repolens 0.3.0 caa2bc821d20 source 8cf541b77cd0 extras sqlglot,tree-sitter -->
# Feature group: notifications

A feature group is a route area named by its first path segment, not a business feature. Rename it and write its purpose; the facts below are what the source shows.

> The analysis was incomplete, so this page may miss evidence. See index.md.

```mermaid
mindmap
  root(("notifications"))
    m1["API"]
      m2["POST /api/notifications/read-all"]
      m3["DELETE /api/notifications"]
      m4["DELETE /api/notifications/#123;id#125;"]
      m5["POST /api/notifications/#123;id#125;/read"]
      m6["GET /api/notifications"]
    m7["Code: router"]
      m8["app/api/notifications/#91;id#93;/read/route.ts"]
      m9["app/api/notifications/#91;id#93;/route.ts"]
      m10["app/api/notifications/read-all/route.ts"]
      m11["app/api/notifications/route.ts"]
    m12["Code: model"]
      m13["prisma/migrations/20260412232000_baseline_existing_schema/migration.sql"]
      m14["prisma/migrations/20261216090000_notification_settled_at/migration.sql"]
      m15["prisma/migrations/20261217090000_notification_user_created_index/migration.sql"]
      m16["prisma/schema.prisma"]
    m17["Code: frontend"]
      m18["components/NotificationProvider.tsx"]
    m19["Stores"]
      m20["Notification (PostgreSQL table)"]
```

## Endpoints

| Method | Path | Handler | Callers | Stores | Resolution |
|---|---|---|---|---|---|
| POST | `/api/notifications/read-all` | app/api/notifications/read-all/route.ts:6 | components/NotificationProvider.tsx:71 | Notification | exact |
| DELETE | `/api/notifications` | app/api/notifications/route.ts:46 | components/NotificationProvider.tsx:89 | Notification | exact |
| DELETE | `/api/notifications/{id}` | app/api/notifications/[id]/route.ts:6 | components/NotificationProvider.tsx:80 | Notification | exact |
| POST | `/api/notifications/{id}/read` | app/api/notifications/[id]/read/route.ts:6 | components/NotificationProvider.tsx:60 | Notification | exact |
| GET | `/api/notifications` | app/api/notifications/route.ts:18 | components/NotificationProvider.tsx:44 | Notification | exact |

## Pages

None found.

## Files by layer

| File | Layer |
|---|---|
| app/api/notifications/[id]/read/route.ts | router |
| app/api/notifications/[id]/route.ts | router |
| app/api/notifications/read-all/route.ts | router |
| app/api/notifications/route.ts | router |
| components/NotificationProvider.tsx | frontend |
| prisma/migrations/20260412232000_baseline_existing_schema/migration.sql | model |
| prisma/migrations/20261216090000_notification_settled_at/migration.sql | model |
| prisma/migrations/20261217090000_notification_user_created_index/migration.sql | model |
| prisma/schema.prisma | model |

## Gaps

No diagnostics in this group's files or endpoints.

## Debugging plan

These are static trace candidates. Repository Lens adds no logger, span, dependency or build hook to the application.

Start with `repolens analyze --query notifications`. If you add runtime telemetry, carry one trace or request id across the client, handler and store boundaries; record route templates, status, duration and error class, and exclude bodies, authorization headers, cookies and secrets.

| Request | Direction | Static chain | First check | Resolution |
|---|---|---|---|---|
| `POST /api/notifications/read-all` | feature endpoint | components/NotificationProvider.tsx:71 → POST /api/notifications/read-all → app/api/notifications/read-all/route.ts:6 → Notification | the client and handler locations, then each store boundary | exact |
| `DELETE /api/notifications` | feature endpoint | components/NotificationProvider.tsx:89 → DELETE /api/notifications → app/api/notifications/route.ts:46 → Notification | the client and handler locations, then each store boundary | exact |
| `DELETE /api/notifications/{id}` | feature endpoint | components/NotificationProvider.tsx:80 → DELETE /api/notifications/{id} → app/api/notifications/[id]/route.ts:6 → Notification | the client and handler locations, then each store boundary | exact |
| `POST /api/notifications/{id}/read` | feature endpoint | components/NotificationProvider.tsx:60 → POST /api/notifications/{id}/read → app/api/notifications/[id]/read/route.ts:6 → Notification | the client and handler locations, then each store boundary | exact |
| `GET /api/notifications` | feature endpoint | components/NotificationProvider.tsx:44 → GET /api/notifications → app/api/notifications/route.ts:18 → Notification | the client and handler locations, then each store boundary | exact |

## Not known from the source

- Business purpose and rules: the source shows what the code touches, not why.
- Authorization: middleware, guards and server-action checks are not modelled.
- Request and response shapes the source does not declare as models.
- Runtime behaviour: which branches run, feature flags, environment configuration.
