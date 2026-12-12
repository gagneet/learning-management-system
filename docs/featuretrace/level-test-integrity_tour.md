# FeatureTrace Tour: `level-test-integrity`

> **Auto-generated** by `repolens featuretrace map` from `@featuretrace:level-test-integrity` markers.
> Edit the markers in source files; re-run to refresh this tour.

---

## Quick Reference

| Aspect | Detail |
|--------|--------|
| Test files | `tests/api/level-test-edit.test.ts`, `tests/api/level-test-integrity.test.ts`, `tests/api/paper-level-test.test.ts`, `tests/api/student-read-owner.test.ts`, `tests/api/tutor-student-scope.test.ts` |
| Files in chain | 7 |

---

## Step-by-Step Walkthrough

### 🔌 Router Layer

**Step 1** — `app/api/v1/promotion-tests/[id]/attempts/route.ts`

> Staff record a Level Test; one attempt at a time, cooldown after a fail; families never see per-question marking.

**Data flow:** tutor's promote screen → POST (lock placement, retryBlock, grade, applyPromotion, notify, audit; paper score → decided now if the recorder owns marking, else PENDING for the assessor); GET → publicAttempt for non-staff (centre-scoped)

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

**Step 4** — `lib/academic/promotion-attempt-db.ts`

> One promotion path for every Level Test: online (graded on submit) or paper (decided when the mark is released).

**Data flow:** graded attempt → applyPromotion (placement row lock, next level, history, XP) → notify ASSESSMENT_PROMOTED; released paper mark → settlePaperAttempt (centre-scoped)

**Related files:**
- `lib/academic/promotion-attempt.ts`
- `app/api/v1/promotion-tests/[id]/attempts/route.ts`
- `lib/marking/load.ts`

---

**Step 5** — `lib/academic/promotion-attempt.ts`

> Level Test attempts: one at a time, a cooldown after a fail, and no per-question right/wrong for students or parents.

**Data flow:** prior attempts of the placement at its level → retryBlock (409 or null); stored attempt → publicAttempt for non-staff (centre-scoped)

**Related files:**
- `app/api/v1/promotion-tests/[id]/attempts/route.ts`
- `app/api/v1/student-placements/[id]/route.ts`

---

### 🧪 Test Layer

**Step 6** — `tests/api/level-test-integrity.test.ts`

> Level Test attempts: staff submit only, no per-question right/wrong for families, one attempt at a time, cooldown after a fail.

**Data flow:** mocked prisma → POST/GET /api/v1/promotion-tests/[id]/attempts, GET /api/v1/promotion-tests/[id] (centre-scoped)

**Related files:**
- `lib/academic/promotion-attempt.ts`
- `app/api/v1/promotion-tests/[id]/attempts/route.ts`

---

**Step 7** — `tests/api/paper-level-test.test.ts`

> A paper-marked Level Test: the tutor's score is kept, and releasing the mark decides it and promotes on a pass (AUD-logic-2).

**Data flow:** mocked prisma → POST /api/v1/promotion-tests/[id]/attempts (paper score kept, PENDING) → settlePaperAttempt (outcome, promotion, XP, notify) (centre-scoped)

**Related files:**
- `lib/academic/promotion-attempt.ts`
- `lib/academic/promotion-attempt-db.ts`
- `lib/marking/load.ts`

---
