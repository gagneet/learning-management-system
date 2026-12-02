# FeatureTrace Tour: `help-queue`

> **Auto-generated** by `repolens featuretrace map` from `@featuretrace:help-queue` markers.
> Edit the markers in source files; re-run to refresh this tour.

---

## Quick Reference

| Aspect | Detail |
|--------|--------|
| Test files | `tests/api/help-queue.test.ts`, `tests/help-inbox.spec.ts, tests/help-requests.spec.ts, tests/api/help-queue.test.ts` |
| Files in chain | 5 |

---

## Step-by-Step Walkthrough

### 🖥 Frontend Layer

**Step 1** — `app/dashboard/tutor/help/[id]/page.tsx`

> One help request: the same tutor queue with this item selected (template D).

**Related files:**
- `components/help/HelpQueue.tsx`

---

**Step 2** — `app/dashboard/tutor/help/page.tsx`

> Tutor help queue (template D): open requests, longest wait first, the top one shown on the right.

**Related files:**
- `components/help/HelpQueue.tsx`

---

**Step 3** — `components/help/HelpQueue.tsx`

> Tutor help queue (template D): open requests, longest wait first | the request | steps, reply and timeline.

**Data flow:** searchParams → parseListParams(HELP_LIST_SPEC) → helpInboxWhere/OrderBy (tutor's own sessions, centre-scoped) → rows;

**Related files:**
- `app/dashboard/tutor/help/page.tsx`
- `app/dashboard/tutor/help/[id]/page.tsx`
- `components/help/HelpQueueRow.tsx`
- `lib/help-inbox.ts, lib/help-detail.ts, lib/help-requests.ts`

---

**Step 4** — `components/help/HelpQueueRow.tsx`

> One row of the help queue: student and wait, the message, status / priority / where. The whole row is one link.

**Related files:**
- `components/help/HelpQueue.tsx`
- `components/templates/QueueLayout.tsx (queueRowClass)`

---

### 🧪 Test Layer

**Step 5** — `tests/api/help-queue.test.ts`

> Tutor help queue rows (template D): one link per row, the wait in words, never colour alone.

**Related files:**
- `components/help/HelpQueueRow.tsx`

---
