# FeatureTrace Tour: `level-test-integrity`

> **Auto-generated** by `repolens featuretrace map` from `@featuretrace:level-test-integrity` markers.
> Edit the markers in source files; re-run to refresh this tour.

---

## Quick Reference

| Aspect | Detail |
|--------|--------|
| Test files | `tests/api/level-test-edit.test.ts`, `tests/api/level-test-integrity.test.ts`, `tests/api/tutor-student-scope.test.ts` |
| Files in chain | 5 |

---

## Step-by-Step Walkthrough

### 🔌 Router Layer

**Step 1** — `app/api/v1/promotion-tests/[id]/attempts/route.ts`

> Staff record a Level Test; one attempt at a time, cooldown after a fail; families never see per-question marking.

**Data flow:** tutor's promote screen → POST (lock placement, retryBlock, grade, promote, XP, notify, audit); GET → publicAttempt for non-staff (centre-scoped)

**Related files:**
- `lib/academic/promotion-attempt.ts`

---

**Step 2** — `app/api/v1/promotion-tests/[id]/route.ts`

> Families never see a Level Test's answer key or per-question marking.

**Data flow:** GET test → publicQuestions() for students and parents: no answer, hint or explanation (centre-scoped)

**Related files:**
- `lib/academic/promotion-attempt.ts`
- `lib/academic/level-test-edit.ts`
- `lib/academic/curriculum.ts`

---

**Step 3** — `app/api/v1/student-placements/[id]/route.ts`

> Families never see a Level Test's answer key or per-question marking.

**Data flow:** GET placement → promotionAttempts through publicAttempt for students and parents (centre-scoped)

**Related files:**
- `lib/academic/promotion-attempt.ts`

---

### 🏛 Domain Layer

**Step 4** — `lib/academic/promotion-attempt.ts`

> Level Test attempts: one at a time, a cooldown after a fail, and no per-question right/wrong for students or parents.

**Data flow:** prior attempts of the placement at its level → retryBlock (409 or null); stored attempt → publicAttempt for non-staff (centre-scoped)

**Related files:**
- `app/api/v1/promotion-tests/[id]/attempts/route.ts`
- `app/api/v1/student-placements/[id]/route.ts`

---

### 🧪 Test Layer

**Step 5** — `tests/api/level-test-integrity.test.ts`

> Level Test attempts: staff submit only, no per-question right/wrong for families, one attempt at a time, cooldown after a fail.

**Data flow:** mocked prisma → POST/GET /api/v1/promotion-tests/[id]/attempts, GET /api/v1/promotion-tests/[id] (centre-scoped)

**Related files:**
- `lib/academic/promotion-attempt.ts`
- `app/api/v1/promotion-tests/[id]/attempts/route.ts`

---
