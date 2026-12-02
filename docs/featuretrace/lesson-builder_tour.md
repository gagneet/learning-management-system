# FeatureTrace Tour: `lesson-builder`

> **Auto-generated** by `repolens featuretrace map` from `@featuretrace:lesson-builder` markers.
> Edit the markers in source files; re-run to refresh this tour.

---

## Quick Reference

| Aspect | Detail |
|--------|--------|
| Files in chain | 2 |

---

## Step-by-Step Walkthrough

### 🖥 Frontend Layer

**Step 1** — `app/dashboard/tutor/lessons/LessonBuilderClient.tsx`

> Lesson Builder workspace (template E): scope + lessons (with each lesson's exercises) | the plan

**Data flow:** lessons page (courses → modules → lessons + plan + exercises) → this builder → POST /api/lesson-builder → router.refresh

**Related files:**
- `app/dashboard/tutor/lessons/page.tsx, components/lesson-plans/LessonPlanPreview.tsx, lib/lesson-plans.ts`

---

**Step 2** — `app/dashboard/tutor/lessons/page.tsx`

> Lesson Builder: my (or my centre's) courses → modules → lessons with plans and exercises.

**Data flow:** auth() → prisma.course (TEACHER: own; centre staff: centre; SUPER_ADMIN: all) → LessonBuilderClient

**Related files:**
- `app/dashboard/tutor/lessons/LessonBuilderClient.tsx, app/api/lesson-builder/route.ts`

---
