<!-- produced by repolens 0.3.0 caa2bc821d20 source 8cf541b77cd0 extras sqlglot,tree-sitter -->
# Feature group: students

A feature group is a route area named by its first path segment, not a business feature. Rename it and write its purpose; the facts below are what the source shows.

> The analysis was incomplete, so this page may miss evidence. See index.md.

```mermaid
mindmap
  root(("students"))
    m1["API"]
      m2["PATCH /api/v1/students/#123;id#125;/assessments"]
      m3["GET /api/v1/students/#123;id#125;/assessments"]
      m4["POST /api/v1/students/#123;id#125;/assessments"]
      m5["GET /api/v1/students/#123;id#125;/next-content"]
    m6["Code: router"]
      m7["app/api/v1/students/#91;id#93;/assessments/route.ts"]
      m8["app/api/v1/students/#91;id#93;/next-content/route.ts"]
    m9["Code: service"]
      m10["lib/audit.ts"]
      m11["lib/tutor-student-access.ts"]
    m12["Code: model"]
      m13["prisma/migrations/20260412232000_baseline_existing_schema/migration.sql"]
      m14["prisma/migrations/20261201020000_centre_curriculum_timezone_decimal_amounts/migr"]
      m15["prisma/migrations/20261201060000_remove_legacy_level_exercises/migration.sql"]
      m16["prisma/migrations/20261201150000_spelling_age/migration.sql"]
      m17["prisma/migrations/20261208170000_attempt_first_try/migration.sql"]
      m18["prisma/migrations/20261209160000_skill_checks/migration.sql"]
      m19["prisma/migrations/20261210100000_people_management/migration.sql"]
      m20["prisma/migrations/20261214090000_forgot_password/migration.sql"]
      m21["prisma/schema.prisma"]
    m22["Stores"]
      m23["User (PostgreSQL table)"]
      m24["SubjectAssessment (PostgreSQL table)"]
      m25["AcademicProfileLog (PostgreSQL table)"]
      m26["AuditEvent (PostgreSQL table)"]
      m27["Center (PostgreSQL table)"]
      m28["Course (PostgreSQL table)"]
      m29["ExerciseAttempt (PostgreSQL table)"]
      m30["ContentUnit (PostgreSQL table)"]
    m31["Gaps"]
      m32["API_HANDLER_WITHOUT_STATIC_CALLER app/api/v1/students/#91;id#93;/assessments/route.ts"]
      m33["API_HANDLER_WITHOUT_STATIC_CALLER app/api/v1/students/#91;id#93;/assessments/route.ts"]
      m34["API_HANDLER_WITHOUT_STATIC_CALLER app/api/v1/students/#91;id#93;/assessments/route.ts"]
      m35["API_HANDLER_WITHOUT_STATIC_CALLER app/api/v1/students/#91;id#93;/next-content/route.ts"]
```

## Endpoints

| Method | Path | Handler | Callers | Stores | Resolution |
|---|---|---|---|---|---|
| PATCH | `/api/v1/students/{id}/assessments` | app/api/v1/students/[id]/assessments/route.ts:255 | none found | AcademicProfileLog, AuditEvent, Center, Course, SubjectAssessment, User | exact |
| GET | `/api/v1/students/{id}/assessments` | app/api/v1/students/[id]/assessments/route.ts:14 | none found | Center, SubjectAssessment, User | exact |
| POST | `/api/v1/students/{id}/assessments` | app/api/v1/students/[id]/assessments/route.ts:108 | none found | AcademicProfileLog, AuditEvent, Center, Course, SubjectAssessment, User | exact |
| GET | `/api/v1/students/{id}/next-content` | app/api/v1/students/[id]/next-content/route.ts:6 | none found | ContentUnit, ExerciseAttempt, SubjectAssessment, User | exact |

## Pages

None found.

## Files by layer

| File | Layer |
|---|---|
| app/api/v1/students/[id]/assessments/route.ts | router |
| app/api/v1/students/[id]/next-content/route.ts | router |
| lib/audit.ts | service |
| lib/tutor-student-access.ts | service |
| prisma/migrations/20260412232000_baseline_existing_schema/migration.sql | model |
| prisma/migrations/20261201020000_centre_curriculum_timezone_decimal_amounts/migration.sql | model |
| prisma/migrations/20261201060000_remove_legacy_level_exercises/migration.sql | model |
| prisma/migrations/20261201150000_spelling_age/migration.sql | model |
| prisma/migrations/20261208170000_attempt_first_try/migration.sql | model |
| prisma/migrations/20261209160000_skill_checks/migration.sql | model |
| prisma/migrations/20261210100000_people_management/migration.sql | model |
| prisma/migrations/20261214090000_forgot_password/migration.sql | model |
| prisma/schema.prisma | model |

## Gaps

| Code | Severity | Evidence | Message |
|---|---|---|---|
| API_HANDLER_WITHOUT_STATIC_CALLER | info | app/api/v1/students/[id]/assessments/route.ts | No static frontend caller was found for GET /api/v1/students/{dynamic}/assessments. |
| API_HANDLER_WITHOUT_STATIC_CALLER | info | app/api/v1/students/[id]/assessments/route.ts | No static frontend caller was found for PATCH /api/v1/students/{dynamic}/assessments. |
| API_HANDLER_WITHOUT_STATIC_CALLER | info | app/api/v1/students/[id]/assessments/route.ts | No static frontend caller was found for POST /api/v1/students/{dynamic}/assessments. |
| API_HANDLER_WITHOUT_STATIC_CALLER | info | app/api/v1/students/[id]/next-content/route.ts | No static frontend caller was found for GET /api/v1/students/{dynamic}/next-content. |

## Debugging plan

These are static trace candidates. Repository Lens adds no logger, span, dependency or build hook to the application.

Start with `repolens analyze --query students`. If you add runtime telemetry, carry one trace or request id across the client, handler and store boundaries; record route templates, status, duration and error class, and exclude bodies, authorization headers, cookies and secrets.

| Request | Direction | Static chain | First check | Resolution |
|---|---|---|---|---|
| `PATCH /api/v1/students/{id}/assessments` | feature endpoint | no static caller found → PATCH /api/v1/students/{id}/assessments → app/api/v1/students/[id]/assessments/route.ts:255 → AcademicProfileLog → AuditEvent → Center → Course → SubjectAssessment → User | the client and handler locations, then each store boundary | exact |
| `GET /api/v1/students/{id}/assessments` | feature endpoint | no static caller found → GET /api/v1/students/{id}/assessments → app/api/v1/students/[id]/assessments/route.ts:14 → Center → SubjectAssessment → User | the client and handler locations, then each store boundary | exact |
| `POST /api/v1/students/{id}/assessments` | feature endpoint | no static caller found → POST /api/v1/students/{id}/assessments → app/api/v1/students/[id]/assessments/route.ts:108 → AcademicProfileLog → AuditEvent → Center → Course → SubjectAssessment → User | the client and handler locations, then each store boundary | exact |
| `GET /api/v1/students/{id}/next-content` | feature endpoint | no static caller found → GET /api/v1/students/{id}/next-content → app/api/v1/students/[id]/next-content/route.ts:6 → ContentUnit → ExerciseAttempt → SubjectAssessment → User | the client and handler locations, then each store boundary | exact |

## Not known from the source

- Business purpose and rules: the source shows what the code touches, not why.
- Authorization: middleware, guards and server-action checks are not modelled.
- Request and response shapes the source does not declare as models.
- Runtime behaviour: which branches run, feature flags, environment configuration.
