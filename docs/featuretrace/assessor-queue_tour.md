# FeatureTrace Tour: `assessor-queue`

> **Auto-generated** by `repolens featuretrace map` from `@featuretrace:assessor-queue` markers.
> Edit the markers in source files; re-run to refresh this tour.

---

## Quick Reference

| Aspect | Detail |
|--------|--------|
| Test files | `tests/api/marking-claim.test.ts`, `tests/api/marking-queue.test.ts` |
| Files in chain | 15 |

---

## Step-by-Step Walkthrough

### 🖥 Frontend Layer

**Step 1** — `app/dashboard/assessor/AssessorQueue.tsx`

> Three panes: filterable queue (oldest first) | the work | rubric (0–4 per criterion), feedback, Release & next.

**Data flow:** rows (server) → open (click, ?item=, Release & next; not the default first row) → POST /api/v1/marking-queue/claim (WF-11: opening claims) → POST /api/v1/marking-queue/marks (draft | release)

**Related files:**
- `app/dashboard/assessor/page.tsx`
- `app/api/v1/marking-queue/marks/route.ts`

---

### 🔌 Router Layer

**Step 2** — `app/api/v1/marking-queue/marks/route.ts`

> POST a rubric mark: save a draft or release it (written through to the student's work).

**Data flow:** rubric panel → POST /api/v1/marking-queue/marks → validateRubricMark (shape) → saveMark (owner + claim check, the work's own rubric,

**Related files:**
- `lib/marking/load.ts`
- `lib/marking/rubrics.ts`

---

**Step 3** — `app/api/v1/marking-queue/route.ts`

> GET the centre's marking queue (optionally one type), with filter counts and KPIs.

**Data flow:** assessor page → GET /api/v1/marking-queue?type=Paper|Online|Test → loadQueue (visibleTo owner filter inside) + loadTurnaround → { items, counts, kpis } (centre-scoped)

**Related files:**
- `lib/marking/load.ts`
- `lib/marking/queue.ts`

---

**Step 4** — `app/dashboard/assessor/page.tsx`

> Assessor home: the centre's marking queue (list | preview | rubric), oldest first.

**Data flow:** auth() → MARKING_QUEUE_VIEW → loadQueue (WF-11 owner filter: an assessor sees the assessor's items, leaders all) + loadTurnaround → queueRowView (owner, held by, may mark) → AssessorQueue (client) (centre-scoped)

**Related files:**
- `app/dashboard/assessor/AssessorQueue.tsx`
- `lib/marking/load.ts`
- `lib/marking/queue.ts`

---

**Step 5** — `app/dashboard/assessor/promotions/page.tsx`

> Promotion tests: the marking queue filtered to submitted promotion tests (same panes, rubric and release).

**Data flow:** auth() → MARKING_QUEUE_VIEW → loadQueue (kind PROMOTION) + loadTurnaround → AssessorQueue (title, no type pills) (centre-scoped)

**Related files:**
- `app/dashboard/assessor/page.tsx, app/dashboard/assessor/AssessorQueue.tsx, lib/marking/load.ts`

---

**Step 6** — `app/dashboard/assessor/rubrics/page.tsx`

> Rubrics library (template B, read-only): each built-in rubric, the subjects that use it, its four 0–4 criteria.

**Data flow:** auth() → MARKING_QUEUE_VIEW → RUBRIC_LIBRARY (lib/marking/rubrics.ts) → cards with criterion tables

**Related files:**
- `lib/marking/rubrics.ts, app/dashboard/assessor/AssessorQueue.tsx`

---

### 🏛 Domain Layer

**Step 7** — `lib/marking/claim.ts`

> Persist a WorkMark so that a release happens at most once (no double write-through).

**Data flow:** saveMark → persistMark: create (unique kind+itemId) or compare-and-set DRAFT → … ; RELEASED rows are never touched again

**Related files:**
- `lib/marking/load.ts`

---

**Step 8** — `lib/marking/load.ts`

> DB side of the queue: gather markable work across four sources, save drafts, release marks.

**Data flow:** PaperWork (unmarked) + HomeworkAssignment (SUBMITTED) + AgeLessonCompletion (SUBMITTED) + AgePromotionAttempt (submitted, ungraded)

**Related files:**
- `lib/marking/queue.ts`
- `lib/marking/rubrics.ts`
- `lib/academic/lesson-progress.ts`
- `lib/academic/promotion-attempt-db.ts`
- `app/api/v1/marking-queue/route.ts`
- `app/api/v1/marking-queue/marks/route.ts`

---

**Step 9** — `lib/marking/queue.ts`

> Pure queue logic: one shape for every markable item, oldest first, ages, SLA, KPIs.

**Data flow:** lib/marking/load.ts (DB rows → QueueItem) → sortQueue / typeCounts / queueKpis → API + assessor page

**Related files:**
- `lib/marking/load.ts`
- `app/api/v1/marking-queue/route.ts`
- `app/dashboard/assessor/page.tsx`

---

**Step 10** — `lib/marking/rubrics.ts`

> Rubrics: four criteria scored 0–4 per subject, and validation of a rubric mark.

**Related files:**
- `lib/marking/queue.ts`
- `app/api/v1/marking-queue/marks/route.ts`

---

### 🧪 Test Layer

**Step 11** — `tests/api/assessor-queue-owner.test.ts`

> R2-11: one owner filter in loadQueue, so the turnaround tile and the queue page agree.

**Data flow:** mocked prisma rows (two centres) → loadQueue(centreId, role) → GET /api/v1/marking-queue + My turnaround page (centre-scoped)

**Related files:**
- `lib/marking/load.ts`
- `app/api/v1/marking-queue/route.ts`
- `app/dashboard/assessor/turnaround/page.tsx`
- `app/dashboard/assessor/AssessorQueue.tsx`

---

**Step 12** — `tests/api/marking-claim-on-open.test.ts`

> AUD-logic-1: only opening an item claims it (WF-11); showing the first row on load does not.

**Data flow:** AssessorQueue / TutorMarkingQueue render (effects run inline) → POST /api/v1/marking-queue/claim or not (centre-scoped)

**Related files:**
- `app/dashboard/assessor/AssessorQueue.tsx`
- `app/dashboard/tutor/marking/TutorMarkingQueue.tsx`

---

**Step 13** — `tests/api/marking-claim.test.ts`

> A mark is released at most once, even when two releases race (review on #89).

**Related files:**
- `lib/marking/claim.ts`
- `lib/marking/load.ts`

---

**Step 14** — `tests/api/marking-queue.test.ts`

> The Assessor role and its marking queue: who may see it, how it sorts, rubric totals, release.

**Related files:**
- `lib/marking/queue.ts`
- `lib/marking/rubrics.ts`
- `app/api/v1/marking-queue/route.ts`
- `app/api/v1/marking-queue/marks/route.ts`
- `lib/rbac.ts`
- `lib/navigation.ts`

---

**Step 15** — `tests/assessor-queue.spec.ts`

> E2E: the Assessor signs in to the marking queue; other roles can't open it.

**Related files:**
- `app/dashboard/assessor/page.tsx`
- `app/api/v1/marking-queue/route.ts`

---
