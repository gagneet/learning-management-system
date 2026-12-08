# FeatureTrace Tour: `finance-display`

> **Auto-generated** by `repolens featuretrace map` from `@featuretrace:finance-display` markers.
> Edit the markers in source files; re-run to refresh this tour.

---

## Quick Reference

| Aspect | Detail |
|--------|--------|
| Test files | `tests/api/finance-display.test.ts` |
| Files in chain | 3 |

---

## Step-by-Step Walkthrough

### 🖥 Frontend Layer

**Step 1** — `app/dashboard/supervisor/fees/invoices/[id]/page.tsx`

> Invoice (template H): a printable document (bill-to, dates, line items, totals, payments and

**Data flow:** auth (FINANCE_INVOICE_VIEW_ALL) → invoice (centre-checked) → Decimal → numbers → DocPage

**Related files:**
- `components/templates/DocPage.tsx, components/finance/FinanceForms.tsx, components/finance/format.ts`

---

### 🏛 Domain Layer

**Step 2** — `lib/finance/display.ts`

> Aging buckets, status words, outstanding totals and (R2-3) derived overdue for the fees, transactions and parent payments pages.

**Related files:**
- `app/dashboard/supervisor/fees/page.tsx, app/dashboard/parent/payments/page.tsx, components/finance/format.ts`

---

### 🧪 Test Layer

**Step 3** — `tests/api/finance-display.test.ts`

> Aging buckets, status words and outstanding totals for the fees, transactions and parent payments pages.

**Related files:**
- `lib/finance/display.ts`

---
