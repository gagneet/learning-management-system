# FeatureTrace Tour: `tutor-resources`

> **Auto-generated** by `repolens featuretrace map` from `@featuretrace:tutor-resources` markers.
> Edit the markers in source files; re-run to refresh this tour.

---

## Quick Reference

| Aspect | Detail |
|--------|--------|
| Files in chain | 3 |

---

## Step-by-Step Walkthrough

### 🖥 Frontend Layer

**Step 1** — `app/dashboard/tutor/resources/assessments/page.tsx`

> Assessment tools (template B): the centre's marking rubrics, and the ways to record an assessment.

**Data flow:** auth() → prisma.assessmentRubric (course in my centre) → table

**Related files:**
- `app/dashboard/tutor/resources/page.tsx, app/dashboard/tutor/assessments/create/page.tsx, app/dashboard/tutor/assessment/page.tsx`

---

**Step 2** — `app/dashboard/tutor/resources/page.tsx`

> Teaching resources hub (template B): Lesson Templates and Assessment Tools, with their counts.

**Data flow:** auth() → prisma counts (my session templates, centre rubrics) → two link cards

**Related files:**
- `app/dashboard/tutor/resources/templates/page.tsx`
- `app/dashboard/tutor/resources/assessments/page.tsx`

---

**Step 3** — `app/dashboard/tutor/resources/templates/page.tsx`

> Lesson templates (template B): the tutor's recurring session structures.

**Data flow:** auth() → prisma.sessionTemplate (tutorId = me) → table

**Related files:**
- `app/dashboard/tutor/resources/page.tsx`

---
