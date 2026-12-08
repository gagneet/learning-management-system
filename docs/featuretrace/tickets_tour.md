# FeatureTrace Tour: `tickets`

> **Auto-generated** by `repolens featuretrace map` from `@featuretrace:tickets` markers.
> Edit the markers in source files; re-run to refresh this tour.

---

## Quick Reference

| Aspect | Detail |
|--------|--------|
| Test files | `tests/api/ticket-ui.test.ts`, `tests/api/ticket-ui.test.ts, tests/ux-lists.spec.ts`, `tests/api/wf13-polish.test.ts (Subject and Description labelled by for/id)` |
| Files in chain | 8 |

---

## Step-by-Step Walkthrough

### 🖥 Frontend Layer

**Step 1** — `components/tickets/TicketCreateForm.tsx`

> New-ticket form (opens from the list header); POST /api/tickets → router.refresh.

**Related files:**
- `components/tickets/TicketListPage.tsx, components/tickets/ticketUi.ts`

---

**Step 2** — `components/tickets/TicketDetailControls.tsx`

> Manage (status, priority, assignee, resolution, escalate) and add-comment forms on the ticket detail.

**Related files:**
- `components/tickets/TicketDetailPage.tsx, components/tickets/ticketUi.ts`

---

**Step 3** — `components/tickets/TicketDetailPage.tsx`

> Ticket detail (template C): record header with status, priority and SLA escalation chips, description,

**Related files:**
- `components/tickets/TicketDetailControls.tsx, components/tickets/ticketUi.ts`

---

**Step 4** — `components/tickets/TicketListPage.tsx`

> Ticket list (template B) shared by the supervisor, tutor and parent dashboards: filters/sort/pages in the

**Related files:**
- `components/tickets/ticketUi.ts, lib/list-specs.ts (TICKETS_SPEC), components/list/*`

---

**Step 5** — `components/tickets/ticketUi.ts`

> Shared ticket vocabulary and redesign styles (status / priority chips with words, SLA escalation chip).

**Related files:**
- `components/tickets/TicketListPage.tsx, TicketDetailPage.tsx, TicketDetailControls.tsx, TicketCreateForm.tsx`
- `app/dashboard/supervisor/governance/* (reuses badge / card / input / button)`

---

### 🧪 Test Layer

**Step 6** — `tests/api/ticket-form-parent.test.ts`

> WF-14: a parent's general ticket form offers only parent-facing types (Question, Complaint); staff keep all.

**Data flow:** tests → components/tickets/TicketCreateForm.tsx (opened via a useState shim, renderToStaticMarkup) (global)

**Related files:**
- `components/tickets/TicketCreateForm.tsx`
- `components/tickets/ticketUi.ts (PARENT_TICKET_TYPES)`

---

**Step 7** — `tests/api/ticket-ui.test.ts`

> SLA escalation chip: escalated, past SLA, due within a day, or nothing; never colour alone.

**Related files:**
- `components/tickets/ticketUi.ts`

---

**Step 8** — `tests/api/wf13-polish.test.ts`

> WF-13 polish: the ticket form's fields have their own labels; the super admin's settings card fits a super

**Data flow:** tests → TicketCreateForm, dashboardActions (SUPER_ADMIN), HomeContent (renderToStaticMarkup) (global)

**Related files:**
- `components/tickets/TicketCreateForm.tsx`
- `components/dashboard/config/dashboardActions.ts`
- `components/marketing/HomeContent.tsx`

---
