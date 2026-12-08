# FeatureTrace Tour: `marking-review`

> **Auto-generated** by `repolens featuretrace map` from `@featuretrace:marking-review` markers.
> Edit the markers in source files; re-run to refresh this tour.

---

## Quick Reference

| Aspect | Detail |
|--------|--------|
| Files in chain | 2 |

---

## Step-by-Step Walkthrough

### 🖥 Frontend Layer

**Step 1** — `components/exercises/AttemptReview.tsx`

> Shows staff exactly what a student answered on each question, against the key.

**Data flow:** marking page / homework grade page / assessor queue → reviewAnswers (lib/exercises.ts) → AttemptReview, times in the centre's zone (centre-scoped by the page)

**Related files:**
- `lib/exercises.ts`
- `app/dashboard/tutor/marking/page.tsx`
- `app/dashboard/tutor/homework/[id]/page.tsx`
- `app/dashboard/assessor/AssessorQueue.tsx`

---

### 🧪 Test Layer

**Step 2** — `tests/marking-queue.spec.ts`

> E2E: the marking queue (template D) shows the lesson and the student's answers, and its student links work.

**Data flow:** tutor browser → /dashboard/tutor/marking, /dashboard/tutor/homework/[id] (centre-scoped)

**Related files:**
- `app/dashboard/tutor/marking/page.tsx`
- `components/exercises/AttemptReview.tsx`

---
