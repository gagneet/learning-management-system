# FeatureTrace Tour: `catchups`

> **Auto-generated** by `repolens featuretrace map` from `@featuretrace:catchups` markers.
> Edit the markers in source files; re-run to refresh this tour.

---

## Quick Reference

| Aspect | Detail |
|--------|--------|
| Test files | `tests/api/catchups-withdraw.test.ts, tests/api/attendance-bulk-catchups.test.ts, tests/api/session-attendance-withdraw.test.ts` |
| Files in chain | 2 |

---

## Step-by-Step Walkthrough

### ⚙️ Service Layer

**Step 1** — `lib/catchups.ts`

> Catch-up packages: one per absence, made here only; withdrawn here when the student turns out to have attended.

**Data flow:** attendance routes (not while LIVE) / session end (ensureCatchUpsForSessions) / nightly job → ensureCatchUpForAbsence | withdrawCatchUpForAttendance → CatchUpPackage (centre-scoped: tenant from the attendance record)

**Related files:**
- `app/api/academic/attendance/bulk/route.ts`
- `app/api/academic/sessions/[sessionId]/attendance/route.ts`
- `scripts/generateCatchups.ts`
- `lib/tutoring/session-expiry.ts`
- `app/api/academic/sessions/[sessionId]/route.ts`

---

### 🧪 Test Layer

**Step 2** — `tests/api/catchups-withdraw.test.ts`

> WF-6: a catch-up made for an absence is withdrawn when the register is corrected to Present or Late, only while untouched.

**Data flow:** tests → lib/catchups.ts (withdrawCatchUpForAttendance) → CatchUpPackage (centre-scoped via the attendance record)

**Related files:**
- `lib/catchups.ts`
- `app/api/academic/attendance/bulk/route.ts`

---
