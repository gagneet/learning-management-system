# FeatureTrace Tour: `tutor-promotion`

> **Auto-generated** by `repolens featuretrace map` from `@featuretrace:tutor-promotion` markers.
> Edit the markers in source files; re-run to refresh this tour.

---

## Quick Reference

| Aspect | Detail |
|--------|--------|
| Test files | `tests/api/promotion-wizard.test.ts` |
| Files in chain | 4 |

---

## Step-by-Step Walkthrough

### 🖥 Frontend Layer

**Step 1** — `app/dashboard/tutor/students/[studentId]/promote/PromoteStudentClient.tsx`

> Promotion wizard (template F): 1 evidence (placement, lessons, test and answers), 2 decision (record the result), 3 notify the family.

**Data flow:** placement + test + answers → POST /api/v1/promotion-tests/[id]/attempts (grades, promotes, notifies the student, audits)

**Related files:**
- `app/dashboard/tutor/students/[studentId]/promote/page.tsx`
- `lib/promotion-wizard.ts`
- `components/templates/FormPage.tsx (FormSection, SaveBar, StepHeader)`

---

**Step 2** — `app/dashboard/tutor/students/[studentId]/promote/page.tsx`

> Promotion wizard page (template F): centre check, placements, the centre's promotion tests.

**Data flow:** centre check → StudentAgeAssessment + resolvePromotionTests (centre curriculum) → PromoteStudentClient

**Related files:**
- `app/dashboard/tutor/students/[studentId]/promote/PromoteStudentClient.tsx`
- `lib/academic/curriculum.ts`

---

### 🏛 Domain Layer

**Step 3** — `lib/promotion-wizard.ts`

> The promotion wizard's words: outcome labels and the message the tutor can send the family.

**Data flow:** POST /api/v1/promotion-tests/[id]/attempts result → outcomeLabel / familyMessage → (optional) POST /api/v1/tutor-notes (EXTERNAL, parents see it)

**Related files:**
- `app/dashboard/tutor/students/[studentId]/promote/PromoteStudentClient.tsx`

---

### 🧪 Test Layer

**Step 4** — `tests/api/promotion-wizard.test.ts`

> Promotion wizard words: outcomes and the family note.

**Related files:**
- `lib/promotion-wizard.ts`

---
