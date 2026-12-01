<!-- produced by repolens 0.3.0 caa2bc821d20 source 8cf541b77cd0 extras sqlglot,tree-sitter -->
# Feature group: assessment-export

A feature group is a route area named by its first path segment, not a business feature. Rename it and write its purpose; the facts below are what the source shows.

> The analysis was incomplete, so this page may miss evidence. See index.md.

```mermaid
mindmap
  root(("assessment-export"))
    m1["API"]
      m2["GET /api/v1/assessment-export"]
    m3["Code: router"]
      m4["app/api/v1/assessment-export/route.ts"]
    m5["Code: model"]
      m6["prisma/migrations/20260412232500_remove_legacy_unmanaged_tables/migration.sql"]
      m7["prisma/migrations/20260413011500_restore_assessment_and_admin_logs/migration.sql"]
      m8["prisma/schema.prisma"]
    m9["Code: frontend"]
      m10["app/dashboard/supervisor/assessment-kpis/AssessmentKPIClient.tsx"]
    m11["Stores"]
      m12["StudentAgeAssessment (PostgreSQL table)"]
```

## Endpoints

| Method | Path | Handler | Callers | Stores | Resolution |
|---|---|---|---|---|---|
| GET | `/api/v1/assessment-export` | app/api/v1/assessment-export/route.ts:8 | app/dashboard/supervisor/assessment-kpis/AssessmentKPIClient.tsx:371 | StudentAgeAssessment | exact |

## Pages

None found.

## Files by layer

| File | Layer |
|---|---|
| app/api/v1/assessment-export/route.ts | router |
| app/dashboard/supervisor/assessment-kpis/AssessmentKPIClient.tsx | frontend |
| prisma/migrations/20260412232500_remove_legacy_unmanaged_tables/migration.sql | model |
| prisma/migrations/20260413011500_restore_assessment_and_admin_logs/migration.sql | model |
| prisma/schema.prisma | model |

## Gaps

No diagnostics in this group's files or endpoints.

## Debugging plan

These are static trace candidates. Repository Lens adds no logger, span, dependency or build hook to the application.

Start with `repolens analyze --query assessment-export`. If you add runtime telemetry, carry one trace or request id across the client, handler and store boundaries; record route templates, status, duration and error class, and exclude bodies, authorization headers, cookies and secrets.

| Request | Direction | Static chain | First check | Resolution |
|---|---|---|---|---|
| `GET /api/v1/assessment-export` | feature endpoint | app/dashboard/supervisor/assessment-kpis/AssessmentKPIClient.tsx:371 → GET /api/v1/assessment-export → app/api/v1/assessment-export/route.ts:8 → StudentAgeAssessment | the client and handler locations, then each store boundary | exact |

## Not known from the source

- Business purpose and rules: the source shows what the code touches, not why.
- Authorization: middleware, guards and server-action checks are not modelled.
- Request and response shapes the source does not declare as models.
- Runtime behaviour: which branches run, feature flags, environment configuration.
