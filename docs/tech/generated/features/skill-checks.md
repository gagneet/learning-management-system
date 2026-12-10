<!-- produced by repolens 0.3.0 caa2bc821d20 source 8cf541b77cd0 extras sqlglot,tree-sitter -->
# Feature group: skill-checks

A feature group is a route area named by its first path segment, not a business feature. Rename it and write its purpose; the facts below are what the source shows.

> The analysis was incomplete, so this page may miss evidence. See index.md.

```mermaid
mindmap
  root(("skill-checks"))
    m1["API"]
      m2["POST /api/v1/skill-checks"]
    m3["Code: router"]
      m4["app/api/v1/skill-checks/route.ts"]
    m5["Code: service"]
      m6["lib/audit.ts"]
      m7["lib/curriculum/check-results.ts"]
      m8["lib/tutor-student-access.ts"]
    m9["Code: model"]
      m10["prisma/migrations/20260412232000_baseline_existing_schema/migration.sql"]
      m11["prisma/migrations/20260412232500_remove_legacy_unmanaged_tables/migration.sql"]
      m12["prisma/migrations/20260413011500_restore_assessment_and_admin_logs/migration.sql"]
      m13["prisma/migrations/20261209160000_skill_checks/migration.sql"]
      m14["prisma/migrations/20261210100000_people_management/migration.sql"]
      m15["prisma/migrations/20261214090000_forgot_password/migration.sql"]
      m16["prisma/schema.prisma"]
    m17["Code: frontend"]
      m18["app/dashboard/tutor/students/#91;studentId#93;/checks/ListenInForm.tsx"]
      m19["app/dashboard/tutor/students/#91;studentId#93;/checks/StartingPointForm.tsx"]
    m20["Stores"]
      m21["StudentAgeAssessment (PostgreSQL table)"]
      m22["AssessmentAge (PostgreSQL table)"]
      m23["AgeAssessmentHistory (PostgreSQL table)"]
      m24["User (PostgreSQL table)"]
      m25["SkillCheckResult (PostgreSQL table)"]
      m26["AuditEvent (PostgreSQL table)"]
```

## Endpoints

| Method | Path | Handler | Callers | Stores | Resolution |
|---|---|---|---|---|---|
| POST | `/api/v1/skill-checks` | app/api/v1/skill-checks/route.ts:22 | app/dashboard/tutor/students/[studentId]/checks/ListenInForm.tsx:25, app/dashboard/tutor/students/[studentId]/checks/StartingPointForm.tsx:43 | AgeAssessmentHistory, AssessmentAge, AuditEvent, SkillCheckResult, StudentAgeAssessment, User | exact |

## Pages

None found.

## Files by layer

| File | Layer |
|---|---|
| app/api/v1/skill-checks/route.ts | router |
| app/dashboard/tutor/students/[studentId]/checks/ListenInForm.tsx | frontend |
| app/dashboard/tutor/students/[studentId]/checks/StartingPointForm.tsx | frontend |
| lib/audit.ts | service |
| lib/curriculum/check-results.ts | service |
| lib/tutor-student-access.ts | service |
| prisma/migrations/20260412232000_baseline_existing_schema/migration.sql | model |
| prisma/migrations/20260412232500_remove_legacy_unmanaged_tables/migration.sql | model |
| prisma/migrations/20260413011500_restore_assessment_and_admin_logs/migration.sql | model |
| prisma/migrations/20261209160000_skill_checks/migration.sql | model |
| prisma/migrations/20261210100000_people_management/migration.sql | model |
| prisma/migrations/20261214090000_forgot_password/migration.sql | model |
| prisma/schema.prisma | model |

## Gaps

No diagnostics in this group's files or endpoints.

## Debugging plan

These are static trace candidates. Repository Lens adds no logger, span, dependency or build hook to the application.

Start with `repolens analyze --query skill-checks`. If you add runtime telemetry, carry one trace or request id across the client, handler and store boundaries; record route templates, status, duration and error class, and exclude bodies, authorization headers, cookies and secrets.

| Request | Direction | Static chain | First check | Resolution |
|---|---|---|---|---|
| `POST /api/v1/skill-checks` | feature endpoint | app/dashboard/tutor/students/[studentId]/checks/ListenInForm.tsx:25 → app/dashboard/tutor/students/[studentId]/checks/StartingPointForm.tsx:43 → POST /api/v1/skill-checks → app/api/v1/skill-checks/route.ts:22 → AgeAssessmentHistory → AssessmentAge → AuditEvent → SkillCheckResult → StudentAgeAssessment → User | the client and handler locations, then each store boundary | exact |

## Not known from the source

- Business purpose and rules: the source shows what the code touches, not why.
- Authorization: middleware, guards and server-action checks are not modelled.
- Request and response shapes the source does not declare as models.
- Runtime behaviour: which branches run, feature flags, environment configuration.
