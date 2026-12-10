<!-- produced by repolens 0.3.0 caa2bc821d20 source 8cf541b77cd0 extras sqlglot,tree-sitter -->
# Feature group: assessment-levels

A feature group is a route area named by its first path segment, not a business feature. Rename it and write its purpose; the facts below are what the source shows.

> The analysis was incomplete, so this page may miss evidence. See index.md.

```mermaid
mindmap
  root(("assessment-levels"))
    m1["API"]
      m2["GET /api/v1/assessment-levels"]
      m3["GET /api/v1/assessment-levels/#123;id#125;"]
      m4["POST /api/v1/assessment-levels/#123;id#125;/lessons"]
      m5["PATCH /api/v1/assessment-levels/#123;id#125;"]
      m6["POST /api/v1/assessment-levels"]
      m7["GET /api/v1/assessment-levels/#123;id#125;/lessons"]
    m8["Code: router"]
      m9["app/api/v1/assessment-levels/#91;id#93;/lessons/route.ts"]
      m10["app/api/v1/assessment-levels/#91;id#93;/route.ts"]
      m11["app/api/v1/assessment-levels/route.ts"]
    m12["Code: service"]
      m13["lib/audit.ts"]
      m14["lib/exercises.ts"]
    m15["Code: model"]
      m16["prisma/migrations/20260412232000_baseline_existing_schema/migration.sql"]
      m17["prisma/migrations/20260412232500_remove_legacy_unmanaged_tables/migration.sql"]
      m18["prisma/migrations/20260413011500_restore_assessment_and_admin_logs/migration.sql"]
      m19["prisma/migrations/20261201020000_centre_curriculum_timezone_decimal_amounts/migr"]
      m20["prisma/migrations/20261201060000_remove_legacy_level_exercises/migration.sql"]
      m21["prisma/migrations/20261209150000_skill_map/migration.sql"]
      m22["prisma/schema.prisma"]
    m23["Code: frontend"]
      m24["app/admin/assessments/AssessmentAdminClient.tsx"]
    m25["Stores"]
      m26["AssessmentAge (PostgreSQL table)"]
      m27["AgeAssessmentLesson (PostgreSQL table)"]
      m28["AuditEvent (PostgreSQL table)"]
      m29["Exercise (PostgreSQL table)"]
    m30["Gaps"]
      m31["API_HANDLER_WITHOUT_STATIC_CALLER app/api/v1/assessment-levels/#91;id#93;/lessons/rout"]
      m32["API_HANDLER_WITHOUT_STATIC_CALLER app/api/v1/assessment-levels/#91;id#93;/lessons/rout"]
      m33["API_HANDLER_WITHOUT_STATIC_CALLER app/api/v1/assessment-levels/route.ts"]
```

## Endpoints

| Method | Path | Handler | Callers | Stores | Resolution |
|---|---|---|---|---|---|
| GET | `/api/v1/assessment-levels` | app/api/v1/assessment-levels/route.ts:11 | none found | AssessmentAge | exact |
| GET | `/api/v1/assessment-levels/{id}` | app/api/v1/assessment-levels/[id]/route.ts:11 | none found | AssessmentAge | exact |
| POST | `/api/v1/assessment-levels/{id}/lessons` | app/api/v1/assessment-levels/[id]/lessons/route.ts:90 | none found | AgeAssessmentLesson, AssessmentAge, AuditEvent, Exercise | exact |
| PATCH | `/api/v1/assessment-levels/{id}` | app/api/v1/assessment-levels/[id]/route.ts:102 | app/admin/assessments/AssessmentAdminClient.tsx:82 | AssessmentAge, AuditEvent | exact |
| POST | `/api/v1/assessment-levels` | app/api/v1/assessment-levels/route.ts:114 | none found | AssessmentAge, AuditEvent | exact |
| GET | `/api/v1/assessment-levels/{id}/lessons` | app/api/v1/assessment-levels/[id]/lessons/route.ts:29 | none found | AgeAssessmentLesson, AssessmentAge | exact |

## Pages

None found.

## Files by layer

| File | Layer |
|---|---|
| app/admin/assessments/AssessmentAdminClient.tsx | frontend |
| app/api/v1/assessment-levels/[id]/lessons/route.ts | router |
| app/api/v1/assessment-levels/[id]/route.ts | router |
| app/api/v1/assessment-levels/route.ts | router |
| lib/audit.ts | service |
| lib/exercises.ts | service |
| prisma/migrations/20260412232000_baseline_existing_schema/migration.sql | model |
| prisma/migrations/20260412232500_remove_legacy_unmanaged_tables/migration.sql | model |
| prisma/migrations/20260413011500_restore_assessment_and_admin_logs/migration.sql | model |
| prisma/migrations/20261201020000_centre_curriculum_timezone_decimal_amounts/migration.sql | model |
| prisma/migrations/20261201060000_remove_legacy_level_exercises/migration.sql | model |
| prisma/migrations/20261209150000_skill_map/migration.sql | model |
| prisma/schema.prisma | model |

## Gaps

| Code | Severity | Evidence | Message |
|---|---|---|---|
| API_HANDLER_WITHOUT_STATIC_CALLER | info | app/api/v1/assessment-levels/[id]/lessons/route.ts | No static frontend caller was found for GET /api/v1/assessment-levels/{dynamic}/lessons. |
| API_HANDLER_WITHOUT_STATIC_CALLER | info | app/api/v1/assessment-levels/[id]/lessons/route.ts | No static frontend caller was found for POST /api/v1/assessment-levels/{dynamic}/lessons. |
| API_HANDLER_WITHOUT_STATIC_CALLER | info | app/api/v1/assessment-levels/route.ts | No static frontend caller was found for POST /api/v1/assessment-levels. |

## Debugging plan

These are static trace candidates. Repository Lens adds no logger, span, dependency or build hook to the application.

Start with `repolens analyze --query assessment-levels`. If you add runtime telemetry, carry one trace or request id across the client, handler and store boundaries; record route templates, status, duration and error class, and exclude bodies, authorization headers, cookies and secrets.

| Request | Direction | Static chain | First check | Resolution |
|---|---|---|---|---|
| `GET /api/v1/assessment-levels` | feature endpoint | no static caller found → GET /api/v1/assessment-levels → app/api/v1/assessment-levels/route.ts:11 → AssessmentAge | the client and handler locations, then each store boundary | exact |
| `GET /api/v1/assessment-levels/{id}` | feature endpoint | no static caller found → GET /api/v1/assessment-levels/{id} → app/api/v1/assessment-levels/[id]/route.ts:11 → AssessmentAge | the client and handler locations, then each store boundary | exact |
| `POST /api/v1/assessment-levels/{id}/lessons` | feature endpoint | no static caller found → POST /api/v1/assessment-levels/{id}/lessons → app/api/v1/assessment-levels/[id]/lessons/route.ts:90 → AgeAssessmentLesson → AssessmentAge → AuditEvent → Exercise | the client and handler locations, then each store boundary | exact |
| `PATCH /api/v1/assessment-levels/{id}` | feature endpoint | app/admin/assessments/AssessmentAdminClient.tsx:82 → PATCH /api/v1/assessment-levels/{id} → app/api/v1/assessment-levels/[id]/route.ts:102 → AssessmentAge → AuditEvent | the client and handler locations, then each store boundary | exact |
| `POST /api/v1/assessment-levels` | feature endpoint | no static caller found → POST /api/v1/assessment-levels → app/api/v1/assessment-levels/route.ts:114 → AssessmentAge → AuditEvent | the client and handler locations, then each store boundary | exact |
| `GET /api/v1/assessment-levels/{id}/lessons` | feature endpoint | no static caller found → GET /api/v1/assessment-levels/{id}/lessons → app/api/v1/assessment-levels/[id]/lessons/route.ts:29 → AgeAssessmentLesson → AssessmentAge | the client and handler locations, then each store boundary | exact |

## Not known from the source

- Business purpose and rules: the source shows what the code touches, not why.
- Authorization: middleware, guards and server-action checks are not modelled.
- Request and response shapes the source does not declare as models.
- Runtime behaviour: which branches run, feature flags, environment configuration.
