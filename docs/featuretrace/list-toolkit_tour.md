# FeatureTrace Tour: `list-toolkit`

> **Auto-generated** by `repolens featuretrace map` from `@featuretrace:list-toolkit` markers.
> Edit the markers in source files; re-run to refresh this tour.

---

## Quick Reference

| Aspect | Detail |
|--------|--------|
| Test files | `tests/api/list-params.test.ts, tests/api/list-rollout.test.ts` |
| Files in chain | 22 |

---

## Step-by-Step Walkthrough

### 🖥 Frontend Layer

**Step 1** — `app/admin/classes/page.tsx`

> Admin classes: search name/tutor, sortable Class name, pages (UX-7c; was uncapped).

**Data flow:** searchParams → parseListParams(ADMIN_CLASSES_SPEC) → adminClassesWhere (centre, active) → table

**Related files:**
- `lib/list-specs.ts, components/list/*, components/ui/SeatBar.tsx, lib/tutoring/capacity.ts`

---

**Step 2** — `app/admin/courses/page.tsx`

> Admin courses: search title, status filter, sort, pages (UX-7c; was uncapped).

**Data flow:** searchParams → parseListParams(ADMIN_COURSES_SPEC) → adminCoursesWhere (centre) → list

**Related files:**
- `components/curriculum/SkillMapNote.tsx, lib/list-specs.ts, components/list/*, components/templates/ListPage.tsx`

---

**Step 3** — `app/admin/login-logs/page.tsx`

> Admin login logs: search email/name/IP, success/failed filter, pages (UX-7c; replaces take 100).

**Data flow:** searchParams → parseListParams(LOGIN_LOGS_SPEC) → loginLogsWhere (centre) → table

**Related files:**
- `lib/list-specs.ts, components/list/*, components/ui/RoleChip.tsx`

---

**Step 4** — `app/admin/users/page.tsx`

> Admin users: search name/email, role filter, sortable columns, pages (UX-7a; was uncapped).

**Data flow:** searchParams → parseListParams(ADMIN_USERS_SPEC) → adminUsersWhere (centre-scoped) → table

**Related files:**
- `lib/list-specs.ts, components/list/*, components/ui/RoleChip.tsx, components/templates/ListPage.tsx`

---

**Step 5** — `app/dashboard/parent/payments/page.tsx`

> Parent billing (template B): the selected child's issued invoices, status filter in the URL (UX-7a),

**Data flow:** auth (PARENT) → children → selectedChild(al_child cookie) → that child's invoices (Decimal → .toNumber()) → rows, each linking to its invoice page (centre-scoped)

**Related files:**
- `lib/parent-child.ts, lib/finance/display.ts, components/finance/format.ts`

---

**Step 6** — `app/dashboard/supervisor/fees/page.tsx`

> Fees (template B): aging buckets of unpaid balances, then the invoice table with status chips,

**Data flow:** searchParams → parseListParams(INVOICES_SPEC) → invoicesWhere (centre) → table; unpaid invoices → agingBuckets → BarChart

**Related files:**
- `lib/list-specs.ts, lib/finance/display.ts, components/list/*, components/charts/BarChart.tsx`

---

**Step 7** — `app/dashboard/supervisor/governance/approvals/page.tsx`

> Approvals (template D queue): status tabs, type filter, search and pages in the URL (UX-7b), the

**Data flow:** searchParams → parseListParams(APPROVALS_SPEC) → approvalsWhere (centre) → queue rows → selected request → ApprovalActions

**Related files:**
- `lib/approvals.ts, lib/list-specs.ts, components/list/*, components/templates/QueueLayout.tsx, components/governance/ApprovalActions.tsx`

---

**Step 8** — `app/dashboard/supervisor/transactions/page.tsx`

> Payments & refunds (template B ledger): Refunds / Payments views, each searchable, filterable, dated,

**Data flow:** searchParams → parseListParams(TRANSACTIONS_SPEC) → paymentsWhere / refundsWhere (centre) → tables

**Related files:**
- `lib/list-specs.ts, components/list/*`

---

**Step 9** — `app/dashboard/tutor/catchups/page.tsx`

> Tutor catch-ups (template B): tiles link to filtered lists; search student/session, sort, pages;

**Data flow:** searchParams → parseListParams(TUTOR_CATCHUPS_SPEC) → tutorCatchupsWhere (own sessions, centre day) → catchupSla → table

**Related files:**
- `lib/list-specs.ts, components/list/*, app/dashboard/tutor/catchups/[id]/page.tsx, lib/catchup-sla.ts`

---

**Step 10** — `app/dashboard/tutor/content-library/page.tsx`

> Content library (template B): Courses / Exercises views as a card grid; search, course and

**Data flow:** searchParams → parseListParams(CONTENT_SPEC) → contentCoursesWhere / contentExercisesWhere (centre) → card grid

**Related files:**
- `lib/list-specs.ts, components/list/*, components/templates/ListPage.tsx`

---

**Step 11** — `app/dashboard/tutor/history/page.tsx`

> Session history (template B): completed sessions with search, month filter, sort and pages;

**Data flow:** searchParams → parseListParams(TUTOR_HISTORY_SPEC) → Session (this tutor, COMPLETED) + attendance + note counts → table

**Related files:**
- `lib/list-specs.ts, components/list/ListToolbar.tsx, components/templates/ListPage.tsx`

---

**Step 12** — `app/dashboard/tutor/sessions/page.tsx`

> Tutor sessions (template B): List | Calendar in the URL. List = upcoming cards with a seat bar,

**Data flow:** searchParams → view/month + parseListParams(TUTOR_PAST_SESSIONS_SPEC) → Session (this tutor) → cards / table / month grid

**Related files:**
- `lib/list-specs.ts, components/list/ListToolbar.tsx`
- `components/tutoring/SessionListParts.tsx`
- `lib/tutoring/session-views.ts (monthGrid, seatsLabel)`

---

**Step 13** — `components/list/EmptyState.tsx`

> "Nothing yet" vs "no matches" (with Clear), so an empty list never looks broken.

---

**Step 14** — `components/list/ListToolbar.tsx`

> One toolbar for record lists: search, filters, sort + order, Apply/Clear, announced count.

**Data flow:** ListParams → GET form (works without JS) → URL → server page re-queries (global)

**Related files:**
- `components/list/SearchBox.tsx, components/list/Pager.tsx, lib/list-params.ts`

---

**Step 15** — `components/list/Pager.tsx`

> Previous / "Page x of y" / Next, built from the current URL state.

**Related files:**
- `lib/list-params.ts`

---

**Step 16** — `components/list/SearchBox.tsx`

> Search field that applies itself 300 ms after typing stops, without losing focus.

**Data flow:** typing → debounce → router.push(?q=… + the form's other fields, page dropped) → server list re-renders (global)

**Related files:**
- `components/list/ListToolbar.tsx, lib/list-params.ts`

---

**Step 17** — `components/list/SortHeader.tsx`

> Sortable table header: a link that flips asc/desc; aria-sort only on the sorted column.

**Related files:**
- `lib/list-params.ts`

---

**Step 18** — `components/list/useUrlParam.ts`

> Client-side (bounded) lists keep a filter in the URL, so Back and reload restore it (UX-7c).

**Related files:**
- `app/dashboard/supervisor/assessment-risk/AssessmentRiskClient.tsx`

---

### 🏛 Domain Layer

**Step 19** — `lib/list-specs.ts`

> URL specs for the record lists (allowed sorts, filters, defaults).

**Related files:**
- `lib/list-params.ts, app/dashboard/tutor/{students,history,sessions,catchups}/page.tsx, app/admin/users/page.tsx,`
- `components/tickets/TicketListPage.tsx`

---

### 🧪 Test Layer

**Step 20** — `tests/api/list-params.test.ts`

> parseListParams whitelist, listHref, LIKE escaping, and the pilot list specs.

**Related files:**
- `lib/list-params.ts, lib/list-specs.ts`

---

**Step 21** — `tests/api/list-rollout.test.ts`

> UX-7a where-builders: scope can't be widened by ?q=, filters whitelist, overdue rule.

**Related files:**
- `lib/list-specs.ts, app/admin/users/page.tsx, app/dashboard/tutor/catchups/page.tsx`

---

**Step 22** — `tests/ux-lists.spec.ts`

> E2E: lists keep their state in the URL — search as you type, Back, sortable headers, empty states.

**Data flow:** browser → tutor students / tickets / history → URL params → server list

**Related files:**
- `components/list/ListToolbar.tsx, components/list/SearchBox.tsx, components/list/SortHeader.tsx`

---
