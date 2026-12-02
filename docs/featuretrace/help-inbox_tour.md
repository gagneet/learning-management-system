# FeatureTrace Tour: `help-inbox`

> **Auto-generated** by `repolens featuretrace map` from `@featuretrace:help-inbox` markers.
> Edit the markers in source files; re-run to refresh this tour.

---

## Quick Reference

| Aspect | Detail |
|--------|--------|
| Test files | `tests/api/help-inbox.test.ts`, `tests/help-inbox.spec.ts` |
| Files in chain | 6 |

---

## Step-by-Step Walkthrough

### 🖥 Frontend Layer

**Step 1** — `app/dashboard/supervisor/help/page.tsx`

> Supervisor help queue (template D): every help request in the centre, URL-driven like the shared inbox,

**Data flow:** searchParams → parseListParams(HELP_LIST_SPEC) → helpInboxWhere/OrderBy (centre) → queue rows → HelpRequestActions

**Related files:**
- `lib/help-inbox.ts, lib/help-requests.ts, components/help/HelpRequestList.tsx (the tutor inbox, same filters),`
- `components/help/HelpRequestActions.tsx, components/templates/QueueLayout.tsx`

---

**Step 2** — `components/help/HelpRequestList.tsx`

> Help inbox: every help request a tutor (own sessions) or supervisor (centre) can see, URL-driven.

**Data flow:** searchParams → parseListParams(HELP_LIST_SPEC) → helpInboxWhere/OrderBy → HelpRequest (centre/tutor-scoped) → LinkCards

**Related files:**
- `lib/help-inbox.ts, lib/list-params.ts, components/help/HelpRequestDetailPage.tsx,`
- `app/dashboard/{tutor,supervisor}/help/page.tsx`

---

### 🏛 Domain Layer

**Step 3** — `lib/help-inbox.ts`

> The inbox query (scope, filters, sort) and response-time maths. Server-only (pulls in route-helpers).

**Data flow:** ListParams → helpInboxWhere / helpInboxOrderBy → prisma.helpRequest (centre/tutor-scoped)

**Related files:**
- `lib/list-params.ts, lib/help-requests.ts, components/help/HelpRequestList.tsx`

---

**Step 4** — `lib/list-params.ts`

> URL state for server-rendered lists: whitelisted search, sort, filters and page.

**Data flow:** page searchParams → parseListParams (whitelist) → Prisma where/orderBy; listHref → toolbar/pager links (global)

**Related files:**
- `lib/help-inbox.ts, components/help/HelpRequestList.tsx`

---

### 🧪 Test Layer

**Step 5** — `tests/api/help-inbox.test.ts`

> URL list params (UX-2 subset) and the help inbox query: scope, filters, sort, response times.

**Related files:**
- `lib/list-params.ts, lib/help-inbox.ts, components/help/HelpRequestList.tsx`

---

**Step 6** — `tests/help-inbox.spec.ts`

> E2E: tutor and supervisor help inboxes — scope, filters, sort, empty states, tile links.

**Data flow:** browser → /dashboard/{tutor,supervisor}/help?… → HelpRequestList → /help/[id]

**Related files:**
- `components/help/HelpRequestList.tsx`

---
