# FeatureTrace Tour: `tutoring-audit`

> **Auto-generated** by `repolens featuretrace map` from `@featuretrace:tutoring-audit` markers.
> Edit the markers in source files; re-run to refresh this tour.

---

## Quick Reference

| Aspect | Detail |
|--------|--------|
| Files in chain | 1 |

---

## Step-by-Step Walkthrough

### 🧪 Test Layer

**Step 1** — `tests/api/audit-coverage.test.ts`

> TC-10: every state-changing tutoring route writes an audit entry (lib/audit.ts).

**Data flow:** tests → scan app/api route files → each POST/PUT/PATCH/DELETE module calls an audit helper

**Related files:**
- `lib/audit.ts`
- `tests/api/tutoring-work-record.test.ts`

---
