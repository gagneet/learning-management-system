<!-- produced by repolens 0.3.0 caa2bc821d20 source 8cf541b77cd0 extras sqlglot,tree-sitter -->
# Feature group: skill-steps

A feature group is a route area named by its first path segment, not a business feature. Rename it and write its purpose; the facts below are what the source shows.

> The analysis was incomplete, so this page may miss evidence. See index.md.

```mermaid
mindmap
  root(("skill-steps"))
    m1["API"]
      m2["PATCH /api/v1/skill-steps/#123;code#125;"]
    m3["Code: router"]
      m4["app/api/v1/skill-steps/#91;code#93;/route.ts"]
    m5["Code: service"]
      m6["lib/audit.ts"]
    m7["Code: model"]
      m8["prisma/migrations/20260412232000_baseline_existing_schema/migration.sql"]
      m9["prisma/migrations/20260412232500_remove_legacy_unmanaged_tables/migration.sql"]
      m10["prisma/migrations/20260413011500_restore_assessment_and_admin_logs/migration.sql"]
      m11["prisma/migrations/20261201020000_centre_curriculum_timezone_decimal_amounts/migr"]
      m12["prisma/migrations/20261201060000_remove_legacy_level_exercises/migration.sql"]
      m13["prisma/migrations/20261209150000_skill_map/migration.sql"]
      m14["prisma/schema.prisma"]
    m15["Code: frontend"]
      m16["app/admin/skill-map/StepEditor.tsx"]
    m17["Stores"]
      m18["SkillStep (PostgreSQL table)"]
      m19["AgeAssessmentLesson (PostgreSQL table)"]
      m20["AuditEvent (PostgreSQL table)"]
```

## Endpoints

| Method | Path | Handler | Callers | Stores | Resolution |
|---|---|---|---|---|---|
| PATCH | `/api/v1/skill-steps/{code}` | app/api/v1/skill-steps/[code]/route.ts:22 | app/admin/skill-map/StepEditor.tsx:21 | AgeAssessmentLesson, AuditEvent, SkillStep | exact |

## Pages

None found.

## Files by layer

| File | Layer |
|---|---|
| app/admin/skill-map/StepEditor.tsx | frontend |
| app/api/v1/skill-steps/[code]/route.ts | router |
| lib/audit.ts | service |
| prisma/migrations/20260412232000_baseline_existing_schema/migration.sql | model |
| prisma/migrations/20260412232500_remove_legacy_unmanaged_tables/migration.sql | model |
| prisma/migrations/20260413011500_restore_assessment_and_admin_logs/migration.sql | model |
| prisma/migrations/20261201020000_centre_curriculum_timezone_decimal_amounts/migration.sql | model |
| prisma/migrations/20261201060000_remove_legacy_level_exercises/migration.sql | model |
| prisma/migrations/20261209150000_skill_map/migration.sql | model |
| prisma/schema.prisma | model |

## Gaps

No diagnostics in this group's files or endpoints.

## Debugging plan

These are static trace candidates. Repository Lens adds no logger, span, dependency or build hook to the application.

Start with `repolens analyze --query skill-steps`. If you add runtime telemetry, carry one trace or request id across the client, handler and store boundaries; record route templates, status, duration and error class, and exclude bodies, authorization headers, cookies and secrets.

| Request | Direction | Static chain | First check | Resolution |
|---|---|---|---|---|
| `PATCH /api/v1/skill-steps/{code}` | feature endpoint | app/admin/skill-map/StepEditor.tsx:21 → PATCH /api/v1/skill-steps/{code} → app/api/v1/skill-steps/[code]/route.ts:22 → AgeAssessmentLesson → AuditEvent → SkillStep | the client and handler locations, then each store boundary | exact |

## Not known from the source

- Business purpose and rules: the source shows what the code touches, not why.
- Authorization: middleware, guards and server-action checks are not modelled.
- Request and response shapes the source does not declare as models.
- Runtime behaviour: which branches run, feature flags, environment configuration.
