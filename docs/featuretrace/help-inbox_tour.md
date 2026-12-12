# FeatureTrace Tour: `help-inbox`

> **Auto-generated** by `repolens featuretrace map` from `@featuretrace:help-inbox` markers.
> Edit the markers in source files; re-run to refresh this tour.

---

## Quick Reference

| Aspect | Detail |
|--------|--------|
| Test files | `tests/api/help-inbox.test.ts` |
| Files in chain | 4 |

---

## Step-by-Step Walkthrough

### 🏛 Domain Layer

**Step 1** — `lib/help-inbox.ts`

> The inbox query (scope, filters, sort) and response-time maths. Server-only (pulls in route-helpers).

**Data flow:** ListParams → helpInboxWhere / helpInboxOrderBy → prisma.helpRequest (centre/tutor-scoped)

**Related files:**
- `lib/list-params.ts, lib/help-requests.ts, components/help/HelpQueue.tsx`

---

**Step 2** — `lib/list-params.ts`

> URL state for server-rendered lists: whitelisted search, sort, filters and page.

**Data flow:** page searchParams → parseListParams (whitelist) → Prisma where/orderBy; listHref → toolbar/pager links (global)

**Related files:**
- `lib/help-inbox.ts, components/help/HelpQueue.tsx`

---

### 🧪 Test Layer

**Step 3** — `tests/api/help-inbox.test.ts`

> URL list params (UX-2 subset) and the help inbox query: scope, filters, sort, response times.

**Related files:**
- `lib/list-params.ts, lib/help-inbox.ts, components/help/HelpQueue.tsx`

---

**Step 4** — `tests/help-inbox.spec.ts`

> E2E: tutor and supervisor help inboxes — scope, filters, sort, empty states, tile links.

**Data flow:** browser → /dashboard/{tutor,supervisor}/help?… → HelpQueue → /help/[id]

**Related files:**
- `components/help/HelpQueue.tsx`

---
