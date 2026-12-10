# FeatureTrace Tour: `page-templates`

> **Auto-generated** by `repolens featuretrace map` from `@featuretrace:page-templates` markers.
> Edit the markers in source files; re-run to refresh this tour.

---

## Quick Reference

| Aspect | Detail |
|--------|--------|
| Test files | `tests/api/p7-admin-pages.test.ts`, `tests/api/page-templates.test.ts` |
| Files in chain | 12 |

---

## Step-by-Step Walkthrough

### 🖥 Frontend Layer

**Step 1** — `components/templates/AnalyticsPage.tsx`

> Template G (analytics): period switch + export, a KPI strip of up to 6, 2-up chart cards, then a drill-down.

**Related files:**
- `app/dashboard/supervisor/SupervisorAnalyticsView.tsx (the designed instance), components/charts/*`

---

**Step 2** — `components/templates/DataTable.tsx`

> Table styling for list pages (template B): mono uppercase header on #F6F4EF, warm row dividers, scrolls on phones.

**Related files:**
- `components/list/SortHeader.tsx`

---

**Step 3** — `components/templates/DocPage.tsx`

> Template H (document): printable page (reports, invoices, labels, legal) with an optional contents sidebar.

**Related files:**
- `components/Header.tsx, components/Footer.tsx (public pages)`

---

**Step 4** — `components/templates/FormPage.tsx`

> Template F (form / settings / wizard): one 640 px column, grouped fieldsets, a sticky save bar, wizard steps.

**Related files:**
- `components/ui/Banner.tsx (inline warnings next to the field)`

---

**Step 5** — `components/templates/ListPage.tsx`

> Template B (list): header with the one primary action, toolbar, rows (table or cards), pager / empty state.

**Related files:**
- `components/list/* (ListToolbar, Pager, EmptyState, SortHeader — URL-driven, lib/list-params.ts)`

---

**Step 6** — `components/templates/PageBody.tsx`

> Page frame for every redesigned page: one <main id="main-content"> with the audience's padding and width.

**Related files:**
- `components/templates/*.tsx`
- `design_handoff_aetherlearn/designs/Design Guidelines & Page Plan.dc.html §3 (templates A–H)`

---

**Step 7** — `components/templates/QueueLayout.tsx`

> Template D (queue): list sorted by urgency | the item | an action panel. Stacks on small screens.

**Related files:**
- `app/dashboard/assessor/AssessorQueue.tsx (the designed instance)`

---

**Step 8** — `components/templates/RecordHeader.tsx`

> Template C (record detail): avatar or icon, name, meta line, chips, actions; names the record in the trail.

**Related files:**
- `components/navigation/PageCrumb.tsx`

---

**Step 9** — `components/templates/SaveStatus.tsx`

> The words inside a SaveBar's status: saved (green), error (red, announced as an alert), or nothing.

**Related files:**
- `components/templates/FormPage.tsx (SaveBar renders the role="status" wrapper)`
- `components/ui/Banner.tsx (FormMessage, NOT-3)`

---

**Step 10** — `components/templates/index.ts`

> The eight page templates (A–H) from the page plan. A (dashboard) and E (workspace) are the designed screens themselves.

**Related files:**
- `design_handoff_aetherlearn/designs/Design Guidelines & Page Plan.dc.html §3`

---

**Step 11** — `components/ui/PrintButton.tsx`

> Print button for template H (document) pages; hidden when printing.

**Related files:**
- `components/templates/DocPage.tsx`

---

### 🧪 Test Layer

**Step 12** — `tests/api/page-templates.test.ts`

> Templates A–H render one landmark main, one h1, and the semantics their pages rely on.

**Related files:**
- `components/templates/*`

---
