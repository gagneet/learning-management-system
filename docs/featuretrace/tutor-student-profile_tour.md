# FeatureTrace Tour: `tutor-student-profile`

> **Auto-generated** by `repolens featuretrace map` from `@featuretrace:tutor-student-profile` markers.
> Edit the markers in source files; re-run to refresh this tour.

---

## Quick Reference

| Aspect | Detail |
|--------|--------|
| Files in chain | 2 |

---

## Step-by-Step Walkthrough

### 🖥 Frontend Layer

**Step 1** — `app/dashboard/tutor/students/[studentId]/StudentProfileClient.tsx`

> Tabs of a student's record: overview (subject level cards), plan, notes timeline, recognition, assessments, goals, strengths, activity.

**Data flow:** page.tsx props → tab in ?tab= (useUrlParam) → POST /api/v1/tutor-notes · /api/v1/student-traits → router.refresh

**Related files:**
- `app/dashboard/tutor/students/[studentId]/page.tsx`
- `components/tutoring/GiveStar.tsx`
- `lib/tutor-students.ts`

---

**Step 2** — `app/dashboard/tutor/students/[studentId]/page.tsx`

> A student's record (template C): header with levels and a star, subject level cards, notes timeline, plan and recognition history.

**Data flow:** tenancy guard → User + placements + notes + sessions (plan items) + stars + homework / attendance … → RecordHeader + StudentProfileClient (tabs in the URL) (centre-scoped)

**Related files:**
- `app/dashboard/tutor/students/[studentId]/StudentProfileClient.tsx`
- `components/tutoring/GiveStar.tsx`
- `lib/tutor-students.ts`
- `lib/rewards/load.ts (starsForStudent)`

---
