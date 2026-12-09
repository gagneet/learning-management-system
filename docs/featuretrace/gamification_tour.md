# FeatureTrace Tour: `gamification`

> **Auto-generated** by `repolens featuretrace map` from `@featuretrace:gamification` markers.
> Edit the markers in source files; re-run to refresh this tour.

---

## Quick Reference

| Aspect | Detail |
|--------|--------|
| Tables | `Center` |
| Test files | `tests/api/gamification-settings.test.ts` |
| Files in chain | 16 |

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

**Step 4** — `app/api/academic/homework/[id]/route.ts`

> Homework grading pays XP via awardXP (idempotent per homework).

**Data flow:** TutorMarkingQueue → PATCH /api/v1/homework/[id] → markBlock → HomeworkAssignment GRADED → releaseClaim (centre-scoped)

**Related files:**
- `lib/gamification-utils.ts`
- `lib/marking/ownership-db.ts`

---

**Step 5** — `app/api/gamification/award-badge/route.ts`

> Staff award a catalogue badge (BadgeDefinition) to a student; idempotent, audited.

**Related files:**
- `lib/gamification-utils.ts, app/dashboard/student/gamification/page.tsx`

---

**Step 6** — `app/api/gamification/award-xp/route.ts`

> Staff manual XP award (TUTOR_RECOGNITION), audited.

**Related files:**
- `lib/gamification-utils.ts`

---

**Step 7** — `app/api/v1/award-redemptions/[id]/route.ts`

> Rejected redemption refunds XP via refundXP (once per redemption).

**Related files:**
- `lib/gamification-utils.ts`

---

**Step 8** — `app/api/v1/awards/[id]/redeem/route.ts`

> Redeeming spends XP via deductXP, keyed by the redemption.

**Related files:**
- `lib/gamification-utils.ts`

---

**Step 9** — `app/api/v1/promotion-tests/[id]/attempts/route.ts`

> Promotion test pays XP via awardXP (idempotent per attempt).

**Related files:**
- `lib/gamification-utils.ts`

---

### ⚙️ Service Layer

**Step 10** — `lib/gamification-settings.ts`

> Centre switch for rewards (XP, levels, badges) and the prize shop.

**Data flow:** Center.settings.gamification → readGamificationSettings → pages hide rewards / award routes refuse

**Related files:**
- `app/api/academic/centre-settings/gamification/route.ts, app/admin/settings/page.tsx`

---

**Step 11** — `lib/gamification-utils.ts`

> The single XP write path (award, spend, refund).

**Related files:**
- `lib/config/gamification.ts, app/api/gamification/award-xp/route.ts`

---

### 🔧 Config Layer

**Step 12** — `lib/config/gamification.ts`

> Single source of truth for XP amounts, the badge set (R2-6) and level maths.

**Related files:**
- `lib/gamification-utils.ts`

---

### 🧪 Test Layer

**Step 13** — `tests/api/gamification-routes.test.ts`

> Route rules: one XP write path, badge awards by definition, manual XP source.

**Related files:**
- `lib/gamification-utils.ts, app/api/gamification/award-badge/route.ts, app/api/gamification/award-xp/route.ts`

---

**Step 14** — `tests/api/gamification-settings.test.ts`

> Centre switch: rewards on/off and prize shop on/off (GAM-3a, for evaluation with and without gamification).

**Related files:**
- `lib/gamification-settings.ts, app/api/academic/centre-settings/gamification/route.ts`

---

**Step 15** — `tests/api/gamification-xp.test.ts`

> XP helper rules: one write path, idempotent per (student, source, event).

**Related files:**
- `lib/gamification-utils.ts, lib/config/gamification.ts`

---

**Step 16** — `tests/gamification-switch.centre.spec.ts`

> E2E: a centre admin turns rewards off and on; students and parents follow the switch.

**Data flow:** admin settings form → PUT /api/academic/centre-settings/gamification → student/parent pages

**Related files:**
- `components/GamificationSettingsForm.tsx, lib/gamification-settings.ts`

---
