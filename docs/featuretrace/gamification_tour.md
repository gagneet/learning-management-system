# FeatureTrace Tour: `gamification`

> **Auto-generated** by `repolens featuretrace map` from `@featuretrace:gamification` markers.
> Edit the markers in source files; re-run to refresh this tour.

---

## Quick Reference

| Aspect | Detail |
|--------|--------|
| Tables | `Center` |
| Test files | `tests/api/gamification-settings.test.ts`, `tests/api/level-test-integrity.test.ts`, `tests/api/student-read-owner.test.ts`, `tests/api/tutor-student-scope.test.ts` |
| Files in chain | 12 |

---

## Step-by-Step Walkthrough

### 🖥 Frontend Layer

**Step 1** — `app/dashboard/student/gamification/page.tsx`

> The student's one rewards page ("My awards"): levels, mastery points + rules, badges, certificates, tutor stars, prize shelf. No leaderboard, no streak, no XP level.

**Data flow:** auth() → gamificationFor(centre) → Prisma (own rows) → lib/student-awards.ts → AwardsView

**Related files:**
- `lib/gamification-settings.ts`
- `lib/student-awards.ts`
- `components/student-awards/AwardsView.tsx`

---

**Step 2** — `components/GamificationSettingsForm.tsx`

> Admin switch: rewards on/off and prize shop on/off for this centre.

**Data flow:** this form → PUT /api/academic/centre-settings/gamification → Center.settings.gamification (centre-scoped)

**Related files:**
- `app/admin/settings/page.tsx, lib/gamification-settings.ts`

---

### 🔌 Router Layer

**Step 3** — `app/api/academic/centre-settings/gamification/route.ts`

> Read/update the centre's rewards switch (rewards on/off, prize shop on/off).

**Data flow:** admin settings page → GET/PUT /api/academic/centre-settings/gamification → Center.settings.gamification (centre-scoped)

**Related files:**
- `lib/gamification-settings.ts, app/admin/settings/page.tsx`

**Tables:** `Center`

---

**Step 4** — `app/api/v1/homework/[id]/route.ts`

> Homework grading pays XP via awardXP (idempotent per homework).

**Data flow:** GET /api/v1/homework/[id] → canReadStudent → HomeworkAssignment (centre-scoped)

**Related files:**
- `lib/gamification-utils.ts`

---

**Step 5** — `app/api/v1/promotion-tests/[id]/attempts/route.ts`

> Promotion test pays XP via awardXP (idempotent per attempt).

**Data flow:** tutor's promote screen → POST (lock placement, retryBlock, grade, applyPromotion, notify, audit; paper score → decided now if the recorder owns marking, else PENDING for the assessor); GET → publicAttempt for non-staff (centre-scoped)

**Related files:**
- `lib/gamification-utils.ts`
- `lib/academic/promotion-attempt.ts`

---

### ⚙️ Service Layer

**Step 6** — `lib/gamification-settings.ts`

> Centre switch for rewards (XP, levels, badges) and the prize shop.

**Data flow:** Center.settings.gamification → readGamificationSettings → pages hide rewards / award routes refuse

**Related files:**
- `app/api/academic/centre-settings/gamification/route.ts, app/admin/settings/page.tsx`

---

**Step 7** — `lib/gamification-utils.ts`

> The single XP write path (award, spend, refund).

**Related files:**
- `lib/config/gamification.ts`

---

### 🔧 Config Layer

**Step 8** — `lib/config/gamification.ts`

> Single source of truth for XP amounts, the badge set (R2-6) and level maths.

**Related files:**
- `lib/gamification-utils.ts`

---

### 🧪 Test Layer

**Step 9** — `tests/api/gamification-routes.test.ts`

> Route rule: one XP write path (badges and points are never hand-awarded; AUD-simplify-2 removed award-badge/award-xp).

**Related files:**
- `lib/gamification-utils.ts`

---

**Step 10** — `tests/api/gamification-settings.test.ts`

> Centre switch: rewards on/off and prize shop on/off (GAM-3a, for evaluation with and without gamification).

**Related files:**
- `lib/gamification-settings.ts, app/api/academic/centre-settings/gamification/route.ts`

---

**Step 11** — `tests/api/gamification-xp.test.ts`

> XP helper rules: one write path, idempotent per (student, source, event).

**Related files:**
- `lib/gamification-utils.ts, lib/config/gamification.ts`

---

**Step 12** — `tests/gamification-switch.centre.spec.ts`

> E2E: a centre admin turns rewards off and on; students and parents follow the switch.

**Data flow:** admin settings form → PUT /api/academic/centre-settings/gamification → student/parent pages

**Related files:**
- `components/GamificationSettingsForm.tsx, lib/gamification-settings.ts`

---
