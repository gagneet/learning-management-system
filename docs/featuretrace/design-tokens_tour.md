# FeatureTrace Tour: `design-tokens`

> **Auto-generated** by `repolens featuretrace map` from `@featuretrace:design-tokens` markers.
> Edit the markers in source files; re-run to refresh this tour.

---

## Quick Reference

| Aspect | Detail |
|--------|--------|
| Files in chain | 2 |

---

## Step-by-Step Walkthrough

### 🔧 Config Layer

**Step 1** — `lib/design/tokens.ts`

> AetherLearn redesign tokens: one source for Tailwind utilities and for SVG chart fills.

**Data flow:** tokens → tailwind.config.ts (utilities) · components/charts/* and inline SVG (hex values)

**Related files:**
- `tailwind.config.ts`
- `app/globals.css`
- `app/fonts.ts`

---

### 🧪 Test Layer

**Step 2** — `tests/api/design-tokens.test.ts`

> The AetherLearn redesign tokens (handoff README §Design tokens) are the single source for Tailwind and charts.

**Related files:**
- `lib/design/tokens.ts`
- `tailwind.config.ts`
- `app/fonts.ts`
- `app/globals.css`

---
