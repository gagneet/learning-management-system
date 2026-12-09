# FeatureTrace Tour: `student-awards`

> **Auto-generated** by `repolens featuretrace map` from `@featuretrace:student-awards` markers.
> Edit the markers in source files; re-run to refresh this tour.

---

## Quick Reference

| Aspect | Detail |
|--------|--------|
| Test files | `tests/api/student-awards.test.ts` |
| Files in chain | 6 |

---

## Step-by-Step Walkthrough

### 🖥 Frontend Layer

**Step 1** — `app/dashboard/student/awards/page.tsx`

> "My prizes": the prize shelf plus what the student chose and whether the desk has it ready (AwardRedemption.status).

**Data flow:** auth() → gamificationFor(centre).prizeShop (else a page that says there is no shop, R2-9) → Prisma (own redemptions, centre prizes) → PrizeShelf + history

**Related files:**
- `components/student-awards/AwardsView.tsx (PrizeShelf)`
- `lib/student-awards.ts`
- `app/api/v1/awards/[id]/redeem/route.ts`

---

**Step 2** — `app/dashboard/student/gamification/page.tsx`

> Loads the student's own rows and shapes them with lib/student-awards.ts; 404 while the centre's rewards are off.

**Data flow:** auth() → gamificationFor(centre) → Prisma (own rows) → lib/student-awards.ts → AwardsView

**Related files:**
- `lib/gamification-settings.ts`
- `lib/student-awards.ts`
- `components/student-awards/AwardsView.tsx`

---

**Step 3** — `components/student-awards/AwardsView.tsx`

> "My awards": subject level cards, mastery points + rules, badge grid, certificates, tutor stars, prize shelf.

**Data flow:** AwardsViewData (app/dashboard/student/gamification/page.tsx) → sections; no XP level, no leaderboard, no streak

**Related files:**
- `design_handoff_aetherlearn/designs/Student Awards.dc.html`
- `lib/student-awards.ts`
- `components/student-awards/ChoosePrizeButton.tsx`

---

**Step 4** — `components/student-awards/ChoosePrizeButton.tsx`

> "Choose" on the prize shelf: redeems through POST /api/v1/awards/[id]/redeem, then reloads the shelf.

**Data flow:** click → POST /api/v1/awards/[id]/redeem (server checks balance, stock, centre, prize-shop switch) → reload

**Related files:**
- `components/student-awards/AwardsView.tsx`
- `app/api/v1/awards/[id]/redeem/route.ts`

---

### 🏛 Domain Layer

**Step 5** — `lib/student-awards.ts`

> Shaping for the student's awards page: badges (no streaks), certificates, prize shelf states.

**Data flow:** app/dashboard/student/gamification/page.tsx (Prisma rows) → these functions → components/student-awards/AwardsView.tsx

**Related files:**
- `app/dashboard/student/gamification/page.tsx`
- `app/dashboard/student/awards/page.tsx`
- `docs/research/gamification-young-learners.md (§3–4: mastery points, no streaks, no ranks)`

---

### 🧪 Test Layer

**Step 6** — `tests/api/student-awards.test.ts`

> Shaping for "My awards": badge grid without streaks, prize states, certificates, redemption labels.

**Related files:**
- `lib/student-awards.ts`
- `components/student-awards/AwardsView.tsx`

---
