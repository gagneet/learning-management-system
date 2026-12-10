# FeatureTrace Tour: `refund-reject`

> **Auto-generated** by `repolens featuretrace map` from `@featuretrace:refund-reject` markers.
> Edit the markers in source files; re-run to refresh this tour.

---

## Quick Reference

| Aspect | Detail |
|--------|--------|
| Test files | `tests/api/refund-reject.test.ts` |
| Files in chain | 6 |

---

## Step-by-Step Walkthrough

### 🖥 Frontend Layer

**Step 1** — `app/dashboard/supervisor/transactions/page.tsx`

> Pending refunds get Approve and Reject; a rejected row shows its reason.

**Data flow:** refundsWhere (centre) → rows → ActionButton / RejectRefundButton (centre-scoped)

**Related files:**
- `lib/list-specs.ts, components/list/*`

---

**Step 2** — `components/finance/FinanceForms.tsx`

> RejectRefundButton: reason field → POST /api/finance/refunds/[id]/reject → refresh.

**Data flow:** Transactions row → RejectRefundButton → reject route (centre-scoped)

---

### 🔌 Router Layer

**Step 3** — `app/api/finance/refunds/[id]/reject/route.ts`

> OPS-8: turn down a pending refund (reason required), by whoever may approve it; audited.

**Data flow:** Transactions → POST /api/finance/refunds/[id]/reject { reason } → FINANCE_REFUND_APPROVE + validateCentreAccess

**Related files:**
- `app/api/finance/_lib/shared.ts (rejectRefund), app/dashboard/supervisor/transactions/page.tsx,`
- `components/finance/FinanceForms.tsx (RejectRefundButton)`

---

### ⚙️ Service Layer

**Step 4** — `app/api/finance/_lib/shared.ts`

> rejectRefund: PENDING → REJECTED with the reason, then auditReject.

**Data flow:** reject route → rejectRefund (refund row by id, caller already checked the centre) → auditReject (centre-scoped)

**Related files:**
- `app/api/finance/refunds/[id]/reject/route.ts`

---

### 🧪 Test Layer

**Step 5** — `tests/api/refund-centre-admin.test.ts`

> OPS-13: a centre admin approves and rejects refunds in their centre (never their own

**Data flow:** tests → POST /api/finance/refunds/[id]/{approve,reject} → approveRefund / rejectRefund (centre-scoped)

**Related files:**
- `lib/rbac.ts, app/api/finance/refunds/[id]/approve/route.ts, app/api/finance/refunds/[id]/reject/route.ts`

---

**Step 6** — `tests/api/refund-reject.test.ts`

> OPS-8: whoever may approve a refund may reject it, with a reason, audited.

**Data flow:** tests → POST /api/finance/refunds/[id]/reject → rejectRefund (centre-scoped)

**Related files:**
- `app/api/finance/refunds/[id]/reject/route.ts, app/api/finance/_lib/shared.ts`

---
