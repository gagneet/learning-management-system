# FeatureTrace Tour: `notifications`

> **Auto-generated** by `repolens featuretrace map` from `@featuretrace:notifications` markers.
> Edit the markers in source files; re-run to refresh this tour.

---

## Quick Reference

| Aspect | Detail |
|--------|--------|
| Test files | `tests/api/consistency.test.ts` |
| Files in chain | 1 |

---

## Step-by-Step Walkthrough

### ⚙️ Service Layer

**Step 1** — `lib/notification-poll.ts`

> R2-14: the bell's poll stops on 401 (signed out or session expired) instead of failing every 30 s.

**Data flow:** GET /api/notifications every `every` ms → onData; 401 → stop + onUnauthorised (global)

**Related files:**
- `components/NotificationProvider.tsx`

---
