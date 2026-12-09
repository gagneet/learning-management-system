<!-- produced by repolens 0.3.0 caa2bc821d20 source 8cf541b77cd0 extras sqlglot,tree-sitter -->
# Feature group: notifications

A feature group is a route area named by its first path segment, not a business feature. Rename it and write its purpose; the facts below are what the source shows.

> The analysis was incomplete, so this page may miss evidence. See index.md.

```mermaid
mindmap
  root(("notifications"))
    m1["API"]
      m2["POST /api/notifications"]
      m3["POST /api/notifications/read-all"]
      m4["PATCH /api/notifications"]
      m5["DELETE /api/notifications"]
      m6["DELETE /api/notifications/#123;id#125;"]
      m7["POST /api/notifications/#123;id#125;/read"]
      m8["GET /api/notifications"]
    m9["Code: router"]
      m10["app/api/notifications/#91;id#93;/read/route.ts"]
      m11["app/api/notifications/#91;id#93;/route.ts"]
      m12["app/api/notifications/read-all/route.ts"]
      m13["app/api/notifications/route.ts"]
    m14["Code: model"]
      m15["prisma/migrations/20260412232000_baseline_existing_schema/migration.sql"]
      m16["prisma/migrations/20261208120000_enrollment_ended/migration.sql"]
      m17["prisma/migrations/20261208140000_session_wrap_up/migration.sql"]
      m18["prisma/migrations/20261210100000_people_management/migration.sql"]
      m19["prisma/schema.prisma"]
    m20["Code: frontend"]
      m21["components/NotificationProvider.tsx"]
    m22["Stores"]
      m23["User (PostgreSQL table)"]
      m24["Enrollment (PostgreSQL table)"]
      m25["StudentSessionEnrollment (PostgreSQL table)"]
      m26["Notification (PostgreSQL table)"]
    m27["Gaps"]
      m28["API_HANDLER_WITHOUT_STATIC_CALLER app/api/notifications/route.ts"]
      m29["API_HANDLER_WITHOUT_STATIC_CALLER app/api/notifications/route.ts"]
```

## Endpoints

| Method | Path | Handler | Callers | Stores | Resolution |
|---|---|---|---|---|---|
| POST | `/api/notifications` | app/api/notifications/route.ts:66 | none found | Enrollment, Notification, StudentSessionEnrollment, User | exact |
| POST | `/api/notifications/read-all` | app/api/notifications/read-all/route.ts:6 | components/NotificationProvider.tsx:68 | Notification | exact |
| PATCH | `/api/notifications` | app/api/notifications/route.ts:33 | none found | Notification | exact |
| DELETE | `/api/notifications` | app/api/notifications/route.ts:170 | components/NotificationProvider.tsx:86 | Notification | exact |
| DELETE | `/api/notifications/{id}` | app/api/notifications/[id]/route.ts:6 | components/NotificationProvider.tsx:77 | Notification | exact |
| POST | `/api/notifications/{id}/read` | app/api/notifications/[id]/read/route.ts:6 | components/NotificationProvider.tsx:57 | Notification | exact |
| GET | `/api/notifications` | app/api/notifications/route.ts:6 | components/NotificationProvider.tsx:41 | Notification | exact |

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
| prisma/migrations/20261208120000_enrollment_ended/migration.sql | model |
| prisma/migrations/20261208140000_session_wrap_up/migration.sql | model |
| prisma/migrations/20261210100000_people_management/migration.sql | model |
| prisma/schema.prisma | model |

## Gaps

| Code | Severity | Evidence | Message |
|---|---|---|---|
| API_HANDLER_WITHOUT_STATIC_CALLER | info | app/api/notifications/route.ts | No static frontend caller was found for PATCH /api/notifications. |
| API_HANDLER_WITHOUT_STATIC_CALLER | info | app/api/notifications/route.ts | No static frontend caller was found for POST /api/notifications. |

## Debugging plan

These are static trace candidates. Repository Lens adds no logger, span, dependency or build hook to the application.

Start with `repolens analyze --query notifications`. If you add runtime telemetry, carry one trace or request id across the client, handler and store boundaries; record route templates, status, duration and error class, and exclude bodies, authorization headers, cookies and secrets.

| Request | Direction | Static chain | First check | Resolution |
|---|---|---|---|---|
| `POST /api/notifications` | feature endpoint | no static caller found → POST /api/notifications → app/api/notifications/route.ts:66 → Enrollment → Notification → StudentSessionEnrollment → User | the client and handler locations, then each store boundary | exact |
| `POST /api/notifications/read-all` | feature endpoint | components/NotificationProvider.tsx:68 → POST /api/notifications/read-all → app/api/notifications/read-all/route.ts:6 → Notification | the client and handler locations, then each store boundary | exact |
| `PATCH /api/notifications` | feature endpoint | no static caller found → PATCH /api/notifications → app/api/notifications/route.ts:33 → Notification | the client and handler locations, then each store boundary | exact |
| `DELETE /api/notifications` | feature endpoint | components/NotificationProvider.tsx:86 → DELETE /api/notifications → app/api/notifications/route.ts:170 → Notification | the client and handler locations, then each store boundary | exact |
| `DELETE /api/notifications/{id}` | feature endpoint | components/NotificationProvider.tsx:77 → DELETE /api/notifications/{id} → app/api/notifications/[id]/route.ts:6 → Notification | the client and handler locations, then each store boundary | exact |
| `POST /api/notifications/{id}/read` | feature endpoint | components/NotificationProvider.tsx:57 → POST /api/notifications/{id}/read → app/api/notifications/[id]/read/route.ts:6 → Notification | the client and handler locations, then each store boundary | exact |
| `GET /api/notifications` | feature endpoint | components/NotificationProvider.tsx:41 → GET /api/notifications → app/api/notifications/route.ts:6 → Notification | the client and handler locations, then each store boundary | exact |

## Not known from the source

- Business purpose and rules: the source shows what the code touches, not why.
- Authorization: middleware, guards and server-action checks are not modelled.
- Request and response shapes the source does not declare as models.
- Runtime behaviour: which branches run, feature flags, environment configuration.
