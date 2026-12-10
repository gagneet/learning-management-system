<!-- produced by repolens 0.3.0 caa2bc821d20 source 8cf541b77cd0 extras sqlglot,tree-sitter -->
# Feature group: assessment-grid

A feature group is a route area named by its first path segment, not a business feature. Rename it and write its purpose; the facts below are what the source shows.

> The analysis was incomplete, so this page may miss evidence. See index.md.

```mermaid
mindmap
  root(("assessment-grid"))
    m1["API"]
      m2["GET /api/v1/assessment-grid"]
    m3["Code: router"]
      m4["app/api/v1/assessment-grid/route.ts"]
    m5["Code: model"]
      m6["prisma/migrations/20260412232000_baseline_existing_schema/migration.sql"]
      m7["prisma/migrations/20260412232500_remove_legacy_unmanaged_tables/migration.sql"]
      m8["prisma/migrations/20260413011500_restore_assessment_and_admin_logs/migration.sql"]
      m9["prisma/migrations/20261201030000_tutoring_group_size/migration.sql"]
      m10["prisma/migrations/20261210100000_people_management/migration.sql"]
      m11["prisma/migrations/20261214090000_forgot_password/migration.sql"]
      m12["prisma/schema.prisma"]
    m13["Stores"]
      m14["ClassCohort (PostgreSQL table)"]
      m15["User (PostgreSQL table)"]
      m16["StudentAgeAssessment (PostgreSQL table)"]
    m17["Gaps"]
      m18["API_HANDLER_WITHOUT_STATIC_CALLER app/api/v1/assessment-grid/route.ts"]
```

## Endpoints

| Method | Path | Handler | Callers | Stores | Resolution |
|---|---|---|---|---|---|
| GET | `/api/v1/assessment-grid` | app/api/v1/assessment-grid/route.ts:67 | none found | ClassCohort, StudentAgeAssessment, User | exact |

## Pages

None found.

## Files by layer

| File | Layer |
|---|---|
| app/api/v1/assessment-grid/route.ts | router |
| prisma/migrations/20260412232000_baseline_existing_schema/migration.sql | model |
| prisma/migrations/20260412232500_remove_legacy_unmanaged_tables/migration.sql | model |
| prisma/migrations/20260413011500_restore_assessment_and_admin_logs/migration.sql | model |
| prisma/migrations/20261201030000_tutoring_group_size/migration.sql | model |
| prisma/migrations/20261210100000_people_management/migration.sql | model |
| prisma/migrations/20261214090000_forgot_password/migration.sql | model |
| prisma/schema.prisma | model |

## Gaps

| Code | Severity | Evidence | Message |
|---|---|---|---|
| API_HANDLER_WITHOUT_STATIC_CALLER | info | app/api/v1/assessment-grid/route.ts | No static frontend caller was found for GET /api/v1/assessment-grid. |

## Debugging plan

These are static trace candidates. Repository Lens adds no logger, span, dependency or build hook to the application.

Start with `repolens analyze --query assessment-grid`. If you add runtime telemetry, carry one trace or request id across the client, handler and store boundaries; record route templates, status, duration and error class, and exclude bodies, authorization headers, cookies and secrets.

| Request | Direction | Static chain | First check | Resolution |
|---|---|---|---|---|
| `GET /api/v1/assessment-grid` | feature endpoint | no static caller found → GET /api/v1/assessment-grid → app/api/v1/assessment-grid/route.ts:67 → ClassCohort → StudentAgeAssessment → User | the client and handler locations, then each store boundary | exact |

## Not known from the source

- Business purpose and rules: the source shows what the code touches, not why.
- Authorization: middleware, guards and server-action checks are not modelled.
- Request and response shapes the source does not declare as models.
- Runtime behaviour: which branches run, feature flags, environment configuration.
