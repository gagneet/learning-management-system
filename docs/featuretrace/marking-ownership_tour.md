# FeatureTrace Tour: `marking-ownership`

> **Auto-generated** by `repolens featuretrace map` from `@featuretrace:marking-ownership` markers.
> Edit the markers in source files; re-run to refresh this tour.

---

## Quick Reference

| Aspect | Detail |
|--------|--------|
| Test files | `tests/api/marking-ownership.test.ts`, `tests/api/student-read-owner.test.ts` |
| Files in chain | 7 |

---

## Step-by-Step Walkthrough

### 🔌 Router Layer

**Step 1** — `app/api/v1/homework/[id]/route.ts`

> Homework grading by staff: refused when the assessor owns it (flagged) or someone else's draft holds it.

**Data flow:** TutorMarkingQueue → PATCH /api/v1/homework/[id] → markBlock → HomeworkAssignment GRADED → releaseClaim (centre-scoped)

**Related files:**
- `lib/marking/ownership-db.ts`

---

**Step 2** — `app/api/v1/marking-queue/claim/route.ts`

> POST: opening an item to mark claims it (an empty draft WorkMark), so the other queue shows "Being marked by …".

**Data flow:** TutorMarkingQueue / AssessorQueue (item opened) → POST /api/v1/marking-queue/claim → tutorMarkSource | findSource → claimItem → audit (centre from session only)

**Related files:**
- `lib/marking/ownership-db.ts`
- `lib/marking/tutor-load.ts`
- `lib/marking/load.ts`

---

**Step 3** — `app/api/v1/marking-queue/flag/route.ts`

> OPS-10 POST: a tutor sends their own lesson or homework to the assessor for a second opinion.

**Data flow:** TutorMarkingQueue ("Send to an assessor" ticked) → POST /api/v1/marking-queue/flag → tutorMarkSource (tutor's own,

**Related files:**
- `lib/marking/ownership-db.ts`
- `app/api/v1/marking-queue/claim/route.ts`

---

**Step 4** — `app/api/v1/student-placements/[id]/lesson-completions/route.ts`

> Marking a submitted lesson (MARKED / NEEDS_REVISION): refused when the assessor owns it or someone else's draft holds it.

**Data flow:** TutorMarkingQueue → POST lesson-completions → markBlock (existing completion) → upsert → releaseClaim (centre-scoped)

**Related files:**
- `lib/marking/ownership-db.ts`

---

### 🏛 Domain Layer

**Step 5** — `lib/marking/ownership-db.ts`

> DB side of ownership: does the centre have an assessor, the item's draft, guard a mark, claim on open.

**Data flow:** claim route / marks route / tutor marking routes → markState (User count + WorkMark) → markBlock | claimItem | releaseClaim (centre-scoped)

**Related files:**
- `lib/marking/ownership.ts`
- `app/api/v1/marking-queue/claim/route.ts`
- `app/api/academic/paper-work/[id]/route.ts`
- `app/api/v1/homework/[id]/route.ts`
- `app/api/v1/student-placements/[id]/lesson-completions/route.ts`

---

**Step 6** — `lib/marking/ownership.ts`

> Who marks each queued item (WF-11 simple rule), who may mark it, and when a draft holds it.

**Data flow:** lib/marking/ownership-db.ts + load.ts + tutor-load.ts (centre-scoped rows) → markOwner / roleMayMark / claimHolder → queues and routes

**Related files:**
- `lib/marking/ownership-db.ts`
- `lib/marking/load.ts`
- `lib/marking/tutor-load.ts`

---

### 🧪 Test Layer

**Step 7** — `tests/api/marking-ownership.test.ts`

> One owner per item to mark (WF-11): routing rule, claims, the rubric by strand, auto-marked items.

**Data flow:** pure rules (lib/marking/ownership.ts) + claim / marks routes with mocked auth and DB (centre-scoped)

**Related files:**
- `lib/marking/ownership.ts`
- `lib/marking/ownership-db.ts`
- `app/api/v1/marking-queue/claim/route.ts`
- `app/api/v1/marking-queue/marks/route.ts`
- `lib/marking/rubrics.ts`

---
