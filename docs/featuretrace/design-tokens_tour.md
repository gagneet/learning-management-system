# FeatureTrace Tour: `design-tokens`

> **Auto-generated** by `repolens featuretrace map` from `@featuretrace:design-tokens` markers.
> Edit the markers in source files; re-run to refresh this tour.

---

## Quick Reference

| Aspect | Detail |
|--------|--------|
| Files in chain | 3 |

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

**Step 2** — `tests/api/contrast-tokens.test.ts`

> AUD-wcag-4: text colour pairs meet 4.5:1 (WCAG 1.4.3) in LIGHT, GRAY and DARK.

**Data flow:** tests → lib/design/tokens.ts (contrastRatio, readableOn, SERIES) · components/charts (StackedBars, gapTone) · static scan of young shell (global)

**Related files:**
- `lib/design/tokens.ts`
- `components/charts/StackedBars.tsx`
- `components/charts/scale.ts`

---

**Step 3** — `tests/api/design-tokens.test.ts`

> The AetherLearn redesign tokens (handoff README §Design tokens) are the single source for Tailwind and charts.

**Related files:**
- `lib/design/tokens.ts`
- `tailwind.config.ts`
- `app/fonts.ts`
- `app/globals.css`

---
