<!-- produced by repolens 0.3.0 caa2bc821d20 source 8cf541b77cd0 extras sqlglot,tree-sitter -->
# Feature group: student-traits

A feature group is a route area named by its first path segment, not a business feature. Rename it and write its purpose; the facts below are what the source shows.

> The analysis was incomplete, so this page may miss evidence. See index.md.

```mermaid
mindmap
  root(("student-traits"))
    m1["API"]
      m2["POST /api/v1/student-traits"]
      m3["GET /api/v1/student-traits"]
    m4["Code: router"]
      m5["app/api/v1/student-traits/route.ts"]
    m6["Code: service"]
      m7["lib/audit.ts"]
      m8["lib/request-cache.ts"]
      m9["lib/tutor-student-access.ts"]
    m10["Code: model"]
      m11["prisma/migrations/20260412232000_baseline_existing_schema/migration.sql"]
      m12["prisma/migrations/20261201020000_centre_curriculum_timezone_decimal_amounts/migr"]
      m13["prisma/migrations/20261210100000_people_management/migration.sql"]
      m14["prisma/migrations/20261214090000_forgot_password/migration.sql"]
      m15["prisma/schema.prisma"]
    m16["Code: frontend"]
      m17["app/dashboard/tutor/students/#91;studentId#93;/StudentProfileClient.tsx"]
    m18["Stores"]
      m19["Center (PostgreSQL table)"]
      m20["User (PostgreSQL table)"]
      m21["Course (PostgreSQL table)"]
      m22["StudentStrengthWeakness (PostgreSQL table)"]
      m23["AuditEvent (PostgreSQL table)"]
    m24["Gaps"]
      m25["API_HANDLER_WITHOUT_STATIC_CALLER app/api/v1/student-traits/route.ts"]
      m26["DYNAMIC_HTTP_REQUEST app/dashboard/tutor/students/#91;studentId#93;/StudentProfileClie"]
```

## Endpoints

| Method | Path | Handler | Callers | Stores | Resolution |
|---|---|---|---|---|---|
| POST | `/api/v1/student-traits` | app/api/v1/student-traits/route.ts:14 | app/dashboard/tutor/students/[studentId]/StudentProfileClient.tsx:367 | AuditEvent, Center, Course, StudentStrengthWeakness, User | exact |
| GET | `/api/v1/student-traits` | app/api/v1/student-traits/route.ts:89 | none found | Center, StudentStrengthWeakness, User | exact |

## Pages

None found.

## Files by layer

| File | Layer |
|---|---|
| app/api/v1/student-traits/route.ts | router |
| app/dashboard/tutor/students/[studentId]/StudentProfileClient.tsx | frontend |
| lib/audit.ts | service |
| lib/request-cache.ts | service |
| lib/tutor-student-access.ts | service |
| prisma/migrations/20260412232000_baseline_existing_schema/migration.sql | model |
| prisma/migrations/20261201020000_centre_curriculum_timezone_decimal_amounts/migration.sql | model |
| prisma/migrations/20261210100000_people_management/migration.sql | model |
| prisma/migrations/20261214090000_forgot_password/migration.sql | model |
| prisma/schema.prisma | model |

## Gaps

| Code | Severity | Evidence | Message |
|---|---|---|---|
| API_HANDLER_WITHOUT_STATIC_CALLER | info | app/api/v1/student-traits/route.ts | No static frontend caller was found for GET /api/v1/student-traits. |
| DYNAMIC_HTTP_REQUEST | info | app/dashboard/tutor/students/[studentId]/StudentProfileClient.tsx:1012 | HTTP URL or method requires runtime values. |

## Debugging plan

These are static trace candidates. Repository Lens adds no logger, span, dependency or build hook to the application.

Start with `repolens analyze --query student-traits`. If you add runtime telemetry, carry one trace or request id across the client, handler and store boundaries; record route templates, status, duration and error class, and exclude bodies, authorization headers, cookies and secrets.

| Request | Direction | Static chain | First check | Resolution |
|---|---|---|---|---|
| `POST /api/v1/student-traits` | feature endpoint | app/dashboard/tutor/students/[studentId]/StudentProfileClient.tsx:367 → POST /api/v1/student-traits → app/api/v1/student-traits/route.ts:14 → AuditEvent → Center → Course → StudentStrengthWeakness → User | the client and handler locations, then each store boundary | exact |
| `GET /api/v1/student-traits` | feature endpoint | no static caller found → GET /api/v1/student-traits → app/api/v1/student-traits/route.ts:89 → Center → StudentStrengthWeakness → User | the client and handler locations, then each store boundary | exact |

## Not known from the source

- Business purpose and rules: the source shows what the code touches, not why.
- Authorization: middleware, guards and server-action checks are not modelled.
- Request and response shapes the source does not declare as models.
- Runtime behaviour: which branches run, feature flags, environment configuration.
