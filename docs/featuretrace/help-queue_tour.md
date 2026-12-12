# FeatureTrace Tour: `help-queue`

> **Auto-generated** by `repolens featuretrace map` from `@featuretrace:help-queue` markers.
> Edit the markers in source files; re-run to refresh this tour.

---

## Quick Reference

| Aspect | Detail |
|--------|--------|
| Test files | `tests/api/help-queue.test.ts`, `tests/help-inbox.spec.ts, tests/help-requests.spec.ts, tests/api/help-queue.test.ts, tests/api/help-queue-leaders.test.ts` |
| Files in chain | 8 |

---

## Step-by-Step Walkthrough

### 🖥 Frontend Layer

**Step 1** — `app/dashboard/supervisor/help/[id]/page.tsx`

> One help request for centre leaders: the same queue with this item selected (template D, AUD-simplify-8).

**Data flow:** params.id → HelpQueue (leader roles, centre-scoped; another centre's or a gone id → the list with ?gone=1)

**Related files:**
- `components/help/HelpQueue.tsx`

---

**Step 2** — `app/dashboard/supervisor/help/page.tsx`

> Supervisor route for the one help queue (AUD-simplify-8): every request in the centre, with the KPI tiles.

**Data flow:** searchParams → HelpQueue (leader roles, centre-scoped)

**Related files:**
- `components/help/HelpQueue.tsx`

---

**Step 3** — `app/dashboard/tutor/help/[id]/page.tsx`

> One help request: the same tutor queue with this item selected (template D).

**Related files:**
- `components/help/HelpQueue.tsx`

---

**Step 4** — `app/dashboard/tutor/help/page.tsx`

> Tutor help queue (template D): open requests, longest wait first, the top one shown on the right.

**Related files:**
- `components/help/HelpQueue.tsx`

---

**Step 5** — `components/help/HelpQueue.tsx`

> The one help queue (template D), for tutors and centre leaders: open requests, longest wait first |

**Data flow:** searchParams → parseListParams(HELP_LIST_SPEC) → helpInboxWhere/OrderBy (tutor: own sessions; leaders: centre;

**Related files:**
- `app/dashboard/tutor/help/page.tsx`
- `app/dashboard/tutor/help/[id]/page.tsx`
- `app/dashboard/supervisor/help/page.tsx`
- `app/dashboard/supervisor/help/[id]/page.tsx`
- `components/help/HelpQueueRow.tsx`
- `lib/help-inbox.ts, lib/help-detail.ts, lib/help-requests.ts`

---

**Step 6** — `components/help/HelpQueueRow.tsx`

> One row of the help queue: student and wait, the message, status / priority / where (+ response

**Related files:**
- `components/help/HelpQueue.tsx`
- `components/templates/QueueLayout.tsx (queueRowClass)`

---

### 🧪 Test Layer

**Step 7** — `tests/api/help-queue-leaders.test.ts`

> AUD-simplify-8 (M6): one help queue. The supervisor page is HelpQueue with the leader roles:

**Data flow:** tests → app/dashboard/supervisor/help/page.tsx → HelpQueue → helpInboxWhere (mocked prisma) · canReadStudentRecord

**Related files:**
- `components/help/HelpQueue.tsx, components/help/HelpQueueRow.tsx, lib/help-inbox.ts`

---

**Step 8** — `tests/api/help-queue.test.ts`

> Tutor help queue rows (template D): one link per row, the wait in words, never colour alone.

**Related files:**
- `components/help/HelpQueueRow.tsx`

---
