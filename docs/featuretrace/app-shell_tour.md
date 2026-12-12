# FeatureTrace Tour: `app-shell`

> **Auto-generated** by `repolens featuretrace map` from `@featuretrace:app-shell` markers.
> Edit the markers in source files; re-run to refresh this tour.

---

## Quick Reference

| Aspect | Detail |
|--------|--------|
| Test files | `tests/api/supervisor-money.test.ts` |
| Files in chain | 20 |

---

## Step-by-Step Walkthrough

### 🖥 Frontend Layer

**Step 1** — `components/dashboard/config/dashboardActions.ts`

> Sidebar / tabs / rail items: Home, then the role's cards (same titles), shortcuts first.

---

**Step 2** — `components/navigation/AppShell.tsx`

> staff: sidebar + top bar · parent: top nav + child switcher · students: rail (5–8), tabs (9–13), dark sidebar (14+).

**Data flow:** auth() session → (STUDENT: dateOfBirth → studentTier) (PARENT: children + al_child cookie) → shellFor → frame (global)

**Related files:**
- `lib/navigation.ts`
- `lib/student-band.ts`
- `components/shell/SideNav.tsx`
- `components/shell/TopBar.tsx`
- `components/shell/StudentTabs.tsx`
- `components/shell/YoungRail.tsx`
- `components/shell/ParentNav.tsx`
- `app/dashboard/layout.tsx`
- `app/admin/layout.tsx`

---

**Step 3** — `components/shell/AccountMenu.tsx`

> Account button + 260 px popover: profile, settings, theme, reading & accessibility, help, sign out.

**Data flow:** shell user → AccountMenu → ThemeToggle (ThemeContext) · signOut (next-auth)

**Related files:**
- `components/shell/SideNav.tsx`
- `components/ThemeToggle.tsx`

---

**Step 4** — `components/shell/PageSearch.tsx`

> Top-bar search: jump to any of the role's pages by name; "/" focuses it.

**Data flow:** role → getNavForRole → filter by typed text → links; Enter opens the first match

**Related files:**
- `components/shell/TopBar.tsx`
- `components/dashboard/config/dashboardActions.ts`

---

**Step 5** — `components/shell/ParentNav.tsx`

> Parent shell: 72 px top nav (logo, text tabs, child switcher, account) and a 48 px trail row.

**Data flow:** getNavForRole(PARENT) + crumbsFor → tabs; children (server) → ChildSwitcher; Wayfinding "full"

**Related files:**
- `components/shell/ChildSwitcher.tsx`
- `components/shell/AppShellFrame.tsx`

---

**Step 6** — `components/shell/ShellUI.tsx`

> Shared client state for the shell: is the phone nav drawer open.

**Related files:**
- `components/shell/SideNav.tsx`
- `components/shell/TopBar.tsx`

---

**Step 7** — `components/shell/SideNav.tsx`

> 232 px sidebar (staff; dark for students 14+): logo, role · centre, the role's destinations, account.

**Data flow:** ShellUser → shellNavItems (role nav + live session + D5 money) + crumbsFor (active item) → links; ShellUI.navOpen → phone drawer

**Related files:**
- `components/dashboard/config/dashboardActions.ts`
- `components/shell/AccountMenu.tsx`
- `components/shell/ShellUI.tsx`

---

**Step 8** — `components/shell/StudentTabs.tsx`

> Ages 9–13: 76 px top bar (logo, icon+text tabs, Ask for help, account) and a short trail row.

**Data flow:** getNavForRole(STUDENT) + crumbsFor (active tab) → tabs; Wayfinding variant "short" → back pill + page name

**Related files:**
- `components/shell/AppShellFrame.tsx`
- `components/shell/Breadcrumbs.tsx`

---

**Step 9** — `components/shell/TopBar.tsx`

> 64 px top bar (staff, teen): back pill + trail, jump-to-page search ("/"), help, notifications.

**Data flow:** role → Wayfinding (full) · getNavForRole → PageSearch · NotificationBell

**Related files:**
- `components/shell/Breadcrumbs.tsx`
- `components/shell/SideNav.tsx`
- `components/NotificationBell.tsx`

---

**Step 10** — `components/shell/YoungBackRow.tsx`

> Ages 5–8 sub-pages: one big Back button above the page (no trail); nothing on Home.

**Related files:**
- `components/shell/Breadcrumbs.tsx`
- `components/navigation/AppShell.tsx`

---

**Step 11** — `components/shell/YoungRail.tsx`

> Ages 5–8: 124 px icon rail (owl, Home/Learn/Stars/Map tiles, round Help), no breadcrumbs.

**Data flow:** pathname → active tile; sub-pages get one big Back (Wayfinding variant "young") from the page frame

**Related files:**
- `components/shell/AppShellFrame.tsx`
- `components/shell/Breadcrumbs.tsx`

---

**Step 12** — `components/shell/nav-items.ts`

> The sidebar's items: the role's nav plus what depends on live data (a running session,

**Data flow:** AppShell (server: live session, supervisorMoneyFor, gamificationFor) → ShellUser → shellNavItems → SideNav, PageSearch

**Related files:**
- `components/dashboard/config/dashboardActions.ts, lib/supervisor-money.ts`

---

### 🏛 Domain Layer

**Step 13** — `lib/navigation.ts`

> Which frame wraps a signed-in page, and how a long trail folds up.

---

**Step 14** — `lib/student-band.ts`

> Age tier picks the student shell: icon rail (5–8), top tabs (9–13), dark sidebar (14+).

---

### 🧪 Test Layer

**Step 15** — `tests/a11y-nav-drawer.spec.ts`

> E2E (AUD-wcag-3): the phone / 200 % zoom nav drawer is a modal dialog: focus moves in and stays, Escape closes it, focus returns to "Open menu".

**Data flow:** teacher login at 390 px → "Open menu" → <dialog aria-label="Menu"> → Tab / Escape / link (global)

**Related files:**
- `components/shell/SideNav.tsx`
- `components/shell/TopBar.tsx`
- `tests/api/nav-drawer.test.ts`

---

**Step 16** — `tests/api/app-shell.test.ts`

> Which shell each role/age gets, the nav it lists, and how the trail collapses.

**Related files:**
- `lib/navigation.ts`
- `lib/student-band.ts`
- `components/dashboard/config/dashboardActions.ts`
- `components/shell/Breadcrumbs.tsx`
- `components/Footer.tsx`

---

**Step 17** — `tests/api/legacy-age-tier.test.ts`

> AUD-simplify-4: the 1.x age-tier system is gone; only the student shell sets data-tier.

**Data flow:** tests → source of contexts/ThemeContext.tsx, app/globals.css (global)

---

**Step 18** — `tests/api/nav-drawer.test.ts`

> AUD-wcag-3: the phone / 200 % zoom nav drawer is a native modal <dialog> (focus in, background inert, Escape closes, focus back on "Open menu"); account menu and bulk placement return focus.

**Data flow:** tests → components/shell/SideNav.tsx (drawer) · TopBar.tsx ("Open menu") · AccountMenu.tsx (Escape) · app/dashboard/tutor/assessment/AssessmentGridClient.tsx (BulkPlaceModal) (global)

**Related files:**
- `components/shell/SideNav.tsx`
- `components/shell/TopBar.tsx`
- `components/shell/ShellUI.tsx`
- `tests/a11y-nav-drawer.spec.ts`

---

**Step 19** — `tests/api/student-tabs-mobile.test.ts`

> Review 3 (M-8): the ages 9–13 top bar on a phone: tabs under Menu, Help always shown.

**Data flow:** tests → StudentTabs (renderToStaticMarkup) (global)

**Related files:**
- `components/shell/StudentTabs.tsx`

---

**Step 20** — `tests/helpers/shell.ts`

> E2E helper: the theme switch and sign-out live in the account menu (sidebar, top bar or rail).

**Related files:**
- `components/shell/AccountMenu.tsx`

---
