# FeatureTrace Tour: `tutor-assessment-create`

> **Auto-generated** by `repolens featuretrace map` from `@featuretrace:tutor-assessment-create` markers.
> Edit the markers in source files; re-run to refresh this tour.

---

## Quick Reference

| Aspect | Detail |
|--------|--------|
| Files in chain | 2 |

---

## Step-by-Step Walkthrough

### 🖥 Frontend Layer

**Step 1** — `app/dashboard/tutor/assessments/create/page.tsx`

> Record a subject assessment (template F): my course students and courses → wizard.

**Data flow:** auth() → prisma (centre students enrolled in my courses, my courses) → AssessmentWizard → POST /api/v1/assessments

**Related files:**
- `components/dashboard/tutor/AssessmentWizard.tsx`

---

**Step 2** — `components/dashboard/tutor/AssessmentWizard.tsx`

> Record a subject assessment (template F wizard): student & course, metrics, review.

**Data flow:** create page props (centre students, my courses) → this wizard → POST /api/v1/assessments

**Related files:**
- `app/dashboard/tutor/assessments/create/page.tsx, components/templates/FormPage.tsx`

---
