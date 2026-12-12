<!-- produced by repolens 0.3.0 caa2bc821d20 source 8cf541b77cd0 extras sqlglot,tree-sitter -->
# Feature group: people

A feature group is a route area named by its first path segment, not a business feature. Rename it and write its purpose; the facts below are what the source shows.

> The analysis was incomplete, so this page may miss evidence. See index.md.

```mermaid
mindmap
  root(("people"))
    m1["API"]
      m2["POST /api/v1/people/import"]
      m3["POST /api/v1/people/#123;id#125;/invite"]
      m4["POST /api/v1/people/#123;id#125;/handover"]
      m5["PATCH /api/v1/people/#123;id#125;"]
      m6["POST /api/v1/people/#123;id#125;/reset"]
    m7["Code: router"]
      m8["app/api/v1/people/#91;id#93;/handover/route.ts"]
      m9["app/api/v1/people/#91;id#93;/invite/route.ts"]
      m10["app/api/v1/people/#91;id#93;/reset/route.ts"]
      m11["app/api/v1/people/#91;id#93;/route.ts"]
      m12["app/api/v1/people/import/route.ts"]
    m13["Code: service"]
      m14["lib/audit.ts"]
      m15["lib/notifications-db.ts"]
      m16["lib/people-db.ts"]
      m17["lib/request-cache.ts"]
      m18["lib/staff-db.ts"]
      m19["lib/tutoring/booking-conflicts.ts"]
    m20["Code: model"]
      m21["prisma/migrations/20260412232000_baseline_existing_schema/migration.sql"]
      m22["prisma/migrations/20261201020000_centre_curriculum_timezone_decimal_amounts/migr"]
      m23["prisma/migrations/20261201030000_tutoring_group_size/migration.sql"]
      m24["prisma/migrations/20261201060000_remove_legacy_level_exercises/migration.sql"]
      m25["prisma/migrations/20261202120000_assessor_role/migration.sql"]
      m26["prisma/migrations/20261210100000_people_management/migration.sql"]
      m27["prisma/migrations/20261211100000_invitations/migration.sql"]
      m28["prisma/migrations/20261214090000_forgot_password/migration.sql"]
      m29["prisma/migrations/20261216090000_notification_settled_at/migration.sql"]
      m30["prisma/migrations/20261217090000_notification_user_created_index/migration.sql"]
      m31["prisma/schema.prisma"]
    m32["Code: frontend"]
      m33["app/admin/users/PeopleForms.tsx"]
    m34["Stores"]
      m35["Center (PostgreSQL table)"]
      m36["AuditEvent (PostgreSQL table)"]
      m37["User (PostgreSQL table)"]
      m38["Invitation (PostgreSQL table)"]
      m39["Session (PostgreSQL table)"]
      m40["WorkMark (PostgreSQL table)"]
      m41["ApprovalRequest (PostgreSQL table)"]
      m42["Notification (PostgreSQL table)"]
    m43["Gaps"]
      m44["DYNAMIC_HTTP_REQUEST app/admin/users/PeopleForms.tsx:25"]
```

## Endpoints

| Method | Path | Handler | Callers | Stores | Resolution |
|---|---|---|---|---|---|
| POST | `/api/v1/people/import` | app/api/v1/people/import/route.ts:19 | app/admin/users/PeopleForms.tsx:438 | AuditEvent, Center, User | exact |
| POST | `/api/v1/people/{id}/invite` | app/api/v1/people/[id]/invite/route.ts:17 | app/admin/users/PeopleForms.tsx:334 | AuditEvent, Center, Invitation, User | exact |
| POST | `/api/v1/people/{id}/handover` | app/api/v1/people/[id]/handover/route.ts:22 | app/admin/users/PeopleForms.tsx:287 | AuditEvent, Center, Session, User, WorkMark | exact |
| PATCH | `/api/v1/people/{id}` | app/api/v1/people/[id]/route.ts:23 | app/admin/users/PeopleForms.tsx:245 | ApprovalRequest, AuditEvent, Center, Invitation, Session, User, WorkMark | exact |
| POST | `/api/v1/people/{id}/reset` | app/api/v1/people/[id]/reset/route.ts:20 | app/admin/users/PeopleForms.tsx:399 | AuditEvent, Invitation, Notification, User | exact |

## Pages

None found.

## Files by layer

| File | Layer |
|---|---|
| app/admin/users/PeopleForms.tsx | frontend |
| app/api/v1/people/[id]/handover/route.ts | router |
| app/api/v1/people/[id]/invite/route.ts | router |
| app/api/v1/people/[id]/reset/route.ts | router |
| app/api/v1/people/[id]/route.ts | router |
| app/api/v1/people/import/route.ts | router |
| lib/audit.ts | service |
| lib/notifications-db.ts | service |
| lib/people-db.ts | service |
| lib/request-cache.ts | service |
| lib/staff-db.ts | service |
| lib/tutoring/booking-conflicts.ts | service |
| prisma/migrations/20260412232000_baseline_existing_schema/migration.sql | model |
| prisma/migrations/20261201020000_centre_curriculum_timezone_decimal_amounts/migration.sql | model |
| prisma/migrations/20261201030000_tutoring_group_size/migration.sql | model |
| prisma/migrations/20261201060000_remove_legacy_level_exercises/migration.sql | model |
| prisma/migrations/20261202120000_assessor_role/migration.sql | model |
| prisma/migrations/20261210100000_people_management/migration.sql | model |
| prisma/migrations/20261211100000_invitations/migration.sql | model |
| prisma/migrations/20261214090000_forgot_password/migration.sql | model |
| prisma/migrations/20261216090000_notification_settled_at/migration.sql | model |
| prisma/migrations/20261217090000_notification_user_created_index/migration.sql | model |
| prisma/schema.prisma | model |

## Gaps

| Code | Severity | Evidence | Message |
|---|---|---|---|
| DYNAMIC_HTTP_REQUEST | info | app/admin/users/PeopleForms.tsx:25 | HTTP URL or method requires runtime values. |

## Debugging plan

These are static trace candidates. Repository Lens adds no logger, span, dependency or build hook to the application.

Start with `repolens analyze --query people`. If you add runtime telemetry, carry one trace or request id across the client, handler and store boundaries; record route templates, status, duration and error class, and exclude bodies, authorization headers, cookies and secrets.

| Request | Direction | Static chain | First check | Resolution |
|---|---|---|---|---|
| `POST /api/v1/people/import` | feature endpoint | app/admin/users/PeopleForms.tsx:438 → POST /api/v1/people/import → app/api/v1/people/import/route.ts:19 → AuditEvent → Center → User | the client and handler locations, then each store boundary | exact |
| `POST /api/v1/people/{id}/invite` | feature endpoint | app/admin/users/PeopleForms.tsx:334 → POST /api/v1/people/{id}/invite → app/api/v1/people/[id]/invite/route.ts:17 → AuditEvent → Center → Invitation → User | the client and handler locations, then each store boundary | exact |
| `POST /api/v1/people/{id}/handover` | feature endpoint | app/admin/users/PeopleForms.tsx:287 → POST /api/v1/people/{id}/handover → app/api/v1/people/[id]/handover/route.ts:22 → AuditEvent → Center → Session → User → WorkMark | the client and handler locations, then each store boundary | exact |
| `PATCH /api/v1/people/{id}` | feature endpoint | app/admin/users/PeopleForms.tsx:245 → PATCH /api/v1/people/{id} → app/api/v1/people/[id]/route.ts:23 → ApprovalRequest → AuditEvent → Center → Invitation → Session → User → WorkMark | the client and handler locations, then each store boundary | exact |
| `POST /api/v1/people/{id}/reset` | feature endpoint | app/admin/users/PeopleForms.tsx:399 → POST /api/v1/people/{id}/reset → app/api/v1/people/[id]/reset/route.ts:20 → AuditEvent → Invitation → Notification → User | the client and handler locations, then each store boundary | exact |

## Not known from the source

- Business purpose and rules: the source shows what the code touches, not why.
- Authorization: middleware, guards and server-action checks are not modelled.
- Request and response shapes the source does not declare as models.
- Runtime behaviour: which branches run, feature flags, environment configuration.
