# FeatureTrace Tour: `payment-instructions`

> **Auto-generated** by `repolens featuretrace map` from `@featuretrace:payment-instructions` markers.
> Edit the markers in source files; re-run to refresh this tour.

---

## Quick Reference

| Aspect | Detail |
|--------|--------|
| Tables | `Center` |
| Test files | `tests/api/payment-instructions.test.ts` |
| Files in chain | 9 |

---

## Step-by-Step Walkthrough

### 🖥 Frontend Layer

**Step 1** — `app/admin/settings/page.tsx`

> "Payments": how families pay their invoices (bank transfer, BPAY, at the centre).

**Data flow:** this page → prisma.center.findUnique → TutoringSettingsForm → PUT /api/academic/centre-settings (centre-scoped)

**Related files:**
- `components/tutoring/TutoringSettingsForm.tsx`
- `app/api/academic/centre-settings/route.ts`
- `lib/tutoring/capacity.ts`
- `components/templates/FormPage.tsx`

---

**Step 2** — `app/dashboard/parent/page.tsx`

> The payments card opens the soonest unpaid invoice: "Pay now" only with the centre's instructions set.

**Data flow:** auth → parent's children → selectedChild(cookie) → Prisma (that child only) + starsForStudent → lib/parent-overview (levelStory, termFigure) + payLabel → ParentDashboardView (centre-scoped)

**Related files:**
- `lib/parent-overview.ts`
- `lib/parent-child.ts`
- `app/dashboard/parent/ParentDashboardView.tsx`
- `app/dashboard/parent/ChildPills.tsx`

---

**Step 3** — `app/dashboard/parent/payments/[id]/page.tsx`

> One invoice for a parent: what is owing, the items and receipts, and how to pay it with

**Data flow:** auth (PARENT) → loadParentInvoice (own children only) → readPaymentInstructions(invoice centre) → howToPay (centre-scoped)

**Related files:**
- `lib/parent-invoice.ts`
- `lib/payment-instructions.ts`
- `app/dashboard/parent/payments/page.tsx`

---

**Step 4** — `app/dashboard/parent/payments/page.tsx`

> Each invoice links to its own page: "Pay now" (how to pay) when owing and the centre

**Data flow:** auth (PARENT) → children → selectedChild(al_child cookie) → that child's invoices (Decimal → .toNumber()) → rows, each linking to its invoice page (centre-scoped)

**Related files:**
- `lib/parent-child.ts, lib/finance/display.ts, components/finance/format.ts`

---

**Step 5** — `components/PaymentInstructionsForm.tsx`

> Centre Settings → Payments: bank transfer, BPAY and paying at the centre. Families see these

**Data flow:** this form → PUT /api/academic/centre-settings/payment → Center.settings.payment (centre-scoped)

**Related files:**
- `app/admin/settings/page.tsx, lib/payment-instructions.ts`

---

### 🔌 Router Layer

**Step 6** — `app/api/academic/centre-settings/payment/route.ts`

> Read/update how families pay (bank transfer, BPAY, at the centre), saved in Center.settings.payment.

**Data flow:** Centre Settings → GET/PUT /api/academic/centre-settings/payment → Center.settings.payment (centre-scoped)

**Related files:**
- `lib/payment-instructions.ts, components/PaymentInstructionsForm.tsx, app/admin/settings/page.tsx`

**Tables:** `Center`

---

### ⚙️ Service Layer

**Step 7** — `lib/parent-invoice.ts`

> One invoice for a parent: only their own children's, never a draft; amounts as numbers.

**Data flow:** app/dashboard/parent/payments/[id]/page.tsx → loadParentInvoice (parent's children → Invoice + its centre's settings)

**Related files:**
- `lib/payment-instructions.ts`
- `app/dashboard/parent/payments/[id]/page.tsx`

---

### 🏛 Domain Layer

**Step 8** — `lib/payment-instructions.ts`

> WF-12: how families pay their invoices, set in Centre Settings until an online payment

**Data flow:** Centre Settings form → PUT /api/academic/centre-settings/payment → Center.settings.payment → readPaymentInstructions

**Related files:**
- `app/api/academic/centre-settings/payment/route.ts`
- `components/PaymentInstructionsForm.tsx`
- `app/dashboard/parent/payments/[id]/page.tsx`
- `app/dashboard/parent/page.tsx`

---

### 🧪 Test Layer

**Step 9** — `tests/api/payment-instructions.test.ts`

> WF-12: how families pay (bank transfer, BPAY, reception) from Centre Settings, shown on

**Data flow:** tests → lib/payment-instructions, PUT/GET centre-settings/payment, loadParentInvoice, parent invoice page,

**Related files:**
- `lib/payment-instructions.ts`
- `lib/parent-invoice.ts`
- `app/api/academic/centre-settings/payment/route.ts`
- `app/dashboard/parent/payments/[id]/page.tsx`
- `app/dashboard/parent/ParentDashboardView.tsx`

---
