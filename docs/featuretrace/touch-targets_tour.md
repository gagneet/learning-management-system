# FeatureTrace Tour: `touch-targets`

> **Auto-generated** by `repolens featuretrace map` from `@featuretrace:touch-targets` markers.
> Edit the markers in source files; re-run to refresh this tour.

---

## Quick Reference

| Aspect | Detail |
|--------|--------|
| Files in chain | 1 |

---

## Step-by-Step Walkthrough

### 🧪 Test Layer

**Step 1** — `tests/touch-targets.spec.ts`

> E2E: on a tablet (iPad, touch) every control is at least 44×44 CSS px (UX-5).

**Data flow:** role login → page at 820×1180, hasTouch → measure buttons/links/inputs/selects → list offenders

**Related files:**
- `app/globals.css, components/ui/Card.tsx`

---
