# FeatureTrace Tour: `tutor-courses`

> **Auto-generated** by `repolens featuretrace map` from `@featuretrace:tutor-courses` markers.
> Edit the markers in source files; re-run to refresh this tour.

---

## Quick Reference

| Aspect | Detail |
|--------|--------|
| Files in chain | 1 |

---

## Step-by-Step Walkthrough

### 🖥 Frontend Layer

**Step 1** — `app/dashboard/tutor/courses/page.tsx`

> My Courses (template B): the tutor's add-on courses with modules, lessons and enrolments.

**Data flow:** auth() → prisma.course (teacherId = me; module/lesson counts, latest enrolments) → table

**Related files:**
- `app/dashboard/tutor/lessons/page.tsx (Lesson Builder), app/courses/[slug]/page.tsx`

---
