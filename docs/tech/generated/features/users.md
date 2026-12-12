<!-- produced by repolens 0.3.0 caa2bc821d20 source 8cf541b77cd0 extras sqlglot,tree-sitter -->
# Feature group: users

A feature group is a route area named by its first path segment, not a business feature. Rename it and write its purpose; the facts below are what the source shows.

> The analysis was incomplete, so this page may miss evidence. See index.md.

```mermaid
mindmap
  root(("users"))
    m1["API"]
      m2["GET /api/users/me"]
      m3["PATCH /api/users/me"]
      m4["POST /api/users/tour"]
      m5["PATCH /api/users/theme"]
    m6["Code: router"]
      m7["app/api/users/me/route.ts"]
      m8["app/api/users/theme/route.ts"]
      m9["app/api/users/tour/route.ts"]
    m10["Code: service"]
      m11["lib/request-cache.ts"]
    m12["Code: model"]
      m13["prisma/migrations/20260412232000_baseline_existing_schema/migration.sql"]
      m14["prisma/migrations/20261201020000_centre_curriculum_timezone_decimal_amounts/migr"]
      m15["prisma/migrations/20261210100000_people_management/migration.sql"]
      m16["prisma/migrations/20261214090000_forgot_password/migration.sql"]
      m17["prisma/schema.prisma"]
    m18["Code: frontend"]
      m19["app/dashboard/profile/ProfileForm.tsx"]
      m20["components/guides/GuidedTour.tsx"]
      m21["contexts/ThemeContext.tsx"]
    m22["Stores"]
      m23["User (PostgreSQL table)"]
      m24["Center (PostgreSQL table)"]
    m25["Gaps"]
      m26["API_HANDLER_WITHOUT_STATIC_CALLER app/api/users/me/route.ts"]
```

## Endpoints

| Method | Path | Handler | Callers | Stores | Resolution |
|---|---|---|---|---|---|
| GET | `/api/users/me` | app/api/users/me/route.ts:12 | none found | User | exact |
| PATCH | `/api/users/me` | app/api/users/me/route.ts:47 | app/dashboard/profile/ProfileForm.tsx:57 | Center, User | exact |
| POST | `/api/users/tour` | app/api/users/tour/route.ts:14 | components/guides/GuidedTour.tsx:115 | User | exact |
| PATCH | `/api/users/theme` | app/api/users/theme/route.ts:18 | contexts/ThemeContext.tsx:119 | User | exact |

## Pages

None found.

## Files by layer

| File | Layer |
|---|---|
| app/api/users/me/route.ts | router |
| app/api/users/theme/route.ts | router |
| app/api/users/tour/route.ts | router |
| app/dashboard/profile/ProfileForm.tsx | frontend |
| components/guides/GuidedTour.tsx | frontend |
| contexts/ThemeContext.tsx | frontend |
| lib/request-cache.ts | service |
| prisma/migrations/20260412232000_baseline_existing_schema/migration.sql | model |
| prisma/migrations/20261201020000_centre_curriculum_timezone_decimal_amounts/migration.sql | model |
| prisma/migrations/20261210100000_people_management/migration.sql | model |
| prisma/migrations/20261214090000_forgot_password/migration.sql | model |
| prisma/schema.prisma | model |

## Gaps

| Code | Severity | Evidence | Message |
|---|---|---|---|
| API_HANDLER_WITHOUT_STATIC_CALLER | info | app/api/users/me/route.ts | No static frontend caller was found for GET /api/users/me. |

## Debugging plan

These are static trace candidates. Repository Lens adds no logger, span, dependency or build hook to the application.

Start with `repolens analyze --query users`. If you add runtime telemetry, carry one trace or request id across the client, handler and store boundaries; record route templates, status, duration and error class, and exclude bodies, authorization headers, cookies and secrets.

| Request | Direction | Static chain | First check | Resolution |
|---|---|---|---|---|
| `GET /api/users/me` | feature endpoint | no static caller found → GET /api/users/me → app/api/users/me/route.ts:12 → User | the client and handler locations, then each store boundary | exact |
| `PATCH /api/users/me` | feature endpoint | app/dashboard/profile/ProfileForm.tsx:57 → PATCH /api/users/me → app/api/users/me/route.ts:47 → Center → User | the client and handler locations, then each store boundary | exact |
| `POST /api/users/tour` | feature endpoint | components/guides/GuidedTour.tsx:115 → POST /api/users/tour → app/api/users/tour/route.ts:14 → User | the client and handler locations, then each store boundary | exact |
| `PATCH /api/users/theme` | feature endpoint | contexts/ThemeContext.tsx:119 → PATCH /api/users/theme → app/api/users/theme/route.ts:18 → User | the client and handler locations, then each store boundary | exact |

## Not known from the source

- Business purpose and rules: the source shows what the code touches, not why.
- Authorization: middleware, guards and server-action checks are not modelled.
- Request and response shapes the source does not declare as models.
- Runtime behaviour: which branches run, feature flags, environment configuration.
