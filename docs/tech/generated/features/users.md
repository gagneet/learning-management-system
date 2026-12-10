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
    m10["Code: model"]
      m11["prisma/migrations/20260412232000_baseline_existing_schema/migration.sql"]
      m12["prisma/migrations/20261210100000_people_management/migration.sql"]
      m13["prisma/migrations/20261214090000_forgot_password/migration.sql"]
      m14["prisma/schema.prisma"]
    m15["Code: frontend"]
      m16["app/dashboard/profile/ProfileForm.tsx"]
      m17["components/guides/GuidedTour.tsx"]
      m18["contexts/ThemeContext.tsx"]
    m19["Stores"]
      m20["User (PostgreSQL table)"]
    m21["Gaps"]
      m22["API_HANDLER_WITHOUT_STATIC_CALLER app/api/users/me/route.ts"]
```

## Endpoints

| Method | Path | Handler | Callers | Stores | Resolution |
|---|---|---|---|---|---|
| GET | `/api/users/me` | app/api/users/me/route.ts:8 | none found | User | exact |
| PATCH | `/api/users/me` | app/api/users/me/route.ts:43 | app/dashboard/profile/ProfileForm.tsx:57 | User | exact |
| POST | `/api/users/tour` | app/api/users/tour/route.ts:14 | components/guides/GuidedTour.tsx:115 | User | exact |
| PATCH | `/api/users/theme` | app/api/users/theme/route.ts:18 | contexts/ThemeContext.tsx:129 | User | exact |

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
| prisma/migrations/20260412232000_baseline_existing_schema/migration.sql | model |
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
| `GET /api/users/me` | feature endpoint | no static caller found → GET /api/users/me → app/api/users/me/route.ts:8 → User | the client and handler locations, then each store boundary | exact |
| `PATCH /api/users/me` | feature endpoint | app/dashboard/profile/ProfileForm.tsx:57 → PATCH /api/users/me → app/api/users/me/route.ts:43 → User | the client and handler locations, then each store boundary | exact |
| `POST /api/users/tour` | feature endpoint | components/guides/GuidedTour.tsx:115 → POST /api/users/tour → app/api/users/tour/route.ts:14 → User | the client and handler locations, then each store boundary | exact |
| `PATCH /api/users/theme` | feature endpoint | contexts/ThemeContext.tsx:129 → PATCH /api/users/theme → app/api/users/theme/route.ts:18 → User | the client and handler locations, then each store boundary | exact |

## Not known from the source

- Business purpose and rules: the source shows what the code touches, not why.
- Authorization: middleware, guards and server-action checks are not modelled.
- Request and response shapes the source does not declare as models.
- Runtime behaviour: which branches run, feature flags, environment configuration.
