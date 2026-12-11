# FeatureTrace Tour: `session-expiry`

> **Auto-generated** by `repolens featuretrace map` from `@featuretrace:session-expiry` markers.
> Edit the markers in source files; re-run to refresh this tour.

---

## Quick Reference

| Aspect | Detail |
|--------|--------|
| Test files | `tests/api/session-expiry.test.ts` |
| Files in chain | 3 |

---

## Step-by-Step Walkthrough

### ⚙️ Service Layer

**Step 1** — `lib/tutoring/session-expiry.ts`

> Closes LIVE sessions whose time is up (end + grace), so the day moves on: Home's Up next, the sidebar's

**Data flow:** proxy.ts (closeExpiredThrottled, before any page or API route; once a minute per process) + scripts/closeExpiredSessions.ts (cron)

**Related files:**
- `lib/tutoring/my-day.ts (sessionEnd)`
- `lib/help-requests-db.ts (NOT-10: moveHelpRequests)`
- `proxy.ts`
- `scripts/closeExpiredSessions.ts`

---

### 📜 Script Layer

**Step 2** — `scripts/closeExpiredSessions.ts`

> Cron job (every 5 min): close LIVE sessions past end + grace in every centre.

**Data flow:** cron → closeExpiredSessions() → Session LIVE → COMPLETED (global: every centre)

**Related files:**
- `lib/tutoring/session-expiry.ts`

---

### 🧪 Test Layer

**Step 3** — `tests/api/session-expiry.test.ts`

> A LIVE session closes itself once its time (plus a short grace) is up, so Home, the sidebar and students move on.

**Data flow:** tests → lib/tutoring/session-expiry.ts (sessionEnd, isExpired, closeExpiredSessions) (centre-scoped)

**Related files:**
- `lib/tutoring/session-expiry.ts`
- `scripts/closeExpiredSessions.ts`
- `proxy.ts`

---
