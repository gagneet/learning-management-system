<!-- produced by repolens 0.3.0 caa2bc821d20 source 8cf541b77cd0 extras sqlglot,tree-sitter -->
# Feature group: finance

A feature group is a route area named by its first path segment, not a business feature. Rename it and write its purpose; the facts below are what the source shows.

> The analysis was incomplete, so this page may miss evidence. See index.md.

```mermaid
mindmap
  root(("finance"))
    m1["API"]
      m2["POST /api/finance/invoices"]
      m3["PUT /api/finance/fee-plans/#123;id#125;"]
      m4["POST /api/finance/refunds"]
      m5["POST /api/finance/refunds/#123;id#125;/approve"]
      m6["POST /api/finance/refunds/#123;id#125;/reject"]
      m7["POST /api/finance/fee-plans"]
      m8["DELETE /api/finance/fee-plans/#123;id#125;"]
      m9["GET /api/finance/fee-plans/#123;id#125;"]
      m10["GET /api/finance/invoices"]
      m11["POST /api/finance/payments"]
      m12["GET /api/finance/refunds"]
      m13["GET /api/finance/fee-plans"]
      m14["PATCH /api/finance/invoices/#123;id#125;"]
    m15["Code: router"]
      m16["app/api/finance/fee-plans/#91;id#93;/route.ts"]
      m17["app/api/finance/fee-plans/route.ts"]
      m18["app/api/finance/invoices/#91;id#93;/route.ts"]
      m19["app/api/finance/invoices/route.ts"]
      m20["app/api/finance/payments/route.ts"]
      m21["app/api/finance/refunds/#91;id#93;/approve/route.ts"]
      m22["app/api/finance/refunds/#91;id#93;/reject/route.ts"]
      m23["app/api/finance/refunds/route.ts"]
    m24["Code: service"]
      m25["app/api/finance/_lib/shared.ts"]
      m26["lib/audit.ts"]
      m27["lib/request-cache.ts"]
    m28["Code: model"]
      m29["prisma/migrations/20260412232000_baseline_existing_schema/migration.sql"]
      m30["prisma/migrations/20261201020000_centre_curriculum_timezone_decimal_amounts/migr"]
      m31["prisma/migrations/20261201030000_tutoring_group_size/migration.sql"]
      m32["prisma/migrations/20261209120000_fee_plan_currency_aud/migration.sql"]
      m33["prisma/migrations/20261210100000_people_management/migration.sql"]
      m34["prisma/migrations/20261212090000_refund_rejection_reason/migration.sql"]
      m35["prisma/migrations/20261214090000_forgot_password/migration.sql"]
      m36["prisma/schema.prisma"]
    m37["Stores"]
      m38["User (PostgreSQL table)"]
      m39["FeePlan (PostgreSQL table)"]
      m40["StudentAccount (PostgreSQL table)"]
      m41["Invoice (PostgreSQL table)"]
      m42["AuditEvent (PostgreSQL table)"]
      m43["Course (PostgreSQL table)"]
      m44["ClassCohort (PostgreSQL table)"]
      m45["Payment (PostgreSQL table)"]
      m46["Refund (PostgreSQL table)"]
      m47["ApprovalRequest (PostgreSQL table)"]
      m48["Center (PostgreSQL table)"]
    m49["Gaps"]
      m50["API_HANDLER_WITHOUT_STATIC_CALLER app/api/finance/fee-plans/#91;id#93;/route.ts"]
      m51["API_HANDLER_WITHOUT_STATIC_CALLER app/api/finance/fee-plans/#91;id#93;/route.ts"]
      m52["API_HANDLER_WITHOUT_STATIC_CALLER app/api/finance/fee-plans/#91;id#93;/route.ts"]
      m53["API_HANDLER_WITHOUT_STATIC_CALLER app/api/finance/fee-plans/route.ts"]
      m54["API_HANDLER_WITHOUT_STATIC_CALLER app/api/finance/fee-plans/route.ts"]
      m55["API_HANDLER_WITHOUT_STATIC_CALLER app/api/finance/invoices/#91;id#93;/route.ts"]
      m56["API_HANDLER_WITHOUT_STATIC_CALLER app/api/finance/invoices/route.ts"]
      m57["API_HANDLER_WITHOUT_STATIC_CALLER app/api/finance/invoices/route.ts"]
      m58["API_HANDLER_WITHOUT_STATIC_CALLER app/api/finance/payments/route.ts"]
      m59["API_HANDLER_WITHOUT_STATIC_CALLER app/api/finance/refunds/#91;id#93;/approve/route.ts"]
      m60["API_HANDLER_WITHOUT_STATIC_CALLER app/api/finance/refunds/#91;id#93;/reject/route.ts"]
      m61["API_HANDLER_WITHOUT_STATIC_CALLER app/api/finance/refunds/route.ts"]
      m62["API_HANDLER_WITHOUT_STATIC_CALLER app/api/finance/refunds/route.ts"]
```

## Endpoints

| Method | Path | Handler | Callers | Stores | Resolution |
|---|---|---|---|---|---|
| POST | `/api/finance/invoices` | app/api/finance/invoices/route.ts:120 | none found | AuditEvent, FeePlan, Invoice, StudentAccount, User | exact |
| PUT | `/api/finance/fee-plans/{id}` | app/api/finance/fee-plans/[id]/route.ts:73 | none found | AuditEvent, ClassCohort, Course, FeePlan | exact |
| POST | `/api/finance/refunds` | app/api/finance/refunds/route.ts:100 | none found | AuditEvent, Payment, Refund | exact |
| POST | `/api/finance/refunds/{id}/approve` | app/api/finance/refunds/[id]/approve/route.ts:18 | none found | ApprovalRequest, AuditEvent, Invoice, Refund, StudentAccount | exact |
| POST | `/api/finance/refunds/{id}/reject` | app/api/finance/refunds/[id]/reject/route.ts:18 | none found | ApprovalRequest, AuditEvent, Refund | exact |
| POST | `/api/finance/fee-plans` | app/api/finance/fee-plans/route.ts:75 | none found | AuditEvent, ClassCohort, Course, FeePlan | exact |
| DELETE | `/api/finance/fee-plans/{id}` | app/api/finance/fee-plans/[id]/route.ts:149 | none found | AuditEvent, FeePlan | exact |
| GET | `/api/finance/fee-plans/{id}` | app/api/finance/fee-plans/[id]/route.ts:30 | none found | FeePlan | exact |
| GET | `/api/finance/invoices` | app/api/finance/invoices/route.ts:28 | none found | Center, Invoice, User | exact |
| POST | `/api/finance/payments` | app/api/finance/payments/route.ts:25 | none found | AuditEvent, Invoice, Payment, StudentAccount | exact |
| GET | `/api/finance/refunds` | app/api/finance/refunds/route.ts:24 | none found | Refund | exact |
| GET | `/api/finance/fee-plans` | app/api/finance/fee-plans/route.ts:30 | none found | FeePlan | exact |
| PATCH | `/api/finance/invoices/{id}` | app/api/finance/invoices/[id]/route.ts:14 | none found | AuditEvent, Invoice | exact |

## Pages

None found.

## Files by layer

| File | Layer |
|---|---|
| app/api/finance/_lib/shared.ts | service |
| app/api/finance/fee-plans/[id]/route.ts | router |
| app/api/finance/fee-plans/route.ts | router |
| app/api/finance/invoices/[id]/route.ts | router |
| app/api/finance/invoices/route.ts | router |
| app/api/finance/payments/route.ts | router |
| app/api/finance/refunds/[id]/approve/route.ts | router |
| app/api/finance/refunds/[id]/reject/route.ts | router |
| app/api/finance/refunds/route.ts | router |
| lib/audit.ts | service |
| lib/request-cache.ts | service |
| prisma/migrations/20260412232000_baseline_existing_schema/migration.sql | model |
| prisma/migrations/20261201020000_centre_curriculum_timezone_decimal_amounts/migration.sql | model |
| prisma/migrations/20261201030000_tutoring_group_size/migration.sql | model |
| prisma/migrations/20261209120000_fee_plan_currency_aud/migration.sql | model |
| prisma/migrations/20261210100000_people_management/migration.sql | model |
| prisma/migrations/20261212090000_refund_rejection_reason/migration.sql | model |
| prisma/migrations/20261214090000_forgot_password/migration.sql | model |
| prisma/schema.prisma | model |

## Gaps

| Code | Severity | Evidence | Message |
|---|---|---|---|
| API_HANDLER_WITHOUT_STATIC_CALLER | info | app/api/finance/fee-plans/[id]/route.ts | No static frontend caller was found for DELETE /api/finance/fee-plans/{dynamic}. |
| API_HANDLER_WITHOUT_STATIC_CALLER | info | app/api/finance/fee-plans/[id]/route.ts | No static frontend caller was found for GET /api/finance/fee-plans/{dynamic}. |
| API_HANDLER_WITHOUT_STATIC_CALLER | info | app/api/finance/fee-plans/[id]/route.ts | No static frontend caller was found for PUT /api/finance/fee-plans/{dynamic}. |
| API_HANDLER_WITHOUT_STATIC_CALLER | info | app/api/finance/fee-plans/route.ts | No static frontend caller was found for GET /api/finance/fee-plans. |
| API_HANDLER_WITHOUT_STATIC_CALLER | info | app/api/finance/fee-plans/route.ts | No static frontend caller was found for POST /api/finance/fee-plans. |
| API_HANDLER_WITHOUT_STATIC_CALLER | info | app/api/finance/invoices/[id]/route.ts | No static frontend caller was found for PATCH /api/finance/invoices/{dynamic}. |
| API_HANDLER_WITHOUT_STATIC_CALLER | info | app/api/finance/invoices/route.ts | No static frontend caller was found for GET /api/finance/invoices. |
| API_HANDLER_WITHOUT_STATIC_CALLER | info | app/api/finance/invoices/route.ts | No static frontend caller was found for POST /api/finance/invoices. |
| API_HANDLER_WITHOUT_STATIC_CALLER | info | app/api/finance/payments/route.ts | No static frontend caller was found for POST /api/finance/payments. |
| API_HANDLER_WITHOUT_STATIC_CALLER | info | app/api/finance/refunds/[id]/approve/route.ts | No static frontend caller was found for POST /api/finance/refunds/{dynamic}/approve. |
| API_HANDLER_WITHOUT_STATIC_CALLER | info | app/api/finance/refunds/[id]/reject/route.ts | No static frontend caller was found for POST /api/finance/refunds/{dynamic}/reject. |
| API_HANDLER_WITHOUT_STATIC_CALLER | info | app/api/finance/refunds/route.ts | No static frontend caller was found for GET /api/finance/refunds. |
| API_HANDLER_WITHOUT_STATIC_CALLER | info | app/api/finance/refunds/route.ts | No static frontend caller was found for POST /api/finance/refunds. |

## Debugging plan

These are static trace candidates. Repository Lens adds no logger, span, dependency or build hook to the application.

Start with `repolens analyze --query finance`. If you add runtime telemetry, carry one trace or request id across the client, handler and store boundaries; record route templates, status, duration and error class, and exclude bodies, authorization headers, cookies and secrets.

| Request | Direction | Static chain | First check | Resolution |
|---|---|---|---|---|
| `POST /api/finance/invoices` | feature endpoint | no static caller found → POST /api/finance/invoices → app/api/finance/invoices/route.ts:120 → AuditEvent → FeePlan → Invoice → StudentAccount → User | the client and handler locations, then each store boundary | exact |
| `PUT /api/finance/fee-plans/{id}` | feature endpoint | no static caller found → PUT /api/finance/fee-plans/{id} → app/api/finance/fee-plans/[id]/route.ts:73 → AuditEvent → ClassCohort → Course → FeePlan | the client and handler locations, then each store boundary | exact |
| `POST /api/finance/refunds` | feature endpoint | no static caller found → POST /api/finance/refunds → app/api/finance/refunds/route.ts:100 → AuditEvent → Payment → Refund | the client and handler locations, then each store boundary | exact |
| `POST /api/finance/refunds/{id}/approve` | feature endpoint | no static caller found → POST /api/finance/refunds/{id}/approve → app/api/finance/refunds/[id]/approve/route.ts:18 → ApprovalRequest → AuditEvent → Invoice → Refund → StudentAccount | the client and handler locations, then each store boundary | exact |
| `POST /api/finance/refunds/{id}/reject` | feature endpoint | no static caller found → POST /api/finance/refunds/{id}/reject → app/api/finance/refunds/[id]/reject/route.ts:18 → ApprovalRequest → AuditEvent → Refund | the client and handler locations, then each store boundary | exact |
| `POST /api/finance/fee-plans` | feature endpoint | no static caller found → POST /api/finance/fee-plans → app/api/finance/fee-plans/route.ts:75 → AuditEvent → ClassCohort → Course → FeePlan | the client and handler locations, then each store boundary | exact |
| `DELETE /api/finance/fee-plans/{id}` | feature endpoint | no static caller found → DELETE /api/finance/fee-plans/{id} → app/api/finance/fee-plans/[id]/route.ts:149 → AuditEvent → FeePlan | the client and handler locations, then each store boundary | exact |
| `GET /api/finance/fee-plans/{id}` | feature endpoint | no static caller found → GET /api/finance/fee-plans/{id} → app/api/finance/fee-plans/[id]/route.ts:30 → FeePlan | the client and handler locations, then each store boundary | exact |
| `GET /api/finance/invoices` | feature endpoint | no static caller found → GET /api/finance/invoices → app/api/finance/invoices/route.ts:28 → Center → Invoice → User | the client and handler locations, then each store boundary | exact |
| `POST /api/finance/payments` | feature endpoint | no static caller found → POST /api/finance/payments → app/api/finance/payments/route.ts:25 → AuditEvent → Invoice → Payment → StudentAccount | the client and handler locations, then each store boundary | exact |
| `GET /api/finance/refunds` | feature endpoint | no static caller found → GET /api/finance/refunds → app/api/finance/refunds/route.ts:24 → Refund | the client and handler locations, then each store boundary | exact |
| `GET /api/finance/fee-plans` | feature endpoint | no static caller found → GET /api/finance/fee-plans → app/api/finance/fee-plans/route.ts:30 → FeePlan | the client and handler locations, then each store boundary | exact |
| `PATCH /api/finance/invoices/{id}` | feature endpoint | no static caller found → PATCH /api/finance/invoices/{id} → app/api/finance/invoices/[id]/route.ts:14 → AuditEvent → Invoice | the client and handler locations, then each store boundary | exact |

## Not known from the source

- Business purpose and rules: the source shows what the code touches, not why.
- Authorization: middleware, guards and server-action checks are not modelled.
- Request and response shapes the source does not declare as models.
- Runtime behaviour: which branches run, feature flags, environment configuration.
