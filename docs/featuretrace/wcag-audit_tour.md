# FeatureTrace Tour: `wcag-audit`

> **Auto-generated** by `repolens featuretrace map` from `@featuretrace:wcag-audit` markers.
> Edit the markers in source files; re-run to refresh this tour.

---

## Quick Reference

| Aspect | Detail |
|--------|--------|
| Files in chain | 3 |

---

## Step-by-Step Walkthrough

### 🧪 Test Layer

**Step 1** — `tests/a11y-focus.spec.ts`

> E2E (AUD-wcag-1): the focus ring reads at 3:1 in Light, Gray and Dark; bell items show focus; focus never sits under the sticky top bar.

**Data flow:** role login → page → Tab / Shift+Tab → computed outline vs the ground behind it, focus rect vs header (global)

**Related files:**
- `app/globals.css`
- `components/NotificationBell.tsx`
- `components/shell/TopBar.tsx`
- `tests/api/focus-visible.test.ts`

---

**Step 2** — `tests/a11y.spec.ts`

> E2E: axe-core WCAG 2.2 AA checks on each role's main pages, in Light and Dark.

**Data flow:** role login → page → AxeBuilder (wcag2a/2aa/21a/21aa/22aa) → violations

**Related files:**
- `contexts/ThemeContext.tsx`
- `app/globals.css`
- `components/Header.tsx`

---

**Step 3** — `tests/api/focus-visible.test.ts`

> AUD-wcag-1: one solid focus ring (role ink; role pill on dark grounds) that reads at 3:1 in Light, Gray and Dark, and never sits under a sticky bar.

**Data flow:** tests → app/globals.css (:focus-visible, scroll-padding) · lib/design/tokens.ts (ROLE_TINTS, TIER_SURFACES) · components/NotificationBell.tsx · static scan of app/, components/ (global)

**Related files:**
- `app/globals.css`
- `lib/design/tokens.ts`
- `components/navigation/roleTint.ts`
- `components/shell/SideNav.tsx`

---
