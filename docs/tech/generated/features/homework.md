<!-- produced by repolens 0.3.0 caa2bc821d20 source 8cf541b77cd0 extras sqlglot,tree-sitter -->
# Feature group: homework

A feature group is a route area named by its first path segment, not a business feature. Rename it and write its purpose; the facts below are what the source shows.

> The analysis was incomplete, so this page may miss evidence. See index.md.

```mermaid
mindmap
  root(("homework"))
    m1["API"]
      m2["PATCH /api/v1/homework/#123;id#125;"]
      m3["GET /api/v1/homework"]
      m4["GET /api/v1/homework/#123;id#125;"]
      m5["POST /api/v1/homework"]
    m6["Code: router"]
      m7["app/api/v1/homework/#91;id#93;/route.ts"]
      m8["app/api/v1/homework/route.ts"]
    m9["Code: service"]
      m10["lib/audit.ts"]
      m11["lib/gamification-utils.ts"]
      m12["lib/marking/ownership-db.ts"]
      m13["lib/notifications-db.ts"]
      m14["lib/request-cache.ts"]
      m15["lib/tutor-student-access.ts"]
    m16["Code: model"]
      m17["prisma/migrations/20260412232000_baseline_existing_schema/migration.sql"]
      m18["prisma/migrations/20261201020000_centre_curriculum_timezone_decimal_amounts/migr"]
      m19["prisma/migrations/20261201060000_remove_legacy_level_exercises/migration.sql"]
      m20["prisma/migrations/20261202090000_gamification_consolidate/migration.sql"]
      m21["prisma/migrations/20261202120000_assessor_role/migration.sql"]
      m22["prisma/migrations/20261210100000_people_management/migration.sql"]
      m23["prisma/migrations/20261214090000_forgot_password/migration.sql"]
      m24["prisma/migrations/20261216090000_notification_settled_at/migration.sql"]
      m25["prisma/migrations/20261217090000_notification_user_created_index/migration.sql"]
      m26["prisma/schema.prisma"]
    m27["Code: frontend"]
      m28["app/dashboard/tutor/homework/new/AssignHomeworkForm.tsx"]
      m29["app/dashboard/tutor/marking/TutorMarkingQueue.tsx"]
    m30["Stores"]
      m31["XPTransaction (PostgreSQL table)"]
      m32["GamificationProfile (PostgreSQL table)"]
      m33["AuditEvent (PostgreSQL table)"]
      m34["User (PostgreSQL table)"]
      m35["WorkMark (PostgreSQL table)"]
      m36["HomeworkAssignment (PostgreSQL table)"]
      m37["Center (PostgreSQL table)"]
      m38["Exercise (PostgreSQL table)"]
      m39["Notification (PostgreSQL table)"]
    m40["Gaps"]
      m41["API_HANDLER_WITHOUT_STATIC_CALLER app/api/v1/homework/#91;id#93;/route.ts"]
      m42["API_HANDLER_WITHOUT_STATIC_CALLER app/api/v1/homework/route.ts"]
```

## Endpoints

| Method | Path | Handler | Callers | Stores | Resolution |
|---|---|---|---|---|---|
| PATCH | `/api/v1/homework/{id}` | app/api/v1/homework/[id]/route.ts:133 | app/dashboard/tutor/marking/TutorMarkingQueue.tsx:280 | AuditEvent, GamificationProfile, HomeworkAssignment, User, WorkMark, XPTransaction | exact |
| GET | `/api/v1/homework` | app/api/v1/homework/route.ts:32 | none found | Center, HomeworkAssignment, User | exact |
| GET | `/api/v1/homework/{id}` | app/api/v1/homework/[id]/route.ts:28 | none found | Center, HomeworkAssignment, User | exact |
| POST | `/api/v1/homework` | app/api/v1/homework/route.ts:166 | app/dashboard/tutor/homework/new/AssignHomeworkForm.tsx:57 | AuditEvent, Center, Exercise, HomeworkAssignment, Notification, User | exact |

## Pages

None found.

## Files by layer

| File | Layer |
|---|---|
| app/api/v1/homework/[id]/route.ts | router |
| app/api/v1/homework/route.ts | router |
| app/dashboard/tutor/homework/new/AssignHomeworkForm.tsx | frontend |
| app/dashboard/tutor/marking/TutorMarkingQueue.tsx | frontend |
| lib/audit.ts | service |
| lib/gamification-utils.ts | service |
| lib/marking/ownership-db.ts | service |
| lib/notifications-db.ts | service |
| lib/request-cache.ts | service |
| lib/tutor-student-access.ts | service |
| prisma/migrations/20260412232000_baseline_existing_schema/migration.sql | model |
| prisma/migrations/20261201020000_centre_curriculum_timezone_decimal_amounts/migration.sql | model |
| prisma/migrations/20261201060000_remove_legacy_level_exercises/migration.sql | model |
| prisma/migrations/20261202090000_gamification_consolidate/migration.sql | model |
| prisma/migrations/20261202120000_assessor_role/migration.sql | model |
| prisma/migrations/20261210100000_people_management/migration.sql | model |
| prisma/migrations/20261214090000_forgot_password/migration.sql | model |
| prisma/migrations/20261216090000_notification_settled_at/migration.sql | model |
| prisma/migrations/20261217090000_notification_user_created_index/migration.sql | model |
| prisma/schema.prisma | model |

## Gaps

| Code | Severity | Evidence | Message |
|---|---|---|---|
| API_HANDLER_WITHOUT_STATIC_CALLER | info | app/api/v1/homework/[id]/route.ts | No static frontend caller was found for GET /api/v1/homework/{dynamic}. |
| API_HANDLER_WITHOUT_STATIC_CALLER | info | app/api/v1/homework/route.ts | No static frontend caller was found for GET /api/v1/homework. |

## Debugging plan

These are static trace candidates. Repository Lens adds no logger, span, dependency or build hook to the application.

Start with `repolens analyze --query homework`. If you add runtime telemetry, carry one trace or request id across the client, handler and store boundaries; record route templates, status, duration and error class, and exclude bodies, authorization headers, cookies and secrets.

| Request | Direction | Static chain | First check | Resolution |
|---|---|---|---|---|
| `PATCH /api/v1/homework/{id}` | feature endpoint | app/dashboard/tutor/marking/TutorMarkingQueue.tsx:280 → PATCH /api/v1/homework/{id} → app/api/v1/homework/[id]/route.ts:133 → AuditEvent → GamificationProfile → HomeworkAssignment → User → WorkMark → XPTransaction | the client and handler locations, then each store boundary | exact |
| `GET /api/v1/homework` | feature endpoint | no static caller found → GET /api/v1/homework → app/api/v1/homework/route.ts:32 → Center → HomeworkAssignment → User | the client and handler locations, then each store boundary | exact |
| `GET /api/v1/homework/{id}` | feature endpoint | no static caller found → GET /api/v1/homework/{id} → app/api/v1/homework/[id]/route.ts:28 → Center → HomeworkAssignment → User | the client and handler locations, then each store boundary | exact |
| `POST /api/v1/homework` | feature endpoint | app/dashboard/tutor/homework/new/AssignHomeworkForm.tsx:57 → POST /api/v1/homework → app/api/v1/homework/route.ts:166 → AuditEvent → Center → Exercise → HomeworkAssignment → Notification → User | the client and handler locations, then each store boundary | exact |

## Not known from the source

- Business purpose and rules: the source shows what the code touches, not why.
- Authorization: middleware, guards and server-action checks are not modelled.
- Request and response shapes the source does not declare as models.
- Runtime behaviour: which branches run, feature flags, environment configuration.
