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
    m12["Code: model"]
      m13["prisma/migrations/20260412232000_baseline_existing_schema/migration.sql"]
      m14["prisma/migrations/20261210100000_people_management/migration.sql"]
      m15["prisma/migrations/20261212090000_refund_rejection_reason/migration.sql"]
      m16["prisma/migrations/20261214090000_forgot_password/migration.sql"]
      m17["prisma/schema.prisma"]
    m18["Code: frontend"]
      m19["components/governance/ApprovalActions.tsx"]
    m20["Stores"]
      m21["ApprovalRequest (PostgreSQL table)"]
      m22["Refund (PostgreSQL table)"]
      m23["AuditEvent (PostgreSQL table)"]
      m24["User (PostgreSQL table)"]
      m25["StudentAccount (PostgreSQL table)"]
      m26["Invoice (PostgreSQL table)"]
    m27["Gaps"]
      m28["API_HANDLER_WITHOUT_STATIC_CALLER app/api/governance/approvals/route.ts"]
```

## Endpoints

| Method | Path | Handler | Callers | Stores | Resolution |
|---|---|---|---|---|---|
| POST | `/api/governance/approvals/{id}/reject` | app/api/governance/approvals/[id]/reject/route.ts:25 | components/governance/ApprovalActions.tsx:25 | ApprovalRequest, AuditEvent, Refund | exact |
| GET | `/api/governance/approvals` | app/api/governance/approvals/route.ts:22 | none found | ApprovalRequest | exact |
| POST | `/api/governance/approvals/{id}/approve` | app/api/governance/approvals/[id]/approve/route.ts:25 | components/governance/ApprovalActions.tsx:25 | ApprovalRequest, AuditEvent, Invoice, Refund, StudentAccount, User | exact |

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
| prisma/migrations/20260412232000_baseline_existing_schema/migration.sql | model |
| prisma/migrations/20261210100000_people_management/migration.sql | model |
| prisma/migrations/20261212090000_refund_rejection_reason/migration.sql | model |
| prisma/migrations/20261214090000_forgot_password/migration.sql | model |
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
| `POST /api/governance/approvals/{id}/reject` | feature endpoint | components/governance/ApprovalActions.tsx:25 → POST /api/governance/approvals/{id}/reject → app/api/governance/approvals/[id]/reject/route.ts:25 → ApprovalRequest → AuditEvent → Refund | the client and handler locations, then each store boundary | exact |
| `GET /api/governance/approvals` | feature endpoint | no static caller found → GET /api/governance/approvals → app/api/governance/approvals/route.ts:22 → ApprovalRequest | the client and handler locations, then each store boundary | exact |
| `POST /api/governance/approvals/{id}/approve` | feature endpoint | components/governance/ApprovalActions.tsx:25 → POST /api/governance/approvals/{id}/approve → app/api/governance/approvals/[id]/approve/route.ts:25 → ApprovalRequest → AuditEvent → Invoice → Refund → StudentAccount → User | the client and handler locations, then each store boundary | exact |

## Not known from the source

- Business purpose and rules: the source shows what the code touches, not why.
- Authorization: middleware, guards and server-action checks are not modelled.
- Request and response shapes the source does not declare as models.
- Runtime behaviour: which branches run, feature flags, environment configuration.
