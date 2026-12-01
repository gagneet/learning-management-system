<!-- produced by repolens 0.3.0 caa2bc821d20 source 8cf541b77cd0 extras sqlglot,tree-sitter -->
# Feature group: cohorts

A feature group is a route area named by its first path segment, not a business feature. Rename it and write its purpose; the facts below are what the source shows.

> The analysis was incomplete, so this page may miss evidence. See index.md.

```mermaid
mindmap
  root(("cohorts"))
    m1["API"]
      m2["PUT /api/cohorts/#123;id#125;"]
      m3["GET /api/cohorts"]
      m4["GET /api/cohorts/#123;id#125;"]
      m5["POST /api/cohorts"]
      m6["DELETE /api/cohorts/#123;id#125;"]
    m7["Code: router"]
      m8["app/api/cohorts/#91;id#93;/route.ts"]
      m9["app/api/cohorts/route.ts"]
    m10["Code: service"]
      m11["lib/audit.ts"]
      m12["lib/tutoring/session-capacity.ts"]
    m13["Code: model"]
      m14["prisma/migrations/20260412232000_baseline_existing_schema/migration.sql"]
      m15["prisma/migrations/20261201020000_centre_curriculum_timezone_decimal_amounts/migr"]
      m16["prisma/migrations/20261201030000_tutoring_group_size/migration.sql"]
      m17["prisma/schema.prisma"]
    m18["Stores"]
      m19["AuditEvent (PostgreSQL table)"]
      m20["Center (PostgreSQL table)"]
      m21["ClassCohort (PostgreSQL table)"]
      m22["User (PostgreSQL table)"]
    m23["Gaps"]
      m24["API_HANDLER_WITHOUT_STATIC_CALLER app/api/cohorts/#91;id#93;/route.ts"]
      m25["API_HANDLER_WITHOUT_STATIC_CALLER app/api/cohorts/#91;id#93;/route.ts"]
      m26["API_HANDLER_WITHOUT_STATIC_CALLER app/api/cohorts/#91;id#93;/route.ts"]
      m27["API_HANDLER_WITHOUT_STATIC_CALLER app/api/cohorts/route.ts"]
      m28["API_HANDLER_WITHOUT_STATIC_CALLER app/api/cohorts/route.ts"]
```

## Endpoints

| Method | Path | Handler | Callers | Stores | Resolution |
|---|---|---|---|---|---|
| PUT | `/api/cohorts/{id}` | app/api/cohorts/[id]/route.ts:122 | none found | AuditEvent, Center, ClassCohort, User | exact |
| GET | `/api/cohorts` | app/api/cohorts/route.ts:23 | none found | ClassCohort | exact |
| GET | `/api/cohorts/{id}` | app/api/cohorts/[id]/route.ts:24 | none found | ClassCohort | exact |
| POST | `/api/cohorts` | app/api/cohorts/route.ts:84 | none found | AuditEvent, Center, ClassCohort, User | exact |
| DELETE | `/api/cohorts/{id}` | app/api/cohorts/[id]/route.ts:275 | none found | AuditEvent, ClassCohort | exact |

## Pages

None found.

## Files by layer

| File | Layer |
|---|---|
| app/api/cohorts/[id]/route.ts | router |
| app/api/cohorts/route.ts | router |
| lib/audit.ts | service |
| lib/tutoring/session-capacity.ts | service |
| prisma/migrations/20260412232000_baseline_existing_schema/migration.sql | model |
| prisma/migrations/20261201020000_centre_curriculum_timezone_decimal_amounts/migration.sql | model |
| prisma/migrations/20261201030000_tutoring_group_size/migration.sql | model |
| prisma/schema.prisma | model |

## Gaps

| Code | Severity | Evidence | Message |
|---|---|---|---|
| API_HANDLER_WITHOUT_STATIC_CALLER | info | app/api/cohorts/[id]/route.ts | No static frontend caller was found for DELETE /api/cohorts/{dynamic}. |
| API_HANDLER_WITHOUT_STATIC_CALLER | info | app/api/cohorts/[id]/route.ts | No static frontend caller was found for GET /api/cohorts/{dynamic}. |
| API_HANDLER_WITHOUT_STATIC_CALLER | info | app/api/cohorts/[id]/route.ts | No static frontend caller was found for PUT /api/cohorts/{dynamic}. |
| API_HANDLER_WITHOUT_STATIC_CALLER | info | app/api/cohorts/route.ts | No static frontend caller was found for GET /api/cohorts. |
| API_HANDLER_WITHOUT_STATIC_CALLER | info | app/api/cohorts/route.ts | No static frontend caller was found for POST /api/cohorts. |

## Debugging plan

These are static trace candidates. Repository Lens adds no logger, span, dependency or build hook to the application.

Start with `repolens analyze --query cohorts`. If you add runtime telemetry, carry one trace or request id across the client, handler and store boundaries; record route templates, status, duration and error class, and exclude bodies, authorization headers, cookies and secrets.

| Request | Direction | Static chain | First check | Resolution |
|---|---|---|---|---|
| `PUT /api/cohorts/{id}` | feature endpoint | no static caller found → PUT /api/cohorts/{id} → app/api/cohorts/[id]/route.ts:122 → AuditEvent → Center → ClassCohort → User | the client and handler locations, then each store boundary | exact |
| `GET /api/cohorts` | feature endpoint | no static caller found → GET /api/cohorts → app/api/cohorts/route.ts:23 → ClassCohort | the client and handler locations, then each store boundary | exact |
| `GET /api/cohorts/{id}` | feature endpoint | no static caller found → GET /api/cohorts/{id} → app/api/cohorts/[id]/route.ts:24 → ClassCohort | the client and handler locations, then each store boundary | exact |
| `POST /api/cohorts` | feature endpoint | no static caller found → POST /api/cohorts → app/api/cohorts/route.ts:84 → AuditEvent → Center → ClassCohort → User | the client and handler locations, then each store boundary | exact |
| `DELETE /api/cohorts/{id}` | feature endpoint | no static caller found → DELETE /api/cohorts/{id} → app/api/cohorts/[id]/route.ts:275 → AuditEvent → ClassCohort | the client and handler locations, then each store boundary | exact |

## Not known from the source

- Business purpose and rules: the source shows what the code touches, not why.
- Authorization: middleware, guards and server-action checks are not modelled.
- Request and response shapes the source does not declare as models.
- Runtime behaviour: which branches run, feature flags, environment configuration.
