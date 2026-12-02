# FeatureTrace Tour: `wcag-audit`

> **Auto-generated** by `repolens featuretrace map` from `@featuretrace:wcag-audit` markers.
> Edit the markers in source files; re-run to refresh this tour.

---

## Quick Reference

| Aspect | Detail |
|--------|--------|
| Files in chain | 1 |

---

## Step-by-Step Walkthrough

### 🧪 Test Layer

**Step 1** — `tests/a11y.spec.ts`

> E2E: axe-core WCAG 2.2 AA checks on each role's main pages, in Light and Dark.

**Data flow:** role login → page → AxeBuilder (wcag2a/2aa/21a/21aa/22aa) → violations

**Related files:**
- `contexts/ThemeContext.tsx`
- `app/globals.css`
- `components/Header.tsx`

---
