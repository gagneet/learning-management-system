# FeatureTrace Tour: `refund-reject`

> **Auto-generated** by `repolens featuretrace map` from `@featuretrace:refund-reject` markers.
> Edit the markers in source files; re-run to refresh this tour.

---

## Quick Reference

| Aspect | Detail |
|--------|--------|
| Test files | `tests/api/refund-reject.test.ts`, `tests/api/refund-reject.test.ts, tests/api/refund-linked-approval.test.ts` |
| Files in chain | 7 |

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

> approveRefund / rejectRefund: the one path that decides a refund; a linked approval request

**Data flow:** refunds approve/reject routes · approvals approve/reject routes (REFUND) → approveRefund / rejectRefund (refund row

**Related files:**
- `app/api/finance/refunds/[id]/reject/route.ts, app/api/governance/approvals/[id]/approve/route.ts`

---

### 🧪 Test Layer

**Step 5** — `tests/api/refund-centre-admin.test.ts`

> OPS-13: a centre admin approves and rejects refunds in their centre (never their own

**Data flow:** tests → POST /api/finance/refunds/[id]/{approve,reject} → approveRefund / rejectRefund (centre-scoped)

**Related files:**
- `lib/rbac.ts, app/api/finance/refunds/[id]/approve/route.ts, app/api/finance/refunds/[id]/reject/route.ts`

---

**Step 6** — `tests/api/refund-linked-approval.test.ts`

> AUD-security-3: one path decides a refund linked to an approval request (A-M2); approval

**Data flow:** tests → approvals approve/reject · refunds approve/reject · payments POST → approveRefund / rejectRefund (centre-scoped)

**Related files:**
- `app/api/finance/_lib/shared.ts, app/api/governance/approvals/[id]/approve/route.ts,`
- `app/api/governance/approvals/[id]/reject/route.ts, app/api/finance/payments/route.ts, lib/approvals.ts`

---

**Step 7** — `tests/api/refund-reject.test.ts`

> OPS-8: whoever may approve a refund may reject it, with a reason, audited.

**Data flow:** tests → POST /api/finance/refunds/[id]/reject → rejectRefund (centre-scoped)

**Related files:**
- `app/api/finance/refunds/[id]/reject/route.ts, app/api/finance/_lib/shared.ts`

---
