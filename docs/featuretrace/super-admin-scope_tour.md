# FeatureTrace Tour: `super-admin-scope`

> **Auto-generated** by `repolens featuretrace map` from `@featuretrace:super-admin-scope` markers.
> Edit the markers in source files; re-run to refresh this tour.

---

## Quick Reference

| Aspect | Detail |
|--------|--------|
| Test files | `tests/api/centre-scope.test.ts`, `tests/api/ticket-ui.test.ts, tests/ux-lists.spec.ts` |
| Files in chain | 10 |

---

## Step-by-Step Walkthrough

### 🖥 Frontend Layer

**Step 1** — `app/admin/settings/page.tsx`

> OPS-12: a super admin picks the centre (home centre first); every centre section reads and

**Data flow:** this page → prisma.center.findUnique → TutoringSettingsForm → PUT /api/academic/centre-settings (centre-scoped)

**Related files:**
- `components/tutoring/TutoringSettingsForm.tsx`
- `app/api/academic/centre-settings/route.ts`
- `lib/tutoring/capacity.ts`
- `components/templates/FormPage.tsx`

---

**Step 2** — `components/CentrePicker.tsx`

> OPS-12: the super admin's centre picker on Centre Settings and Today in the centre

**Data flow:** centreOptions (global, super admin only) → <select name="centreId"> → page reloads with ?centreId= → pickedCentre

**Related files:**
- `lib/centre-scope.ts, app/admin/settings/page.tsx, app/dashboard/supervisor/today/page.tsx`

---

### ⚙️ Service Layer

**Step 3** — `lib/centre-scope.ts`

> OPS-12: a super admin reads every centre on Fees, Transactions, Support Tickets and the

**Data flow:** ?centreId= (URL only, never a body) → getCentreIdForQuery / known centres → page queries and settings writes

**Related files:**
- `lib/tenancy.ts, app/dashboard/supervisor/{fees,transactions,today,governance/audit}/page.tsx,`
- `components/tickets/TicketListPage.tsx, app/admin/settings/page.tsx, app/api/academic/centre-settings/**`

---

### 🧪 Test Layer

**Step 4** — `tests/api/centre-scope-writes.test.ts`

> OPS-12: a settings write from a picked centre goes to that centre and is audited there.

**Data flow:** tests → PUT /api/academic/centre-settings/supervisor-money?centreId= → writeCentreId → Center.settings (centre-scoped)

**Related files:**
- `lib/centre-scope.ts, app/api/academic/centre-settings/supervisor-money/route.ts`

---

**Step 5** — `tests/api/centre-scope.test.ts`

> OPS-12: which centre a page shows, and which centre a settings write goes to.

**Data flow:** tests → centreScope / pickedCentre / centreOptions / writeCentreId (centre-scoped; SUPER_ADMIN global)

**Related files:**
- `lib/centre-scope.ts, lib/tenancy.ts`

---

### 📦 Uncategorised (add `Layer:` to improve this tour)

**Step 6** — `app/dashboard/supervisor/fees/page.tsx`

> OPS-12: a super admin sees every centre (Centre column, Centre filter ?centreId=); new

---

**Step 7** — `app/dashboard/supervisor/governance/audit/page.tsx`

> OPS-12: a super admin reads every centre's audit events (Centre column, Centre filter

---

**Step 8** — `app/dashboard/supervisor/today/page.tsx`

> OPS-12: a super admin opens Today in the centre for one centre at a time (picker, home centre first).

---

**Step 9** — `app/dashboard/supervisor/transactions/page.tsx`

> OPS-12: a super admin sees every centre's payments and refunds (Centre column, Centre filter

---

**Step 10** — `components/tickets/TicketListPage.tsx`

> OPS-12: a super admin sees every centre's tickets (Centre column, Centre filter ?centreId=).

---
