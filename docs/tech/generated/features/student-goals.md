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
      m11["lib/gamification-utils.ts"]
    m12["Code: model"]
      m13["prisma/migrations/20260412232000_baseline_existing_schema/migration.sql"]
      m14["prisma/schema.prisma"]
    m15["Code: frontend"]
      m16["app/dashboard/student/goals/GoalsClient.tsx"]
    m17["Stores"]
      m18["XPTransaction (PostgreSQL table)"]
      m19["GamificationProfile (PostgreSQL table)"]
      m20["StudentGoal (PostgreSQL table)"]
      m21["User (PostgreSQL table)"]
    m22["Gaps"]
      m23["API_HANDLER_WITHOUT_STATIC_CALLER app/api/v1/student-goals/#91;id#93;/route.ts"]
      m24["API_HANDLER_WITHOUT_STATIC_CALLER app/api/v1/student-goals/#91;id#93;/route.ts"]
      m25["API_HANDLER_WITHOUT_STATIC_CALLER app/api/v1/student-goals/#91;id#93;/route.ts"]
      m26["API_HANDLER_WITHOUT_STATIC_CALLER app/api/v1/student-goals/route.ts"]
```

## Endpoints

| Method | Path | Handler | Callers | Stores | Resolution |
|---|---|---|---|---|---|
| PATCH | `/api/v1/student-goals/{id}` | app/api/v1/student-goals/[id]/route.ts:92 | none found | GamificationProfile, StudentGoal, XPTransaction | exact |
| DELETE | `/api/v1/student-goals/{id}` | app/api/v1/student-goals/[id]/route.ts:218 | none found | StudentGoal | exact |
| POST | `/api/v1/student-goals` | app/api/v1/student-goals/route.ts:91 | app/dashboard/student/goals/GoalsClient.tsx:85 | StudentGoal, User | exact |
| GET | `/api/v1/student-goals/{id}` | app/api/v1/student-goals/[id]/route.ts:30 | none found | StudentGoal | exact |
| GET | `/api/v1/student-goals` | app/api/v1/student-goals/route.ts:6 | none found | StudentGoal, User | exact |

## Pages

None found.

## Files by layer

| File | Layer |
|---|---|
| app/api/v1/student-goals/[id]/route.ts | router |
| app/api/v1/student-goals/route.ts | router |
| app/dashboard/student/goals/GoalsClient.tsx | frontend |
| lib/gamification-utils.ts | service |
| prisma/migrations/20260412232000_baseline_existing_schema/migration.sql | model |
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
| `PATCH /api/v1/student-goals/{id}` | feature endpoint | no static caller found → PATCH /api/v1/student-goals/{id} → app/api/v1/student-goals/[id]/route.ts:92 → GamificationProfile → StudentGoal → XPTransaction | the client and handler locations, then each store boundary | exact |
| `DELETE /api/v1/student-goals/{id}` | feature endpoint | no static caller found → DELETE /api/v1/student-goals/{id} → app/api/v1/student-goals/[id]/route.ts:218 → StudentGoal | the client and handler locations, then each store boundary | exact |
| `POST /api/v1/student-goals` | feature endpoint | app/dashboard/student/goals/GoalsClient.tsx:85 → POST /api/v1/student-goals → app/api/v1/student-goals/route.ts:91 → StudentGoal → User | the client and handler locations, then each store boundary | exact |
| `GET /api/v1/student-goals/{id}` | feature endpoint | no static caller found → GET /api/v1/student-goals/{id} → app/api/v1/student-goals/[id]/route.ts:30 → StudentGoal | the client and handler locations, then each store boundary | exact |
| `GET /api/v1/student-goals` | feature endpoint | no static caller found → GET /api/v1/student-goals → app/api/v1/student-goals/route.ts:6 → StudentGoal → User | the client and handler locations, then each store boundary | exact |

## Not known from the source

- Business purpose and rules: the source shows what the code touches, not why.
- Authorization: middleware, guards and server-action checks are not modelled.
- Request and response shapes the source does not declare as models.
- Runtime behaviour: which branches run, feature flags, environment configuration.
