# FeatureTrace Tour: `wcag-audit`

> **Auto-generated** by `repolens featuretrace map` from `@featuretrace:wcag-audit` markers.
> Edit the markers in source files; re-run to refresh this tour.

---

## Quick Reference

| Aspect | Detail |
|--------|--------|
| Files in chain | 5 |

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

**Step 2** — `tests/a11y-reflow.spec.ts`

> E2E (AUD-wcag-2, WCAG 1.4.10 Reflow): the M3 staff pages do not scroll sideways at 320 px; wide tables scroll inside their region.

**Data flow:** role login → page at 320 px → document scrollWidth, region scrollWidth (global)

**Related files:**
- `tests/api/reflow-320.test.ts`
- `components/templates/DataTable.tsx`
- `components/ui/Segmented.tsx`
- `components/charts/StackedBars.tsx`

---

**Step 3** — `tests/a11y.spec.ts`

> E2E: axe-core WCAG 2.2 AA checks on every demo role's main pages, at 1440, 390 and 320 px, in Light, Gray and Dark.

**Data flow:** role login → page → theme classes on <html> → AxeBuilder (wcag2a/2aa/21a/21aa/22aa) → violations; 320 px also checks reflow (global)

**Related files:**
- `contexts/ThemeContext.tsx`
- `app/globals.css`
- `components/Header.tsx`

---

**Step 4** — `tests/api/focus-visible.test.ts`

> AUD-wcag-1: one solid focus ring (role ink; role pill on dark grounds) that reads at 3:1 in Light, Gray and Dark, and never sits under a sticky bar.

**Data flow:** tests → app/globals.css (:focus-visible, scroll-padding) · lib/design/tokens.ts (ROLE_TINTS, TIER_SURFACES) · components/NotificationBell.tsx · static scan of app/, components/ (global)

**Related files:**
- `app/globals.css`
- `lib/design/tokens.ts`
- `components/navigation/roleTint.ts`
- `components/shell/SideNav.tsx`

---

**Step 5** — `tests/api/skip-link-target.test.ts`

> AUD-wcag-5 (WCAG 2.4.1): the root layout's "Skip to content" link points at #main-content, so every signed-in page

**Data flow:** tests → app/layout.tsx (skip link) · every page under app/dashboard and app/admin (global)

**Related files:**
- `app/layout.tsx`
- `components/templates/PageBody.tsx`
- `app/dashboard/assessor/AssessorQueue.tsx`

---
