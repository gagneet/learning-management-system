# FeatureTrace Tour: `wayfinding`

> **Auto-generated** by `repolens featuretrace map` from `@featuretrace:wayfinding` markers.
> Edit the markers in source files; re-run to refresh this tour.

---

## Quick Reference

| Aspect | Detail |
|--------|--------|
| Test files | `tests/api/navigation.test.ts`, `tests/api/navigation.test.ts, tests/navigation-wayfinding.spec.ts` |
| Files in chain | 14 |

---

## Step-by-Step Walkthrough

### 🖥 Frontend Layer

**Step 1** — `components/Footer.tsx`

> Footer: a slim strip inside the signed-in app, the full site map on public pages.

**Data flow:** AppShell → <Footer variant="app">; public pages → <Footer> (site map) (global)

**Related files:**
- `components/navigation/AppShell.tsx`
- `components/Header.tsx`

---

**Step 2** — `components/Header.tsx`

> The one app header: brand + centre, role shortcuts, account; role bar; wayfinding row (back + trail).

**Data flow:** layout (session user) → Header → shortcuts (dashboardActions) + Wayfinding (lib/navigation.ts crumbsFor/backFor) (global)

**Related files:**
- `components/navigation/Wayfinding.tsx`
- `components/navigation/roleTint.ts`
- `components/dashboard/config/dashboardActions.ts`
- `components/navigation/AppShell.tsx`

---

**Step 3** — `components/dashboard/config/dashboardActions.ts`

> Role action cards; getShortcutsForRole picks the header shortcuts from them (same titles).

**Data flow:** role → getActionCardsForRole (dashboards) / getShortcutsForRole (Header) (global)

**Related files:**
- `components/Header.tsx`

---

**Step 4** — `components/navigation/AppShell.tsx`

> Signed-in page frame: the one header (with wayfinding), the page, the footer.

**Data flow:** auth() session → Header user → Wayfinding; NavigationProvider wraps pages so <PageCrumb> can name records (global)

**Related files:**
- `components/Header.tsx`
- `app/dashboard/layout.tsx`
- `app/admin/layout.tsx`

---

**Step 5** — `components/navigation/NavigationProvider.tsx`

> Holds record names pages supply (<PageCrumb>) so the header trail can show them.

**Data flow:** <PageCrumb label> → setName(href, label) → names → Wayfinding → crumbsFor (global)

**Related files:**
- `components/navigation/PageCrumb.tsx`
- `components/navigation/Wayfinding.tsx`
- `app/dashboard/layout.tsx`

---

**Step 6** — `components/navigation/PageCrumb.tsx`

> A page names its record in the header trail ("Ava Smith" instead of "Student").

**Data flow:** page (server data) → <PageCrumb label href?> → NavigationProvider.setName → Wayfinding (global)

**Related files:**
- `components/navigation/NavigationProvider.tsx`
- `lib/navigation.ts`

---

**Step 7** — `components/navigation/Wayfinding.tsx`

> The header's second row: a named back pill and the breadcrumb trail, same on every page.

**Data flow:** usePathname + role + NavigationProvider names → crumbsFor/backFor (lib/navigation.ts) → back pill + trail (global)

**Related files:**
- `lib/navigation.ts`
- `components/Header.tsx`
- `components/navigation/NavigationProvider.tsx`

---

**Step 8** — `components/navigation/roleTint.ts`

> One colour per role (matches the role badge), used for the header bar and back pill.

**Data flow:** session role → roleTint → header bar, back pill, role badge (global)

**Related files:**
- `components/navigation/Wayfinding.tsx`
- `components/Header.tsx`

---

### 🔌 Router Layer

**Step 9** — `app/admin/layout.tsx`

> Signed-in section frame: one header (shortcuts, trail, back pill) and the app footer.

**Data flow:** route → AppShell (auth session) → Header + Wayfinding + Footer (global)

**Related files:**
- `components/navigation/AppShell.tsx`

---

**Step 10** — `app/courses/layout.tsx`

> Signed-in section frame: one header (shortcuts, trail, back pill) and the app footer.

**Data flow:** route → AppShell (auth session) → Header + Wayfinding + Footer (global)

**Related files:**
- `components/navigation/AppShell.tsx`

---

**Step 11** — `app/dashboard/layout.tsx`

> Signed-in section frame: one header (shortcuts, trail, back pill) and the app footer.

**Data flow:** route → AppShell (auth session) → Header + Wayfinding + Footer (global)

**Related files:**
- `components/navigation/AppShell.tsx`

---

### 🏛 Domain Layer

**Step 12** — `lib/navigation.ts`

> Breadcrumb trail and back target for every page, derived from one route map.

**Data flow:** usePathname + session role + page-supplied record names → crumbsFor → Wayfinding (header strip) (global)

**Related files:**
- `components/navigation/Wayfinding.tsx`
- `components/navigation/PageCrumb.tsx`
- `components/Header.tsx`

---

### 🧪 Test Layer

**Step 13** — `tests/api/navigation.test.ts`

> Breadcrumb trail and back target for every page, derived from one route map.

**Data flow:** tests → lib/navigation.ts (roleHome, crumbsFor, backFor) (global)

**Related files:**
- `lib/navigation.ts`
- `components/navigation/Wayfinding.tsx`

---

**Step 14** — `tests/navigation-wayfinding.spec.ts`

> Every signed-in page, every role: one header, a Home-first trail, a named back pill.

**Data flow:** Playwright → pages → Header/Wayfinding (lib/navigation.ts) (global)

**Related files:**
- `lib/navigation.ts`
- `components/navigation/Wayfinding.tsx`

---
