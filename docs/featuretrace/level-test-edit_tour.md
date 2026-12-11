# FeatureTrace Tour: `level-test-edit`

> **Auto-generated** by `repolens featuretrace map` from `@featuretrace:level-test-edit` markers.
> Edit the markers in source files; re-run to refresh this tour.

---

## Quick Reference

| Aspect | Detail |
|--------|--------|
| Test files | `tests/api/level-test-edit.test.ts` |
| Files in chain | 4 |

---

## Step-by-Step Walkthrough

### 🖥 Frontend Layer

**Step 1** — `app/admin/assessments/[levelId]/LevelTestEditForm.tsx`

> Edit a Level Test: super admin for the platform test, centre leaders for their centre's copy.

**Data flow:** level page → Edit → PATCH /api/v1/promotion-tests/[id] → the test, or the centre's new copy (centre-scoped)

**Related files:**
- `app/admin/assessments/[levelId]/AssessmentLevelDetailClient.tsx`
- `app/api/v1/promotion-tests/[id]/route.ts`

---

### 🔌 Router Layer

**Step 2** — `app/api/v1/promotion-tests/[id]/route.ts`

> Edit a Level Test: super admin for the platform test, centre leaders for their centre's copy.

**Data flow:** PATCH → validateLevelTestEdit → platform row in place (SUPER_ADMIN) or the centre's copy (centre from the session); audited (centre-scoped)

**Related files:**
- `lib/academic/level-test-edit.ts`
- `lib/academic/curriculum.ts`

---

### 🏛 Domain Layer

**Step 3** — `lib/academic/level-test-edit.ts`

> Edit a Level Test: super admin for the platform test, centre leaders for their centre's copy.

**Data flow:** PATCH body → validateLevelTestEdit (well-formed questions, no hint/explanation, pass mark, time limit) → route (centre-scoped)

**Related files:**
- `app/api/v1/promotion-tests/[id]/route.ts`
- `app/admin/assessments/[levelId]/LevelTestEditForm.tsx`

---

### 🧪 Test Layer

**Step 4** — `tests/api/level-test-edit.test.ts`

> Edit a Level Test: super admin for the platform test, centre leaders for their centre's copy.

**Data flow:** mocked prisma → PATCH /api/v1/promotion-tests/[id] → validateLevelTestEdit (centre-scoped)

**Related files:**
- `lib/academic/level-test-edit.ts`
- `app/api/v1/promotion-tests/[id]/route.ts`

---
