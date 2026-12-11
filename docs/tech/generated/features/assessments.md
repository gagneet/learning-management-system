<!-- produced by repolens 0.3.0 caa2bc821d20 source 8cf541b77cd0 extras sqlglot,tree-sitter -->
# Feature group: assessments

A feature group is a route area named by its first path segment, not a business feature. Rename it and write its purpose; the facts below are what the source shows.

> The analysis was incomplete, so this page may miss evidence. See index.md.

```mermaid
mindmap
  root(("assessments"))
    m1["API"]
      m2["POST /api/v1/assessments"]
      m3["GET /api/v1/assessments"]
    m4["Code: router"]
      m5["app/api/v1/assessments/route.ts"]
    m6["Code: service"]
      m7["lib/audit.ts"]
      m8["lib/tutor-student-access.ts"]
    m9["Code: model"]
      m10["prisma/migrations/20260412232000_baseline_existing_schema/migration.sql"]
      m11["prisma/migrations/20261201020000_centre_curriculum_timezone_decimal_amounts/migr"]
      m12["prisma/migrations/20261201060000_remove_legacy_level_exercises/migration.sql"]
      m13["prisma/migrations/20261201150000_spelling_age/migration.sql"]
      m14["prisma/migrations/20261210100000_people_management/migration.sql"]
      m15["prisma/migrations/20261214090000_forgot_password/migration.sql"]
      m16["prisma/schema.prisma"]
    m17["Code: frontend"]
      m18["components/dashboard/tutor/AssessmentWizard.tsx"]
    m19["Stores"]
      m20["User (PostgreSQL table)"]
      m21["AuditEvent (PostgreSQL table)"]
      m22["Course (PostgreSQL table)"]
      m23["SubjectAssessment (PostgreSQL table)"]
      m24["AcademicProfileLog (PostgreSQL table)"]
      m25["Center (PostgreSQL table)"]
    m26["Gaps"]
      m27["API_HANDLER_WITHOUT_STATIC_CALLER app/api/v1/assessments/route.ts"]
```

## Endpoints

| Method | Path | Handler | Callers | Stores | Resolution |
|---|---|---|---|---|---|
| POST | `/api/v1/assessments` | app/api/v1/assessments/route.ts:14 | components/dashboard/tutor/AssessmentWizard.tsx:41 | AcademicProfileLog, AuditEvent, Center, Course, SubjectAssessment, User | exact |
| GET | `/api/v1/assessments` | app/api/v1/assessments/route.ts:143 | none found | Center, SubjectAssessment, User | exact |

## Pages

None found.

## Files by layer

| File | Layer |
|---|---|
| app/api/v1/assessments/route.ts | router |
| components/dashboard/tutor/AssessmentWizard.tsx | frontend |
| lib/audit.ts | service |
| lib/tutor-student-access.ts | service |
| prisma/migrations/20260412232000_baseline_existing_schema/migration.sql | model |
| prisma/migrations/20261201020000_centre_curriculum_timezone_decimal_amounts/migration.sql | model |
| prisma/migrations/20261201060000_remove_legacy_level_exercises/migration.sql | model |
| prisma/migrations/20261201150000_spelling_age/migration.sql | model |
| prisma/migrations/20261210100000_people_management/migration.sql | model |
| prisma/migrations/20261214090000_forgot_password/migration.sql | model |
| prisma/schema.prisma | model |

## Gaps

| Code | Severity | Evidence | Message |
|---|---|---|---|
| API_HANDLER_WITHOUT_STATIC_CALLER | info | app/api/v1/assessments/route.ts | No static frontend caller was found for GET /api/v1/assessments. |

## Debugging plan

These are static trace candidates. Repository Lens adds no logger, span, dependency or build hook to the application.

Start with `repolens analyze --query assessments`. If you add runtime telemetry, carry one trace or request id across the client, handler and store boundaries; record route templates, status, duration and error class, and exclude bodies, authorization headers, cookies and secrets.

| Request | Direction | Static chain | First check | Resolution |
|---|---|---|---|---|
| `POST /api/v1/assessments` | feature endpoint | components/dashboard/tutor/AssessmentWizard.tsx:41 → POST /api/v1/assessments → app/api/v1/assessments/route.ts:14 → AcademicProfileLog → AuditEvent → Center → Course → SubjectAssessment → User | the client and handler locations, then each store boundary | exact |
| `GET /api/v1/assessments` | feature endpoint | no static caller found → GET /api/v1/assessments → app/api/v1/assessments/route.ts:143 → Center → SubjectAssessment → User | the client and handler locations, then each store boundary | exact |

## Not known from the source

- Business purpose and rules: the source shows what the code touches, not why.
- Authorization: middleware, guards and server-action checks are not modelled.
- Request and response shapes the source does not declare as models.
- Runtime behaviour: which branches run, feature flags, environment configuration.
