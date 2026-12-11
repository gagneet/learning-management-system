<!-- produced by repolens 0.3.0 caa2bc821d20 source 8cf541b77cd0 extras sqlglot,tree-sitter -->
# Feature group: governance

A feature group is a route area named by its first path segment, not a business feature. Rename it and write its purpose; the facts below are what the source shows.

> The analysis was incomplete, so this page may miss evidence. See index.md.

```mermaid
mindmap
  root(("governance"))
    m1["API"]
      m2["POST /api/governance/approvals/#123;id#125;/reject"]
      m3["GET /api/governance/approvals"]
      m4["POST /api/governance/approvals/#123;id#125;/approve"]
    m5["Code: router"]
      m6["app/api/governance/approvals/#91;id#93;/approve/route.ts"]
      m7["app/api/governance/approvals/#91;id#93;/reject/route.ts"]
      m8["app/api/governance/approvals/route.ts"]
    m9["Code: service"]
      m10["app/api/finance/_lib/shared.ts"]
      m11["lib/audit.ts"]
      m12["lib/curriculum/centre-lessons-db.ts"]
      m13["lib/curriculum/lesson-suggestions.ts"]
      m14["lib/notifications-db.ts"]
    m15["Code: model"]
      m16["prisma/migrations/20260412232000_baseline_existing_schema/migration.sql"]
      m17["prisma/migrations/20260412232500_remove_legacy_unmanaged_tables/migration.sql"]
      m18["prisma/migrations/20260413011500_restore_assessment_and_admin_logs/migration.sql"]
      m19["prisma/migrations/20261201020000_centre_curriculum_timezone_decimal_amounts/migr"]
      m20["prisma/migrations/20261201050000_session_plan/migration.sql"]
      m21["prisma/migrations/20261201060000_remove_legacy_level_exercises/migration.sql"]
      m22["prisma/migrations/20261208160000_plan_item_carry_over/migration.sql"]
      m23["prisma/migrations/20261209150000_skill_map/migration.sql"]
      m24["prisma/migrations/20261210100000_people_management/migration.sql"]
      m25["prisma/migrations/20261212090000_refund_rejection_reason/migration.sql"]
      m26["prisma/migrations/20261214090000_forgot_password/migration.sql"]
      m27["prisma/migrations/20261216090000_notification_settled_at/migration.sql"]
      m28["prisma/schema.prisma"]
    m29["Code: frontend"]
      m30["components/governance/ApprovalActions.tsx"]
    m31["Stores"]
      m32["Notification (PostgreSQL table)"]
      m33["ApprovalRequest (PostgreSQL table)"]
      m34["Refund (PostgreSQL table)"]
      m35["AuditEvent (PostgreSQL table)"]
      m36["AgeAssessmentLesson (PostgreSQL table)"]
      m37["Exercise (PostgreSQL table)"]
      m38["StudentAccount (PostgreSQL table)"]
      m39["Invoice (PostgreSQL table)"]
      m40["User (PostgreSQL table)"]
      m41["SessionPlanItem (PostgreSQL table)"]
    m42["Gaps"]
      m43["API_HANDLER_WITHOUT_STATIC_CALLER app/api/governance/approvals/route.ts"]
```

## Endpoints

| Method | Path | Handler | Callers | Stores | Resolution |
|---|---|---|---|---|---|
| POST | `/api/governance/approvals/{id}/reject` | app/api/governance/approvals/[id]/reject/route.ts:26 | components/governance/ApprovalActions.tsx:25 | ApprovalRequest, AuditEvent, Notification, Refund | exact |
| GET | `/api/governance/approvals` | app/api/governance/approvals/route.ts:22 | none found | ApprovalRequest | exact |
| POST | `/api/governance/approvals/{id}/approve` | app/api/governance/approvals/[id]/approve/route.ts:26 | components/governance/ApprovalActions.tsx:25 | AgeAssessmentLesson, ApprovalRequest, AuditEvent, Exercise, Invoice, Notification, Refund, SessionPlanItem, StudentAccount, User | exact |

## Pages

None found.

## Files by layer

| File | Layer |
|---|---|
| app/api/finance/_lib/shared.ts | service |
| app/api/governance/approvals/[id]/approve/route.ts | router |
| app/api/governance/approvals/[id]/reject/route.ts | router |
| app/api/governance/approvals/route.ts | router |
| components/governance/ApprovalActions.tsx | frontend |
| lib/audit.ts | service |
| lib/curriculum/centre-lessons-db.ts | service |
| lib/curriculum/lesson-suggestions.ts | service |
| lib/notifications-db.ts | service |
| prisma/migrations/20260412232000_baseline_existing_schema/migration.sql | model |
| prisma/migrations/20260412232500_remove_legacy_unmanaged_tables/migration.sql | model |
| prisma/migrations/20260413011500_restore_assessment_and_admin_logs/migration.sql | model |
| prisma/migrations/20261201020000_centre_curriculum_timezone_decimal_amounts/migration.sql | model |
| prisma/migrations/20261201050000_session_plan/migration.sql | model |
| prisma/migrations/20261201060000_remove_legacy_level_exercises/migration.sql | model |
| prisma/migrations/20261208160000_plan_item_carry_over/migration.sql | model |
| prisma/migrations/20261209150000_skill_map/migration.sql | model |
| prisma/migrations/20261210100000_people_management/migration.sql | model |
| prisma/migrations/20261212090000_refund_rejection_reason/migration.sql | model |
| prisma/migrations/20261214090000_forgot_password/migration.sql | model |
| prisma/migrations/20261216090000_notification_settled_at/migration.sql | model |
| prisma/schema.prisma | model |

## Gaps

| Code | Severity | Evidence | Message |
|---|---|---|---|
| API_HANDLER_WITHOUT_STATIC_CALLER | info | app/api/governance/approvals/route.ts | No static frontend caller was found for GET /api/governance/approvals. |

## Debugging plan

These are static trace candidates. Repository Lens adds no logger, span, dependency or build hook to the application.

Start with `repolens analyze --query governance`. If you add runtime telemetry, carry one trace or request id across the client, handler and store boundaries; record route templates, status, duration and error class, and exclude bodies, authorization headers, cookies and secrets.

| Request | Direction | Static chain | First check | Resolution |
|---|---|---|---|---|
| `POST /api/governance/approvals/{id}/reject` | feature endpoint | components/governance/ApprovalActions.tsx:25 → POST /api/governance/approvals/{id}/reject → app/api/governance/approvals/[id]/reject/route.ts:26 → ApprovalRequest → AuditEvent → Notification → Refund | the client and handler locations, then each store boundary | exact |
| `GET /api/governance/approvals` | feature endpoint | no static caller found → GET /api/governance/approvals → app/api/governance/approvals/route.ts:22 → ApprovalRequest | the client and handler locations, then each store boundary | exact |
| `POST /api/governance/approvals/{id}/approve` | feature endpoint | components/governance/ApprovalActions.tsx:25 → POST /api/governance/approvals/{id}/approve → app/api/governance/approvals/[id]/approve/route.ts:26 → AgeAssessmentLesson → ApprovalRequest → AuditEvent → Exercise → Invoice → Notification → Refund → SessionPlanItem → StudentAccount → User | the client and handler locations, then each store boundary | exact |

## Not known from the source

- Business purpose and rules: the source shows what the code touches, not why.
- Authorization: middleware, guards and server-action checks are not modelled.
- Request and response shapes the source does not declare as models.
- Runtime behaviour: which branches run, feature flags, environment configuration.
