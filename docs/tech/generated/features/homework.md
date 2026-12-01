<!-- produced by repolens 0.3.0 caa2bc821d20 source 8cf541b77cd0 extras sqlglot,tree-sitter -->
# Feature group: homework

A feature group is a route area named by its first path segment, not a business feature. Rename it and write its purpose; the facts below are what the source shows.

> The analysis was incomplete, so this page may miss evidence. See index.md.

```mermaid
mindmap
  root(("homework"))
    m1["API"]
      m2["PATCH /api/v1/homework/#123;param1#125; (no handler)"]
      m3["POST /api/v1/homework/batch (no handler)"]
      m4["POST /api/v1/homework (no handler)"]
    m5["Code: frontend"]
      m6["app/dashboard/tutor/content-library/ContentLibraryClient.tsx"]
      m7["app/dashboard/tutor/homework/#91;id#93;/HomeworkGradeForm.tsx"]
      m8["app/dashboard/tutor/planner/SessionPlannerClient.tsx"]
      m9["app/dashboard/tutor/sessions/#91;id#93;/live/LiveSessionDashboard.tsx"]
    m10["Gaps"]
      m11["API_CALL_WITHOUT_HANDLER PATCH /api/v1/homework/#123;dynamic#125;"]
      m12["API_CALL_WITHOUT_HANDLER POST /api/v1/homework"]
      m13["API_CALL_WITHOUT_HANDLER POST /api/v1/homework/batch"]
```

## Endpoints

| Method | Path | Handler | Callers | Stores | Resolution |
|---|---|---|---|---|---|
| PATCH | `/api/v1/homework/{param1}` | no handler | app/dashboard/tutor/homework/[id]/HomeworkGradeForm.tsx:31 |  |  |
| POST | `/api/v1/homework/batch` | no handler | app/dashboard/tutor/planner/SessionPlannerClient.tsx:103 |  |  |
| POST | `/api/v1/homework` | no handler | app/dashboard/tutor/content-library/ContentLibraryClient.tsx:115, app/dashboard/tutor/sessions/[id]/live/LiveSessionDashboard.tsx:224 |  |  |

## Pages

None found.

## Files by layer

| File | Layer |
|---|---|
| app/dashboard/tutor/content-library/ContentLibraryClient.tsx | frontend |
| app/dashboard/tutor/homework/[id]/HomeworkGradeForm.tsx | frontend |
| app/dashboard/tutor/planner/SessionPlannerClient.tsx | frontend |
| app/dashboard/tutor/sessions/[id]/live/LiveSessionDashboard.tsx | frontend |

## Gaps

| Code | Severity | Evidence | Message |
|---|---|---|---|
| API_CALL_WITHOUT_HANDLER | warning | PATCH /api/v1/homework/{dynamic} | No matching backend handler was found for PATCH /api/v1/homework/{dynamic}. |
| API_CALL_WITHOUT_HANDLER | warning | POST /api/v1/homework | No matching backend handler was found for POST /api/v1/homework. |
| API_CALL_WITHOUT_HANDLER | warning | POST /api/v1/homework/batch | No matching backend handler was found for POST /api/v1/homework/batch. |

## Debugging plan

These are static trace candidates. Repository Lens adds no logger, span, dependency or build hook to the application.

Start with `repolens analyze --query homework`. If you add runtime telemetry, carry one trace or request id across the client, handler and store boundaries; record route templates, status, duration and error class, and exclude bodies, authorization headers, cookies and secrets.

| Request | Direction | Static chain | First check | Resolution |
|---|---|---|---|---|
| `PATCH /api/v1/homework/{param1}` | feature endpoint | app/dashboard/tutor/homework/[id]/HomeworkGradeForm.tsx:31 → PATCH /api/v1/homework/{param1} → no handler found | route registration and HTTP method | unresolved |
| `POST /api/v1/homework/batch` | feature endpoint | app/dashboard/tutor/planner/SessionPlannerClient.tsx:103 → POST /api/v1/homework/batch → no handler found | route registration and HTTP method | unresolved |
| `POST /api/v1/homework` | feature endpoint | app/dashboard/tutor/content-library/ContentLibraryClient.tsx:115 → app/dashboard/tutor/sessions/[id]/live/LiveSessionDashboard.tsx:224 → POST /api/v1/homework → no handler found | route registration and HTTP method | unresolved |

## Not known from the source

- Business purpose and rules: the source shows what the code touches, not why.
- Authorization: middleware, guards and server-action checks are not modelled.
- Request and response shapes the source does not declare as models.
- Runtime behaviour: which branches run, feature flags, environment configuration.
