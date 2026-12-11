# FeatureTrace Tour: `awards-catalogue`

> **Auto-generated** by `repolens featuretrace map` from `@featuretrace:awards-catalogue` markers.
> Edit the markers in source files; re-run to refresh this tour.

---

## Quick Reference

| Aspect | Detail |
|--------|--------|
| Test files | `tests/api/awards-catalogue.test.ts`, `tests/api/tutor-student-scope.test.ts, tests/api/awards-catalogue.test.ts` |
| Files in chain | 6 |

---

## Step-by-Step Walkthrough

### 🖥 Frontend Layer

**Step 1** — `app/dashboard/supervisor/rewards/catalogue/page.tsx`

> AUD-ui-3: "Prize catalogue": the centre's prizes, with add, edit, archive, put back, delete.

**Data flow:** auth() → rbac REWARD_CATALOGUE_MANAGE → parseListParams(AWARDS_SPEC) → awardsWhere (the caller's centre) → Award rows

**Related files:**
- `components/rewards/AwardForm.tsx, lib/rewards/catalogue.ts, lib/list-specs.ts (AWARDS_SPEC)`

---

**Step 2** — `components/rewards/AwardForm.tsx`

> AUD-ui-3: add or edit a prize; archive, put back or delete one.

**Data flow:** Prize catalogue → POST /api/v1/awards | PATCH, DELETE /api/v1/awards/[id] → router.refresh (centre-scoped)

**Related files:**
- `app/dashboard/supervisor/rewards/catalogue/page.tsx, lib/rewards/catalogue.ts`

---

### 🔌 Router Layer

**Step 3** — `app/api/v1/awards/[id]/route.ts`

> AUD-ui-3: read, change, archive or delete one prize (rbac, centre from the session, audited).

**Data flow:** GET → catalogueWhere (+ shelf only for students and parents) → Award (+ redemptions by redemptionWhere for deciders)

**Related files:**
- `lib/rewards/catalogue.ts, lib/rewards/redemptions.ts`

---

**Step 4** — `app/api/v1/awards/route.ts`

> AUD-ui-3: list (escaped search) and add prizes; rbac REWARD_CATALOGUE_MANAGE, centre from the session.

**Data flow:** GET /api/v1/awards?includeRedemptions=true → studentReadWhere → AwardRedemption (centre-scoped)

**Related files:**
- `lib/rewards/catalogue.ts`

---

### 🏛 Domain Layer

**Step 5** — `lib/rewards/catalogue.ts`

> AUD-ui-3: the rules for a centre's prizes (what a valid prize is, whose catalogue a user sees).

**Data flow:** POST/PATCH /api/v1/awards → parseAward → Award; routes and the catalogue page → catalogueWhere (centre-scoped)

**Related files:**
- `app/api/v1/awards/route.ts, app/api/v1/awards/[id]/route.ts`
- `app/dashboard/supervisor/rewards/catalogue/page.tsx, components/rewards/AwardForm.tsx`

---

### 🧪 Test Layer

**Step 6** — `tests/api/awards-catalogue.test.ts`

> AUD-ui-3: the prize catalogue (who may manage it, validation, centre, archive, screen).

**Data flow:** mocked session + Prisma → routes and pages → assertions on writes, audits and markup (centre-scoped)

**Related files:**
- `lib/rewards/catalogue.ts, app/api/v1/awards/route.ts, app/api/v1/awards/[id]/route.ts,`
- `app/dashboard/supervisor/rewards/catalogue/page.tsx`

---
