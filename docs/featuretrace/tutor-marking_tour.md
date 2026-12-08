# FeatureTrace Tour: `tutor-marking`

> **Auto-generated** by `repolens featuretrace map` from `@featuretrace:tutor-marking` markers.
> Edit the markers in source files; re-run to refresh this tour.

---

## Quick Reference

| Aspect | Detail |
|--------|--------|
| Test files | `tests/api/tutor-marking-queue.test.ts` |
| Files in chain | 6 |

---

## Step-by-Step Walkthrough

### 🖥 Frontend Layer

**Step 1** — `app/dashboard/tutor/homework/[id]/page.tsx`

> One homework assignment as the selected item of the marking queue (template D detail pane).

**Data flow:** id → loadHomeworkRow (centre check, same rule as PATCH /api/v1/homework/[id]) + the tutor's queue → TutorMarkingQueue (this item selected)

**Related files:**
- `app/dashboard/tutor/marking/page.tsx`
- `app/dashboard/tutor/marking/TutorMarkingQueue.tsx`
- `lib/marking/tutor-load.ts`

---

**Step 2** — `app/dashboard/tutor/marking/TutorMarkingQueue.tsx`

> The tutor's marking queue on template D: oldest first | the work | score (rubric optional), feedback, save & next.

**Data flow:** rows (server) → select → lesson: POST /api/v1/student-placements/[id]/lesson-completions · homework: PATCH /api/v1/homework/[id]

**Related files:**
- `app/dashboard/tutor/marking/page.tsx`
- `app/dashboard/tutor/homework/[id]/page.tsx`
- `lib/marking/tutor-queue.ts`
- `app/dashboard/assessor/AssessorQueue.tsx (the designed instance)`

---

**Step 3** — `app/dashboard/tutor/marking/page.tsx`

> Marking queue (template D): student search across every kind, true totals, oldest-first items capped at 50, type pills in the URL.

**Data flow:** ?q=&type= → loadTutorMarking (tutor + centre scoped; WF-11: tutor-owned items only, held ones flagged) → TutorMarkingQueue; students to check on in the footer

**Related files:**
- `lib/marking/tutor-load.ts`
- `app/dashboard/tutor/marking/TutorMarkingQueue.tsx`
- `components/list/ListToolbar.tsx`

---

### 🏛 Domain Layer

**Step 4** — `lib/marking/tutor-load.ts`

> DB side of the tutor's marking queue: submitted lessons, unmarked paper and submitted homework, plus students to check on.

**Data flow:** tutor (centre-scoped) + ?q → AgeLessonCompletion · PaperWork · HomeworkAssignment (+ attempts → reviewAnswers) → TutorMarkRow[]

**Related files:**
- `lib/marking/tutor-queue.ts`
- `app/dashboard/tutor/marking/page.tsx`
- `app/dashboard/tutor/homework/[id]/page.tsx`

---

**Step 5** — `lib/marking/tutor-queue.ts`

> Pure logic for the tutor's marking queue: kinds, URL filter, oldest first, auto scores, the optional rubric.

**Data flow:** lib/marking/tutor-load.ts (DB → TutorMarkRow) → these helpers → TutorMarkingQueue (list, preview, mark panel)

**Related files:**
- `lib/marking/tutor-load.ts`
- `lib/marking/rubrics.ts`
- `app/dashboard/tutor/marking/TutorMarkingQueue.tsx`

---

### 🧪 Test Layer

**Step 6** — `tests/api/tutor-marking-queue.test.ts`

> Pure queue logic for the tutor's marking page: filters, oldest first, auto scores, optional rubric.

**Related files:**
- `lib/marking/tutor-queue.ts`

---
