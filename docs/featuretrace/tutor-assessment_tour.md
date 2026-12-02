# FeatureTrace Tour: `tutor-assessment`

> **Auto-generated** by `repolens featuretrace map` from `@featuretrace:tutor-assessment` markers.
> Edit the markers in source files; re-run to refresh this tour.

---

## Quick Reference

| Aspect | Detail |
|--------|--------|
| Files in chain | 4 |

---

## Step-by-Step Walkthrough

### 🖥 Frontend Layer

**Step 1** — `app/dashboard/tutor/students/[studentId]/assessment/TutorAssessmentView.tsx`

> A student's subject assessment results (template C body): level vs age chart, one card per subject with lessons, promotion attempts and level history.

**Data flow:** page.tsx (placements as JSON) → level chart (DivergingBars) + subject cards → promote link when ready

**Related files:**
- `app/dashboard/tutor/students/[studentId]/assessment/page.tsx`
- `app/dashboard/tutor/students/[studentId]/assessment/StudentAssessmentClient.tsx (the student's own view; types shared)`
- `lib/tutor-students.ts (levelBand, subjectShort)`

---

**Step 2** — `app/dashboard/tutor/students/[studentId]/assessment/page.tsx`

> Tutor view of a student's tuition assessment (template C): header, level vs age chart, subject results.

**Data flow:** centre check → StudentAgeAssessment (+ lessons, attempts, history) → TutorAssessmentView

**Related files:**
- `app/dashboard/tutor/students/[studentId]/assessment/TutorAssessmentView.tsx`
- `app/dashboard/tutor/students/[studentId]/assessment/report/page.tsx`

---

**Step 3** — `app/dashboard/tutor/students/[studentId]/assessment/report/AssessmentReportClient.tsx`

> Printable assessment progress report (template H): summary, per-subject detail with the 25-lesson grid, meeting notes on paper.

**Data flow:** report/page.tsx (placements, profile; staff in the centre or the student's parent) → DocPage → window.print / copy link for the parent

**Related files:**
- `app/dashboard/tutor/students/[studentId]/assessment/report/page.tsx`
- `components/templates/DocPage.tsx`

---

**Step 4** — `app/dashboard/tutor/students/[studentId]/assessment/report/page.tsx`

> Printable assessment report (template H): staff in the student's centre, or the student's parent.

**Data flow:** RBAC + centre / parent check → StudentAgeAssessment (+ lessons, attempts, history) → AssessmentReportClient

**Related files:**
- `app/dashboard/tutor/students/[studentId]/assessment/report/AssessmentReportClient.tsx`

---
