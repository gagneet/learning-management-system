<!-- produced by repolens 0.3.0 caa2bc821d20 source 8cf541b77cd0 extras sqlglot,tree-sitter -->
# Feature group: courses

A feature group is a route area named by its first path segment, not a business feature. Rename it and write its purpose; the facts below are what the source shows.

> The analysis was incomplete, so this page may miss evidence. See index.md.

```mermaid
mindmap
  root(("courses"))
    m1["Pages"]
      m2["/courses/create"]
      m3["/courses/#123;slug#125;"]
      m4["/courses/#123;slug#125;/lessons/#123;lessonId#125;"]
      m5["/courses"]
    m6["API"]
      m7["POST /api/courses"]
      m8["GET /api/courses"]
    m9["Code: router"]
      m10["app/api/courses/route.ts"]
    m11["Code: service"]
      m12["lib/audit.ts"]
    m13["Code: model"]
      m14["prisma/migrations/20260412232000_baseline_existing_schema/migration.sql"]
      m15["prisma/schema.prisma"]
    m16["Code: frontend"]
      m17["app/courses/#91;slug#93;/lessons/#91;lessonId#93;/page.tsx"]
      m18["app/courses/#91;slug#93;/page.tsx"]
      m19["app/courses/create/page.tsx"]
      m20["app/courses/page.tsx"]
    m21["Stores"]
      m22["Course (PostgreSQL table)"]
      m23["Lesson (PostgreSQL table)"]
      m24["AuditEvent (PostgreSQL table)"]
    m25["Gaps"]
      m26["API_HANDLER_WITHOUT_STATIC_CALLER app/api/courses/route.ts"]
      m27["API_HANDLER_WITHOUT_STATIC_CALLER app/api/courses/route.ts"]
```

## Endpoints

| Method | Path | Handler | Callers | Stores | Resolution |
|---|---|---|---|---|---|
| POST | `/api/courses` | app/api/courses/route.ts:65 | none found | AuditEvent, Course | exact |
| GET | `/api/courses` | app/api/courses/route.ts:8 | none found | Course | exact |

## Pages

| Route | File |
|---|---|
| `/courses/create` | app/courses/create/page.tsx |
| `/courses/{slug}` | app/courses/[slug]/page.tsx |
| `/courses/{slug}/lessons/{lessonId}` | app/courses/[slug]/lessons/[lessonId]/page.tsx |
| `/courses` | app/courses/page.tsx |

## Files by layer

| File | Layer |
|---|---|
| app/api/courses/route.ts | router |
| app/courses/[slug]/lessons/[lessonId]/page.tsx | frontend |
| app/courses/[slug]/page.tsx | frontend |
| app/courses/create/page.tsx | frontend |
| app/courses/page.tsx | frontend |
| lib/audit.ts | service |
| prisma/migrations/20260412232000_baseline_existing_schema/migration.sql | model |
| prisma/schema.prisma | model |

## Gaps

| Code | Severity | Evidence | Message |
|---|---|---|---|
| API_HANDLER_WITHOUT_STATIC_CALLER | info | app/api/courses/route.ts | No static frontend caller was found for GET /api/courses. |
| API_HANDLER_WITHOUT_STATIC_CALLER | info | app/api/courses/route.ts | No static frontend caller was found for POST /api/courses. |

## Debugging plan

These are static trace candidates. Repository Lens adds no logger, span, dependency or build hook to the application.

Start with `repolens analyze --query courses`. If you add runtime telemetry, carry one trace or request id across the client, handler and store boundaries; record route templates, status, duration and error class, and exclude bodies, authorization headers, cookies and secrets.

| Request | Direction | Static chain | First check | Resolution |
|---|---|---|---|---|
| `POST /api/courses` | feature endpoint | no static caller found → POST /api/courses → app/api/courses/route.ts:65 → AuditEvent → Course | the client and handler locations, then each store boundary | exact |
| `GET /api/courses` | feature endpoint | no static caller found → GET /api/courses → app/api/courses/route.ts:8 → Course | the client and handler locations, then each store boundary | exact |

## Not known from the source

- Business purpose and rules: the source shows what the code touches, not why.
- Authorization: middleware, guards and server-action checks are not modelled.
- Request and response shapes the source does not declare as models.
- Runtime behaviour: which branches run, feature flags, environment configuration.
