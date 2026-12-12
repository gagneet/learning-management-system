# FeatureTrace Tour: `request-cache`

> **Auto-generated** by `repolens featuretrace map` from `@featuretrace:request-cache` markers.
> Edit the markers in source files; re-run to refresh this tour.

---

## Quick Reference

| Aspect | Detail |
|--------|--------|
| Test files | `tests/api/request-cache.test.ts` |
| Files in chain | 2 |

---

## Step-by-Step Walkthrough

### ⚙️ Service Layer

**Step 1** — `lib/request-cache.ts`

> AUD-performance-7 (P-L4): rows that several parts of one server render read are read once.

**Data flow:** centreId → Center (timezone, settings) for centreTimezone, closeSettingsFor, supervisorMoneyFor, gamificationFor,

**Related files:**
- `lib/academic/route-helpers.ts, lib/tutoring/close-settings.ts, lib/supervisor-money.ts, lib/auth.ts`

---

### 🧪 Test Layer

**Step 2** — `tests/api/request-cache.test.ts`

> AUD-performance-7 (P-L4): one Center row and one "me" row per server render.

**Data flow:** tests → lib/request-cache.ts (centreRow, studentMe) via centreTimezone, closeSettingsFor, supervisorMoneyFor,

**Related files:**
- `lib/request-cache.ts`

---
