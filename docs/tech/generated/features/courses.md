<!-- produced by repolens 0.3.0 caa2bc821d20 source 8cf541b77cd0 extras sqlglot,tree-sitter -->
# Feature group: courses

A feature group is a route area named by its first path segment, not a business feature. Rename it and write its purpose; the facts below are what the source shows.

> The analysis was incomplete, so this page may miss evidence. See index.md.

```mermaid
mindmap
  root(("courses"))
    m1["Pages"]
      m2["/courses/#123;slug#125;"]
      m3["/courses/#123;slug#125;/lessons/#123;lessonId#125;"]
      m4["/courses"]
    m5["API"]
      m6["PATCH /api/v1/courses/#123;id#125;"]
    m7["Code: router"]
      m8["app/api/v1/courses/#91;id#93;/route.ts"]
    m9["Code: service"]
      m10["lib/audit.ts"]
    m11["Code: model"]
      m12["prisma/migrations/20260412232000_baseline_existing_schema/migration.sql"]
      m13["prisma/schema.prisma"]
    m14["Code: frontend"]
      m15["app/admin/courses/CourseStatusButton.tsx"]
      m16["app/courses/#91;slug#93;/lessons/#91;lessonId#93;/page.tsx"]
      m17["app/courses/#91;slug#93;/page.tsx"]
      m18["app/courses/page.tsx"]
    m19["Stores"]
      m20["Course (PostgreSQL table)"]
      m21["Lesson (PostgreSQL table)"]
      m22["AuditEvent (PostgreSQL table)"]
```

## Endpoints

| Method | Path | Handler | Callers | Stores | Resolution |
|---|---|---|---|---|---|
| PATCH | `/api/v1/courses/{id}` | app/api/v1/courses/[id]/route.ts:18 | app/admin/courses/CourseStatusButton.tsx:19 | AuditEvent, Course, Lesson | exact |

## Pages

| Route | File |
|---|---|
| `/courses/{slug}` | app/courses/[slug]/page.tsx |
| `/courses/{slug}/lessons/{lessonId}` | app/courses/[slug]/lessons/[lessonId]/page.tsx |
| `/courses` | app/courses/page.tsx |

## Files by layer

| File | Layer |
|---|---|
| app/admin/courses/CourseStatusButton.tsx | frontend |
| app/api/v1/courses/[id]/route.ts | router |
| app/courses/[slug]/lessons/[lessonId]/page.tsx | frontend |
| app/courses/[slug]/page.tsx | frontend |
| app/courses/page.tsx | frontend |
| lib/audit.ts | service |
| prisma/migrations/20260412232000_baseline_existing_schema/migration.sql | model |
| prisma/schema.prisma | model |

## Gaps

No diagnostics in this group's files or endpoints.

## Debugging plan

These are static trace candidates. Repository Lens adds no logger, span, dependency or build hook to the application.

Start with `repolens analyze --query courses`. If you add runtime telemetry, carry one trace or request id across the client, handler and store boundaries; record route templates, status, duration and error class, and exclude bodies, authorization headers, cookies and secrets.

| Request | Direction | Static chain | First check | Resolution |
|---|---|---|---|---|
| `PATCH /api/v1/courses/{id}` | feature endpoint | app/admin/courses/CourseStatusButton.tsx:19 → PATCH /api/v1/courses/{id} → app/api/v1/courses/[id]/route.ts:18 → AuditEvent → Course → Lesson | the client and handler locations, then each store boundary | exact |

## Not known from the source

- Business purpose and rules: the source shows what the code touches, not why.
- Authorization: middleware, guards and server-action checks are not modelled.
- Request and response shapes the source does not declare as models.
- Runtime behaviour: which branches run, feature flags, environment configuration.
