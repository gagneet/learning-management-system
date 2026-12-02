<!-- produced by repolens 0.3.0 caa2bc821d20 source 8cf541b77cd0 extras sqlglot,tree-sitter -->
# Feature group: student-goals

A feature group is a route area named by its first path segment, not a business feature. Rename it and write its purpose; the facts below are what the source shows.

> The analysis was incomplete, so this page may miss evidence. See index.md.

```mermaid
mindmap
  root(("student-goals"))
    m1["API"]
      m2["PATCH /api/v1/student-goals/#123;id#125;"]
      m3["DELETE /api/v1/student-goals/#123;id#125;"]
      m4["POST /api/v1/student-goals"]
      m5["GET /api/v1/student-goals/#123;id#125;"]
      m6["GET /api/v1/student-goals"]
    m7["Code: router"]
      m8["app/api/v1/student-goals/#91;id#93;/route.ts"]
      m9["app/api/v1/student-goals/route.ts"]
    m10["Code: service"]
      m11["lib/audit.ts"]
      m12["lib/gamification-utils.ts"]
    m13["Code: model"]
      m14["prisma/migrations/20260412232000_baseline_existing_schema/migration.sql"]
      m15["prisma/migrations/20261202090000_gamification_consolidate/migration.sql"]
      m16["prisma/schema.prisma"]
    m17["Code: frontend"]
      m18["app/dashboard/student/goals/NewGoalForm.tsx"]
    m19["Stores"]
      m20["XPTransaction (PostgreSQL table)"]
      m21["GamificationProfile (PostgreSQL table)"]
      m22["StudentGoal (PostgreSQL table)"]
      m23["AuditEvent (PostgreSQL table)"]
      m24["User (PostgreSQL table)"]
    m25["Gaps"]
      m26["API_HANDLER_WITHOUT_STATIC_CALLER app/api/v1/student-goals/#91;id#93;/route.ts"]
      m27["API_HANDLER_WITHOUT_STATIC_CALLER app/api/v1/student-goals/#91;id#93;/route.ts"]
      m28["API_HANDLER_WITHOUT_STATIC_CALLER app/api/v1/student-goals/#91;id#93;/route.ts"]
      m29["API_HANDLER_WITHOUT_STATIC_CALLER app/api/v1/student-goals/route.ts"]
```

## Endpoints

| Method | Path | Handler | Callers | Stores | Resolution |
|---|---|---|---|---|---|
| PATCH | `/api/v1/student-goals/{id}` | app/api/v1/student-goals/[id]/route.ts:84 | none found | AuditEvent, GamificationProfile, StudentGoal, XPTransaction | exact |
| DELETE | `/api/v1/student-goals/{id}` | app/api/v1/student-goals/[id]/route.ts:219 | none found | AuditEvent, StudentGoal | exact |
| POST | `/api/v1/student-goals` | app/api/v1/student-goals/route.ts:98 | app/dashboard/student/goals/NewGoalForm.tsx:25 | AuditEvent, StudentGoal, User | exact |
| GET | `/api/v1/student-goals/{id}` | app/api/v1/student-goals/[id]/route.ts:22 | none found | StudentGoal | exact |
| GET | `/api/v1/student-goals` | app/api/v1/student-goals/route.ts:12 | none found | StudentGoal, User | exact |

## Pages

None found.

## Files by layer

| File | Layer |
|---|---|
| app/api/v1/student-goals/[id]/route.ts | router |
| app/api/v1/student-goals/route.ts | router |
| app/dashboard/student/goals/NewGoalForm.tsx | frontend |
| lib/audit.ts | service |
| lib/gamification-utils.ts | service |
| prisma/migrations/20260412232000_baseline_existing_schema/migration.sql | model |
| prisma/migrations/20261202090000_gamification_consolidate/migration.sql | model |
| prisma/schema.prisma | model |

## Gaps

| Code | Severity | Evidence | Message |
|---|---|---|---|
| API_HANDLER_WITHOUT_STATIC_CALLER | info | app/api/v1/student-goals/[id]/route.ts | No static frontend caller was found for DELETE /api/v1/student-goals/{dynamic}. |
| API_HANDLER_WITHOUT_STATIC_CALLER | info | app/api/v1/student-goals/[id]/route.ts | No static frontend caller was found for GET /api/v1/student-goals/{dynamic}. |
| API_HANDLER_WITHOUT_STATIC_CALLER | info | app/api/v1/student-goals/[id]/route.ts | No static frontend caller was found for PATCH /api/v1/student-goals/{dynamic}. |
| API_HANDLER_WITHOUT_STATIC_CALLER | info | app/api/v1/student-goals/route.ts | No static frontend caller was found for GET /api/v1/student-goals. |

## Debugging plan

These are static trace candidates. Repository Lens adds no logger, span, dependency or build hook to the application.

Start with `repolens analyze --query student-goals`. If you add runtime telemetry, carry one trace or request id across the client, handler and store boundaries; record route templates, status, duration and error class, and exclude bodies, authorization headers, cookies and secrets.

| Request | Direction | Static chain | First check | Resolution |
|---|---|---|---|---|
| `PATCH /api/v1/student-goals/{id}` | feature endpoint | no static caller found → PATCH /api/v1/student-goals/{id} → app/api/v1/student-goals/[id]/route.ts:84 → AuditEvent → GamificationProfile → StudentGoal → XPTransaction | the client and handler locations, then each store boundary | exact |
| `DELETE /api/v1/student-goals/{id}` | feature endpoint | no static caller found → DELETE /api/v1/student-goals/{id} → app/api/v1/student-goals/[id]/route.ts:219 → AuditEvent → StudentGoal | the client and handler locations, then each store boundary | exact |
| `POST /api/v1/student-goals` | feature endpoint | app/dashboard/student/goals/NewGoalForm.tsx:25 → POST /api/v1/student-goals → app/api/v1/student-goals/route.ts:98 → AuditEvent → StudentGoal → User | the client and handler locations, then each store boundary | exact |
| `GET /api/v1/student-goals/{id}` | feature endpoint | no static caller found → GET /api/v1/student-goals/{id} → app/api/v1/student-goals/[id]/route.ts:22 → StudentGoal | the client and handler locations, then each store boundary | exact |
| `GET /api/v1/student-goals` | feature endpoint | no static caller found → GET /api/v1/student-goals → app/api/v1/student-goals/route.ts:12 → StudentGoal → User | the client and handler locations, then each store boundary | exact |

## Not known from the source

- Business purpose and rules: the source shows what the code touches, not why.
- Authorization: middleware, guards and server-action checks are not modelled.
- Request and response shapes the source does not declare as models.
- Runtime behaviour: which branches run, feature flags, environment configuration.
