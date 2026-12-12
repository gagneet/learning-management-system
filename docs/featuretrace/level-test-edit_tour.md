# FeatureTrace Tour: `level-test-edit`

> **Auto-generated** by `repolens featuretrace map` from `@featuretrace:level-test-edit` markers.
> Edit the markers in source files; re-run to refresh this tour.

---

## Quick Reference

| Aspect | Detail |
|--------|--------|
| Test files | `tests/api/level-test-create.test.ts`, `tests/api/level-test-edit.test.ts` |
| Files in chain | 6 |

---

## Step-by-Step Walkthrough

### 🖥 Frontend Layer

**Step 1** — `app/admin/assessments/[levelId]/LevelTestEditForm.tsx`

> Add or edit a Level Test: super admin for the platform test, centre leaders for their centre's copy.

**Data flow:** level page → Add (POST /api/v1/promotion-tests) or Edit (PATCH /api/v1/promotion-tests/[id]) → the test, or the centre's new copy (centre-scoped)

**Related files:**
- `app/admin/assessments/[levelId]/AssessmentLevelDetailClient.tsx`
- `app/api/v1/promotion-tests/route.ts`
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

**Step 3** — `app/api/v1/promotion-tests/route.ts`

> Add a Level Test: super admin for the platform, centre leaders for their centre (AUD-logic-4).

**Data flow:** Add form → POST → validateLevelTestCreate → agePromotionTest.create, owner from the session (centre-scoped)

**Related files:**
- `lib/academic/level-test-edit.ts`
- `app/admin/assessments/[levelId]/LevelTestEditForm.tsx`

---

### 🏛 Domain Layer

**Step 4** — `lib/academic/level-test-edit.ts`

> Edit a Level Test: super admin for the platform test, centre leaders for their centre's copy.

**Data flow:** POST body → validateLevelTestCreate, PATCH body → validateLevelTestEdit (well-formed questions, no hint/explanation, pass mark, time limit) → route (centre-scoped)

**Related files:**
- `app/api/v1/promotion-tests/[id]/route.ts`
- `app/admin/assessments/[levelId]/LevelTestEditForm.tsx`

---

### 🧪 Test Layer

**Step 5** — `tests/api/level-test-create.test.ts`

> Add a Level Test: super admin for the platform, centre leaders for their centre (AUD-logic-4).

**Data flow:** mocked prisma → POST /api/v1/promotion-tests → validateLevelTestCreate (centre-scoped)

**Related files:**
- `lib/academic/level-test-edit.ts`
- `app/api/v1/promotion-tests/route.ts`

---

**Step 6** — `tests/api/level-test-edit.test.ts`

> Edit a Level Test: super admin for the platform test, centre leaders for their centre's copy.

**Data flow:** mocked prisma → PATCH /api/v1/promotion-tests/[id] → validateLevelTestEdit (centre-scoped)

**Related files:**
- `lib/academic/level-test-edit.ts`
- `app/api/v1/promotion-tests/[id]/route.ts`

---
