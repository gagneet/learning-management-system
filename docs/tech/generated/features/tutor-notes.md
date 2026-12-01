<!-- produced by repolens 0.3.0 caa2bc821d20 source 8cf541b77cd0 extras sqlglot,tree-sitter -->
# Feature group: tutor-notes

A feature group is a route area named by its first path segment, not a business feature. Rename it and write its purpose; the facts below are what the source shows.

> The analysis was incomplete, so this page may miss evidence. See index.md.

```mermaid
mindmap
  root(("tutor-notes"))
    m1["API"]
      m2["POST /api/v1/tutor-notes"]
      m3["PATCH /api/v1/tutor-notes/#123;id#125;"]
      m4["GET /api/v1/tutor-notes/#123;id#125;"]
      m5["GET /api/v1/tutor-notes"]
      m6["DELETE /api/v1/tutor-notes/#123;id#125;"]
    m7["Code: router"]
      m8["app/api/v1/tutor-notes/#91;id#93;/route.ts"]
      m9["app/api/v1/tutor-notes/route.ts"]
    m10["Code: service"]
      m11["lib/tutoring/work-record.ts"]
    m12["Code: model"]
      m13["prisma/migrations/20260412232000_baseline_existing_schema/migration.sql"]
      m14["prisma/migrations/20261201040000_work_record/migration.sql"]
      m15["prisma/schema.prisma"]
    m16["Code: frontend"]
      m17["app/dashboard/tutor/sessions/#91;id#93;/live/LiveSessionDashboard.tsx"]
      m18["app/dashboard/tutor/students/#91;studentId#93;/StudentProfileClient.tsx"]
    m19["Stores"]
      m20["StudentSessionEnrollment (PostgreSQL table)"]
      m21["ActivityLog (PostgreSQL table)"]
      m22["User (PostgreSQL table)"]
      m23["TutorNote (PostgreSQL table)"]
    m24["Gaps"]
      m25["API_HANDLER_WITHOUT_STATIC_CALLER app/api/v1/tutor-notes/#91;id#93;/route.ts"]
      m26["API_HANDLER_WITHOUT_STATIC_CALLER app/api/v1/tutor-notes/#91;id#93;/route.ts"]
      m27["API_HANDLER_WITHOUT_STATIC_CALLER app/api/v1/tutor-notes/#91;id#93;/route.ts"]
      m28["API_HANDLER_WITHOUT_STATIC_CALLER app/api/v1/tutor-notes/route.ts"]
```

## Endpoints

| Method | Path | Handler | Callers | Stores | Resolution |
|---|---|---|---|---|---|
| POST | `/api/v1/tutor-notes` | app/api/v1/tutor-notes/route.ts:139 | app/dashboard/tutor/sessions/[id]/live/LiveSessionDashboard.tsx:196, app/dashboard/tutor/students/[studentId]/StudentProfileClient.tsx:342 | ActivityLog, StudentSessionEnrollment, TutorNote, User | exact |
| PATCH | `/api/v1/tutor-notes/{id}` | app/api/v1/tutor-notes/[id]/route.ts:104 | none found | TutorNote | exact |
| GET | `/api/v1/tutor-notes/{id}` | app/api/v1/tutor-notes/[id]/route.ts:6 | none found | TutorNote | exact |
| GET | `/api/v1/tutor-notes` | app/api/v1/tutor-notes/route.ts:15 | none found | TutorNote, User | exact |
| DELETE | `/api/v1/tutor-notes/{id}` | app/api/v1/tutor-notes/[id]/route.ts:247 | none found | TutorNote | exact |

## Pages

None found.

## Files by layer

| File | Layer |
|---|---|
| app/api/v1/tutor-notes/[id]/route.ts | router |
| app/api/v1/tutor-notes/route.ts | router |
| app/dashboard/tutor/sessions/[id]/live/LiveSessionDashboard.tsx | frontend |
| app/dashboard/tutor/students/[studentId]/StudentProfileClient.tsx | frontend |
| lib/tutoring/work-record.ts | service |
| prisma/migrations/20260412232000_baseline_existing_schema/migration.sql | model |
| prisma/migrations/20261201040000_work_record/migration.sql | model |
| prisma/schema.prisma | model |

## Gaps

| Code | Severity | Evidence | Message |
|---|---|---|---|
| API_HANDLER_WITHOUT_STATIC_CALLER | info | app/api/v1/tutor-notes/[id]/route.ts | No static frontend caller was found for DELETE /api/v1/tutor-notes/{dynamic}. |
| API_HANDLER_WITHOUT_STATIC_CALLER | info | app/api/v1/tutor-notes/[id]/route.ts | No static frontend caller was found for GET /api/v1/tutor-notes/{dynamic}. |
| API_HANDLER_WITHOUT_STATIC_CALLER | info | app/api/v1/tutor-notes/[id]/route.ts | No static frontend caller was found for PATCH /api/v1/tutor-notes/{dynamic}. |
| API_HANDLER_WITHOUT_STATIC_CALLER | info | app/api/v1/tutor-notes/route.ts | No static frontend caller was found for GET /api/v1/tutor-notes. |

## Debugging plan

These are static trace candidates. Repository Lens adds no logger, span, dependency or build hook to the application.

Start with `repolens analyze --query tutor-notes`. If you add runtime telemetry, carry one trace or request id across the client, handler and store boundaries; record route templates, status, duration and error class, and exclude bodies, authorization headers, cookies and secrets.

| Request | Direction | Static chain | First check | Resolution |
|---|---|---|---|---|
| `POST /api/v1/tutor-notes` | feature endpoint | app/dashboard/tutor/sessions/[id]/live/LiveSessionDashboard.tsx:196 → app/dashboard/tutor/students/[studentId]/StudentProfileClient.tsx:342 → POST /api/v1/tutor-notes → app/api/v1/tutor-notes/route.ts:139 → ActivityLog → StudentSessionEnrollment → TutorNote → User | the client and handler locations, then each store boundary | exact |
| `PATCH /api/v1/tutor-notes/{id}` | feature endpoint | no static caller found → PATCH /api/v1/tutor-notes/{id} → app/api/v1/tutor-notes/[id]/route.ts:104 → TutorNote | the client and handler locations, then each store boundary | exact |
| `GET /api/v1/tutor-notes/{id}` | feature endpoint | no static caller found → GET /api/v1/tutor-notes/{id} → app/api/v1/tutor-notes/[id]/route.ts:6 → TutorNote | the client and handler locations, then each store boundary | exact |
| `GET /api/v1/tutor-notes` | feature endpoint | no static caller found → GET /api/v1/tutor-notes → app/api/v1/tutor-notes/route.ts:15 → TutorNote → User | the client and handler locations, then each store boundary | exact |
| `DELETE /api/v1/tutor-notes/{id}` | feature endpoint | no static caller found → DELETE /api/v1/tutor-notes/{id} → app/api/v1/tutor-notes/[id]/route.ts:247 → TutorNote | the client and handler locations, then each store boundary | exact |

## Not known from the source

- Business purpose and rules: the source shows what the code touches, not why.
- Authorization: middleware, guards and server-action checks are not modelled.
- Request and response shapes the source does not declare as models.
- Runtime behaviour: which branches run, feature flags, environment configuration.
