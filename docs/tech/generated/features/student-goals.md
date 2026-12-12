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
      m13["lib/request-cache.ts"]
      m14["lib/tutor-student-access.ts"]
    m15["Code: model"]
      m16["prisma/migrations/20260412232000_baseline_existing_schema/migration.sql"]
      m17["prisma/migrations/20261201020000_centre_curriculum_timezone_decimal_amounts/migr"]
      m18["prisma/migrations/20261202090000_gamification_consolidate/migration.sql"]
      m19["prisma/migrations/20261210100000_people_management/migration.sql"]
      m20["prisma/migrations/20261214090000_forgot_password/migration.sql"]
      m21["prisma/schema.prisma"]
    m22["Code: frontend"]
      m23["app/dashboard/student/goals/GoalActions.tsx"]
      m24["app/dashboard/student/goals/NewGoalForm.tsx"]
    m25["Stores"]
      m26["XPTransaction (PostgreSQL table)"]
      m27["GamificationProfile (PostgreSQL table)"]
      m28["Center (PostgreSQL table)"]
      m29["User (PostgreSQL table)"]
      m30["StudentGoal (PostgreSQL table)"]
      m31["AuditEvent (PostgreSQL table)"]
    m32["Gaps"]
      m33["API_HANDLER_WITHOUT_STATIC_CALLER app/api/v1/student-goals/route.ts"]
      m34["DYNAMIC_HTTP_REQUEST app/dashboard/student/goals/GoalActions.tsx:40"]
```

## Endpoints

| Method | Path | Handler | Callers | Stores | Resolution |
|---|---|---|---|---|---|
| PATCH | `/api/v1/student-goals/{id}` | app/api/v1/student-goals/[id]/route.ts:63 | app/dashboard/student/goals/GoalActions.tsx:40 | AuditEvent, Center, GamificationProfile, StudentGoal, User, XPTransaction | exact |
| DELETE | `/api/v1/student-goals/{id}` | app/api/v1/student-goals/[id]/route.ts:149 | app/dashboard/student/goals/GoalActions.tsx:40 | AuditEvent, Center, StudentGoal, User | exact |
| POST | `/api/v1/student-goals` | app/api/v1/student-goals/route.ts:109 | app/dashboard/student/goals/NewGoalForm.tsx:26 | AuditEvent, Center, StudentGoal, User | exact |
| GET | `/api/v1/student-goals/{id}` | app/api/v1/student-goals/[id]/route.ts:23 | app/dashboard/student/goals/GoalActions.tsx:40 | Center, StudentGoal, User | exact |
| GET | `/api/v1/student-goals` | app/api/v1/student-goals/route.ts:20 | none found | Center, StudentGoal, User | exact |

## Pages

None found.

## Files by layer

| File | Layer |
|---|---|
| app/api/v1/student-goals/[id]/route.ts | router |
| app/api/v1/student-goals/route.ts | router |
| app/dashboard/student/goals/GoalActions.tsx | frontend |
| app/dashboard/student/goals/NewGoalForm.tsx | frontend |
| lib/audit.ts | service |
| lib/gamification-utils.ts | service |
| lib/request-cache.ts | service |
| lib/tutor-student-access.ts | service |
| prisma/migrations/20260412232000_baseline_existing_schema/migration.sql | model |
| prisma/migrations/20261201020000_centre_curriculum_timezone_decimal_amounts/migration.sql | model |
| prisma/migrations/20261202090000_gamification_consolidate/migration.sql | model |
| prisma/migrations/20261210100000_people_management/migration.sql | model |
| prisma/migrations/20261214090000_forgot_password/migration.sql | model |
| prisma/schema.prisma | model |

## Gaps

| Code | Severity | Evidence | Message |
|---|---|---|---|
| API_HANDLER_WITHOUT_STATIC_CALLER | info | app/api/v1/student-goals/route.ts | No static frontend caller was found for GET /api/v1/student-goals. |
| DYNAMIC_HTTP_REQUEST | info | app/dashboard/student/goals/GoalActions.tsx:40 | HTTP URL or method requires runtime values. |

## Debugging plan

These are static trace candidates. Repository Lens adds no logger, span, dependency or build hook to the application.

Start with `repolens analyze --query student-goals`. If you add runtime telemetry, carry one trace or request id across the client, handler and store boundaries; record route templates, status, duration and error class, and exclude bodies, authorization headers, cookies and secrets.

| Request | Direction | Static chain | First check | Resolution |
|---|---|---|---|---|
| `PATCH /api/v1/student-goals/{id}` | feature endpoint | app/dashboard/student/goals/GoalActions.tsx:40 → PATCH /api/v1/student-goals/{id} → app/api/v1/student-goals/[id]/route.ts:63 → AuditEvent → Center → GamificationProfile → StudentGoal → User → XPTransaction | the client and handler locations, then each store boundary | exact |
| `DELETE /api/v1/student-goals/{id}` | feature endpoint | app/dashboard/student/goals/GoalActions.tsx:40 → DELETE /api/v1/student-goals/{id} → app/api/v1/student-goals/[id]/route.ts:149 → AuditEvent → Center → StudentGoal → User | the client and handler locations, then each store boundary | exact |
| `POST /api/v1/student-goals` | feature endpoint | app/dashboard/student/goals/NewGoalForm.tsx:26 → POST /api/v1/student-goals → app/api/v1/student-goals/route.ts:109 → AuditEvent → Center → StudentGoal → User | the client and handler locations, then each store boundary | exact |
| `GET /api/v1/student-goals/{id}` | feature endpoint | app/dashboard/student/goals/GoalActions.tsx:40 → GET /api/v1/student-goals/{id} → app/api/v1/student-goals/[id]/route.ts:23 → Center → StudentGoal → User | the client and handler locations, then each store boundary | exact |
| `GET /api/v1/student-goals` | feature endpoint | no static caller found → GET /api/v1/student-goals → app/api/v1/student-goals/route.ts:20 → Center → StudentGoal → User | the client and handler locations, then each store boundary | exact |

## Not known from the source

- Business purpose and rules: the source shows what the code touches, not why.
- Authorization: middleware, guards and server-action checks are not modelled.
- Request and response shapes the source does not declare as models.
- Runtime behaviour: which branches run, feature flags, environment configuration.
