# FeatureTrace Tour: `centre-time`

> **Auto-generated** by `repolens featuretrace map` from `@featuretrace:centre-time` markers.
> Edit the markers in source files; re-run to refresh this tour.

---

## Quick Reference

| Aspect | Detail |
|--------|--------|
| Files in chain | 2 |

---

## Step-by-Step Walkthrough

### 🧪 Test Layer

**Step 1** — `tests/api/format-in-zone.test.ts`

> Dates and times are shown in the centre's timezone and Australian format, whatever the server or browser zone is.

**Data flow:** tests → lib/academic/timezone.ts (formatInZone) (global)

**Related files:**
- `lib/academic/timezone.ts`
- `tasks/workflow/WF-1-centre-time-everywhere.md`

---

### 📦 Uncategorised (add `Layer:` to improve this tour)

**Step 2** — `lib/academic/timezone.ts`

> Pure timezone helpers (no Prisma, no Next server imports) so client components can use them.

---
