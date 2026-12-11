# FeatureTrace Tour: `reward-redemptions`

> **Auto-generated** by `repolens featuretrace map` from `@featuretrace:reward-redemptions` markers.
> Edit the markers in source files; re-run to refresh this tour.

---

## Quick Reference

| Aspect | Detail |
|--------|--------|
| Test files | `tests/api/award-redemptions.test.ts` |
| Files in chain | 6 |

---

## Step-by-Step Walkthrough

### 🖥 Frontend Layer

**Step 1** — `app/dashboard/supervisor/rewards/page.tsx`

> AUD-ui-2: "Rewards to hand out": prizes students chose (Waiting) and the ones decided (Done).

**Data flow:** auth() → rbac REWARD_REDEMPTION_DECIDE → AwardRedemption of the caller's centre (by the student's centre) → RedemptionDecision (centre-scoped)

**Related files:**
- `components/rewards/RedemptionDecision.tsx`
- `app/api/v1/award-redemptions/[id]/route.ts`
- `lib/rewards/redemptions.ts`

---

**Step 2** — `components/rewards/RedemptionDecision.tsx`

> AUD-ui-2: Hand out (confirm in place) or Turn down (reason) one prize request.

**Data flow:** Rewards to hand out → PATCH /api/v1/award-redemptions/[id] → router.refresh (centre-scoped)

**Related files:**
- `app/api/v1/award-redemptions/[id]/route.ts`
- `app/dashboard/supervisor/rewards/page.tsx`

---

### 🔌 Router Layer

**Step 3** — `app/api/v1/award-redemptions/[id]/route.ts`

> AUD-ui-2: the desk hands a prize out or turns it down (reject refunds the points once).

**Data flow:** PATCH → rbac REWARD_REDEMPTION_DECIDE → redemption in the caller's centre (else 404) → conditional PENDING flip

**Related files:**
- `lib/rewards/redemptions.ts`
- `lib/gamification-utils.ts`
- `app/dashboard/supervisor/rewards/page.tsx`

---

**Step 4** — `app/api/v1/awards/[id]/redeem/route.ts`

> A student spends points on a prize (deductXP, keyed by the redemption); the desk is told.

**Data flow:** POST → rbac REWARD_REDEEM → prize shop open, student and prize in the caller's centre → stock + redemption + deductXP

**Related files:**
- `lib/gamification-utils.ts`
- `lib/rewards/redemptions.ts`

---

### ⚙️ Service Layer

**Step 5** — `lib/rewards/redemptions.ts`

> AUD-ui-2: a prize chosen tells the front desk; handed out or turned down tells the student and parent.

**Data flow:** POST /api/v1/awards/[id]/redeem → tellDesk: REDEMPTION_WAITING to the centre's deciders (centre-scoped)

**Related files:**
- `app/api/v1/award-redemptions/[id]/route.ts`
- `app/api/v1/awards/[id]/redeem/route.ts`
- `app/dashboard/supervisor/rewards/page.tsx`
- `lib/notifications.ts (templates)`

---

### 🧪 Test Layer

**Step 6** — `tests/api/award-redemptions.test.ts`

> AUD-ui-2: deciding a redemption (centre, rbac, one decision, refund on reject, who is told).

**Data flow:** mocked session + Prisma → routes and page → assertions on writes, notices and markup (centre-scoped)

**Related files:**
- `app/api/v1/award-redemptions/[id]/route.ts, app/api/v1/awards/[id]/redeem/route.ts, lib/rewards/redemptions.ts`

---
