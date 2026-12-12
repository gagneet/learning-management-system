<!-- produced by repolens 0.3.0 caa2bc821d20 source 8cf541b77cd0 extras sqlglot,tree-sitter -->
# Feature group: tutor-notes

A feature group is a route area named by its first path segment, not a business feature. Rename it and write its purpose; the facts below are what the source shows.

> The analysis was incomplete, so this page may miss evidence. See index.md.

```mermaid
mindmap
  root(("tutor-notes"))
    m1["API"]
      m2["POST /api/v1/tutor-notes"]
      m3["PATCH /api/v1/tutor-notes/#123;id#125;"]
      m4["GET /api/v1/tutor-notes/#123;id#125;"]
      m5["GET /api/v1/tutor-notes"]
      m6["DELETE /api/v1/tutor-notes/#123;id#125;"]
    m7["Code: router"]
      m8["app/api/v1/tutor-notes/#91;id#93;/route.ts"]
      m9["app/api/v1/tutor-notes/route.ts"]
    m10["Code: service"]
      m11["lib/audit.ts"]
      m12["lib/request-cache.ts"]
      m13["lib/tutor-student-access.ts"]
      m14["lib/tutoring/work-record.ts"]
    m15["Code: model"]
      m16["prisma/migrations/20260412232000_baseline_existing_schema/migration.sql"]
      m17["prisma/migrations/20261201020000_centre_curriculum_timezone_decimal_amounts/migr"]
      m18["prisma/migrations/20261201040000_work_record/migration.sql"]
      m19["prisma/migrations/20261208120000_enrollment_ended/migration.sql"]
      m20["prisma/migrations/20261208140000_session_wrap_up/migration.sql"]
      m21["prisma/migrations/20261210100000_people_management/migration.sql"]
      m22["prisma/migrations/20261214090000_forgot_password/migration.sql"]
      m23["prisma/schema.prisma"]
    m24["Code: frontend"]
      m25["app/dashboard/tutor/students/#91;studentId#93;/StudentProfileClient.tsx"]
      m26["app/dashboard/tutor/students/#91;studentId#93;/promote/PromoteStudentClient.tsx"]
    m27["Stores"]
      m28["Center (PostgreSQL table)"]
      m29["User (PostgreSQL table)"]
      m30["StudentSessionEnrollment (PostgreSQL table)"]
      m31["ActivityLog (PostgreSQL table)"]
      m32["Course (PostgreSQL table)"]
      m33["TutorNote (PostgreSQL table)"]
      m34["AuditEvent (PostgreSQL table)"]
    m35["Gaps"]
      m36["API_HANDLER_WITHOUT_STATIC_CALLER app/api/v1/tutor-notes/route.ts"]
      m37["DYNAMIC_HTTP_REQUEST app/dashboard/tutor/students/#91;studentId#93;/StudentProfileClie"]
```

## Endpoints

| Method | Path | Handler | Callers | Stores | Resolution |
|---|---|---|---|---|---|
| POST | `/api/v1/tutor-notes` | app/api/v1/tutor-notes/route.ts:150 | app/dashboard/tutor/students/[studentId]/StudentProfileClient.tsx:392, app/dashboard/tutor/students/[studentId]/promote/PromoteStudentClient.tsx:169 | ActivityLog, AuditEvent, Center, Course, StudentSessionEnrollment, TutorNote, User | exact |
| PATCH | `/api/v1/tutor-notes/{id}` | app/api/v1/tutor-notes/[id]/route.ts:125 | app/dashboard/tutor/students/[studentId]/StudentProfileClient.tsx:1012 | AuditEvent, TutorNote, User | exact |
| GET | `/api/v1/tutor-notes/{id}` | app/api/v1/tutor-notes/[id]/route.ts:22 | app/dashboard/tutor/students/[studentId]/StudentProfileClient.tsx:1012 | Center, TutorNote, User | exact |
| GET | `/api/v1/tutor-notes` | app/api/v1/tutor-notes/route.ts:23 | none found | Center, TutorNote, User | exact |
| DELETE | `/api/v1/tutor-notes/{id}` | app/api/v1/tutor-notes/[id]/route.ts:163 | app/dashboard/tutor/students/[studentId]/StudentProfileClient.tsx:1012 | AuditEvent, TutorNote, User | exact |

## Pages

None found.

## Files by layer

| File | Layer |
|---|---|
| app/api/v1/tutor-notes/[id]/route.ts | router |
| app/api/v1/tutor-notes/route.ts | router |
| app/dashboard/tutor/students/[studentId]/StudentProfileClient.tsx | frontend |
| app/dashboard/tutor/students/[studentId]/promote/PromoteStudentClient.tsx | frontend |
| lib/audit.ts | service |
| lib/request-cache.ts | service |
| lib/tutor-student-access.ts | service |
| lib/tutoring/work-record.ts | service |
| prisma/migrations/20260412232000_baseline_existing_schema/migration.sql | model |
| prisma/migrations/20261201020000_centre_curriculum_timezone_decimal_amounts/migration.sql | model |
| prisma/migrations/20261201040000_work_record/migration.sql | model |
| prisma/migrations/20261208120000_enrollment_ended/migration.sql | model |
| prisma/migrations/20261208140000_session_wrap_up/migration.sql | model |
| prisma/migrations/20261210100000_people_management/migration.sql | model |
| prisma/migrations/20261214090000_forgot_password/migration.sql | model |
| prisma/schema.prisma | model |

## Gaps

| Code | Severity | Evidence | Message |
|---|---|---|---|
| API_HANDLER_WITHOUT_STATIC_CALLER | info | app/api/v1/tutor-notes/route.ts | No static frontend caller was found for GET /api/v1/tutor-notes. |
| DYNAMIC_HTTP_REQUEST | info | app/dashboard/tutor/students/[studentId]/StudentProfileClient.tsx:1012 | HTTP URL or method requires runtime values. |

## Debugging plan

These are static trace candidates. Repository Lens adds no logger, span, dependency or build hook to the application.

Start with `repolens analyze --query tutor-notes`. If you add runtime telemetry, carry one trace or request id across the client, handler and store boundaries; record route templates, status, duration and error class, and exclude bodies, authorization headers, cookies and secrets.

| Request | Direction | Static chain | First check | Resolution |
|---|---|---|---|---|
| `POST /api/v1/tutor-notes` | feature endpoint | app/dashboard/tutor/students/[studentId]/StudentProfileClient.tsx:392 → app/dashboard/tutor/students/[studentId]/promote/PromoteStudentClient.tsx:169 → POST /api/v1/tutor-notes → app/api/v1/tutor-notes/route.ts:150 → ActivityLog → AuditEvent → Center → Course → StudentSessionEnrollment → TutorNote → User | the client and handler locations, then each store boundary | exact |
| `PATCH /api/v1/tutor-notes/{id}` | feature endpoint | app/dashboard/tutor/students/[studentId]/StudentProfileClient.tsx:1012 → PATCH /api/v1/tutor-notes/{id} → app/api/v1/tutor-notes/[id]/route.ts:125 → AuditEvent → TutorNote → User | the client and handler locations, then each store boundary | exact |
| `GET /api/v1/tutor-notes/{id}` | feature endpoint | app/dashboard/tutor/students/[studentId]/StudentProfileClient.tsx:1012 → GET /api/v1/tutor-notes/{id} → app/api/v1/tutor-notes/[id]/route.ts:22 → Center → TutorNote → User | the client and handler locations, then each store boundary | exact |
| `GET /api/v1/tutor-notes` | feature endpoint | no static caller found → GET /api/v1/tutor-notes → app/api/v1/tutor-notes/route.ts:23 → Center → TutorNote → User | the client and handler locations, then each store boundary | exact |
| `DELETE /api/v1/tutor-notes/{id}` | feature endpoint | app/dashboard/tutor/students/[studentId]/StudentProfileClient.tsx:1012 → DELETE /api/v1/tutor-notes/{id} → app/api/v1/tutor-notes/[id]/route.ts:163 → AuditEvent → TutorNote → User | the client and handler locations, then each store boundary | exact |

## Not known from the source

- Business purpose and rules: the source shows what the code touches, not why.
- Authorization: middleware, guards and server-action checks are not modelled.
- Request and response shapes the source does not declare as models.
- Runtime behaviour: which branches run, feature flags, environment configuration.
