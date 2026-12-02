# FeatureTrace Tour: `supervisor-money`

> **Auto-generated** by `repolens featuretrace map` from `@featuretrace:supervisor-money` markers.
> Edit the markers in source files; re-run to refresh this tour.

---

## Quick Reference

| Aspect | Detail |
|--------|--------|
| Tables | `Center` |
| Test files | `tests/api/supervisor-money.test.ts` |
| Files in chain | 4 |

---

## Step-by-Step Walkthrough

### 🖥 Frontend Layer

**Step 1** — `components/SupervisorMoneyForm.tsx`

> Admin switch (D5): let centre supervisors see revenue, outstanding fees, invoices and transactions.

**Data flow:** this form → PUT /api/academic/centre-settings/supervisor-money → Center.settings.supervisorCanSeeMoney (centre-scoped)

**Related files:**
- `app/admin/settings/page.tsx, lib/supervisor-money.ts`

---

### 🔌 Router Layer

**Step 2** — `app/api/academic/centre-settings/supervisor-money/route.ts`

> Read/update the D5 switch: may supervisors see the centre's money?

**Data flow:** admin settings page → GET/PUT /api/academic/centre-settings/supervisor-money → Center.settings.supervisorCanSeeMoney (centre-scoped)

**Related files:**
- `lib/supervisor-money.ts, app/admin/settings/page.tsx`

**Tables:** `Center`

---

### ⚙️ Service Layer

**Step 3** — `lib/supervisor-money.ts`

> D5: a centre switch that lets supervisors see money (KPIs, revenue chart, fees, transactions).

**Data flow:** Center.settings.supervisorCanSeeMoney → canViewCentreMoney(session) → supervisor overview, fees, invoices,

**Related files:**
- `app/api/academic/centre-settings/supervisor-money/route.ts, app/admin/settings/page.tsx,`
- `docs/research/ux-cards-lists-touch.md (D5)`

---

### 🧪 Test Layer

**Step 4** — `tests/api/supervisor-money.test.ts`

> D5: supervisors see money only when the centre turns it on, and then can open every money page it links to.

**Data flow:** Center.settings → canViewCentreMoney / PUT supervisor-money → pages and nav (centre-scoped)

**Related files:**
- `lib/supervisor-money.ts, app/api/academic/centre-settings/supervisor-money/route.ts, components/shell/nav-items.ts`

---
