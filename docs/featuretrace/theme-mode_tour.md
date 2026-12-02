# FeatureTrace Tour: `theme-mode`

> **Auto-generated** by `repolens featuretrace map` from `@featuretrace:theme-mode` markers.
> Edit the markers in source files; re-run to refresh this tour.

---

## Quick Reference

| Aspect | Detail |
|--------|--------|
| Files in chain | 4 |

---

## Step-by-Step Walkthrough

### 🖥 Frontend Layer

**Step 1** — `app/layout.tsx`

> Boot script paints the saved theme on <html> before hydration (no flash).

**Data flow:** localStorage.themeMode → <html class=theme-*|dark>

**Related files:**
- `contexts/ThemeContext.tsx`
- `app/globals.css`

---

**Step 2** — `components/ThemeToggle.tsx`

> Light / Gray / Dark buttons (aria-pressed) that call setThemeMode.

**Data flow:** click → ThemeContext.setThemeMode

**Related files:**
- `contexts/ThemeContext.tsx`
- `tests/theme.spec.ts`

---

**Step 3** — `contexts/ThemeContext.tsx`

> ThemeProvider: loads the saved theme (session or localStorage) and applies it to <html> via applyThemeMode.

**Data flow:** ThemeToggle → setThemeMode → applyThemeMode(<html>) + PATCH /api/users/theme + localStorage

**Related files:**
- `components/ThemeToggle.tsx`
- `app/layout.tsx`

---

### 🧪 Test Layer

**Step 4** — `tests/theme.spec.ts`

> E2E: Light / Gray / Dark actually change what the user sees, and the choice survives a reload.

**Data flow:** ThemeToggle → ThemeContext.setThemeMode → <html class="dark|theme-gray"> + /api/users/theme

**Related files:**
- `contexts/ThemeContext.tsx`
- `components/ThemeToggle.tsx`
- `app/layout.tsx`

---
