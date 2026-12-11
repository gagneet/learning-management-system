# FeatureTrace Tour: `reward-redemptions`

> **Auto-generated** by `repolens featuretrace map` from `@featuretrace:reward-redemptions` markers.
> Edit the markers in source files; re-run to refresh this tour.

---

## Quick Reference

| Aspect | Detail |
|--------|--------|
| Test files | `tests/api/award-redemptions.test.ts`, `tests/api/award-redemptions.test.ts, tests/api/tutor-student-scope.test.ts` |
| Files in chain | 8 |

---

## Step-by-Step Walkthrough

### 🖥 Frontend Layer

**Step 1** — `app/dashboard/supervisor/rewards/page.tsx`

> AUD-ui-2: "Rewards to hand out" for centre admins and supervisors.

**Data flow:** searchParams → RewardsToHandOut (rbac REWARD_REDEMPTION_DECIDE, redemptionWhere) (centre-scoped)

**Related files:**
- `components/rewards/RewardsToHandOut.tsx`

---

**Step 2** — `app/dashboard/tutor/rewards/page.tsx`

> AUD-ui-2b: "Rewards to hand out" for tutors (owner, 2026-12-11).

**Data flow:** searchParams → RewardsToHandOut (rbac REWARD_REDEMPTION_DECIDE, redemptionWhere) (centre-scoped)

**Related files:**
- `components/rewards/RewardsToHandOut.tsx`

---

**Step 3** — `components/rewards/RedemptionDecision.tsx`

> AUD-ui-2: Hand out (confirm in place) or Turn down (reason) one prize request.

**Data flow:** Rewards to hand out → PATCH /api/v1/award-redemptions/[id] → router.refresh (centre-scoped)

**Related files:**
- `app/api/v1/award-redemptions/[id]/route.ts`
- `components/rewards/RewardsToHandOut.tsx`

---

**Step 4** — `components/rewards/RewardsToHandOut.tsx`

> AUD-ui-2 (+2b): "Rewards to hand out": prizes students chose (Waiting) and the ones decided (Done).

**Data flow:** auth() → rbac REWARD_REDEMPTION_DECIDE → AwardRedemption by redemptionWhere (the caller's centre) → RedemptionDecision (centre-scoped)

**Related files:**
- `app/dashboard/supervisor/rewards/catalogue/page.tsx (Prize catalogue link, REWARD_CATALOGUE_MANAGE only)`
- `app/dashboard/supervisor/rewards/page.tsx, app/dashboard/tutor/rewards/page.tsx (the same screen, own tab links)`
- `components/rewards/RedemptionDecision.tsx`
- `app/api/v1/award-redemptions/[id]/route.ts`
- `lib/rewards/redemptions.ts`

---

### 🔌 Router Layer

**Step 5** — `app/api/v1/award-redemptions/[id]/route.ts`

> AUD-ui-2: the desk hands a prize out or turns it down (reject refunds the points once).

**Data flow:** PATCH → rbac REWARD_REDEMPTION_DECIDE (admins, supervisors, tutors) → redemptionWhere (else 404) → conditional PENDING flip

**Related files:**
- `lib/rewards/redemptions.ts`
- `lib/gamification-utils.ts`
- `components/rewards/RewardsToHandOut.tsx`

---

**Step 6** — `app/api/v1/awards/[id]/redeem/route.ts`

> A student spends points on a prize (deductXP, keyed by the redemption); the desk is told.

**Data flow:** POST → rbac REWARD_REDEEM → prize shop open, student and prize in the caller's centre → stock + redemption + deductXP

**Related files:**
- `lib/gamification-utils.ts`
- `lib/rewards/redemptions.ts`

---

### ⚙️ Service Layer

**Step 7** — `lib/rewards/redemptions.ts`

> AUD-ui-2 (+2b tutors): a prize chosen tells the desk and the student's tutors; handed out or turned down tells the student and parent.

**Data flow:** POST /api/v1/awards/[id]/redeem → tellDesk: REDEMPTION_WAITING to the centre's admins and supervisors + the student's own tutors (centre-scoped)

**Related files:**
- `app/api/v1/award-redemptions/[id]/route.ts`
- `app/api/v1/awards/[id]/redeem/route.ts`
- `components/rewards/RewardsToHandOut.tsx (supervisor and tutor screens)`
- `lib/tutor-students.ts (studentTutorWhere)`
- `lib/notifications.ts (templates)`

---

### 🧪 Test Layer

**Step 8** — `tests/api/award-redemptions.test.ts`

> AUD-ui-2 (+2b tutors): deciding a redemption (centre, rbac, one decision, refund on reject, who is told).

**Data flow:** mocked session + Prisma → routes and page → assertions on writes, notices and markup (centre-scoped)

**Related files:**
- `app/api/v1/award-redemptions/[id]/route.ts, app/api/v1/awards/[id]/redeem/route.ts, lib/rewards/redemptions.ts`

---
