# FeatureTrace Tour: `wayfinding`

> **Auto-generated** by `repolens featuretrace map` from `@featuretrace:wayfinding` markers.
> Edit the markers in source files; re-run to refresh this tour.

---

## Quick Reference

| Aspect | Detail |
|--------|--------|
| Test files | `tests/api/app-shell.test.ts, tests/navigation-wayfinding.spec.ts`, `tests/api/dashboard-loading.test.ts`, `tests/api/navigation.test.ts`, `tests/api/navigation.test.ts, tests/api/wf13-polish.test.ts (super admin settings card)` |
| Files in chain | 23 |

---

## Step-by-Step Walkthrough

### 🖥 Frontend Layer

**Step 1** — `app/dashboard/loading.tsx`

> AUD-performance-8 (P-M8): a light placeholder while a dashboard page renders on the server.

**Data flow:** navigation under app/dashboard → this Suspense fallback (inside the dashboard layout's shell) → the page (global)

**Related files:**
- `app/dashboard/layout.tsx, app/dashboard/error.tsx`

---

**Step 2** — `app/login/SignedIn.tsx`

> WEB-9: /login for someone already signed in: who they are, the way to their dashboard, and Sign out. No form.

**Data flow:** app/login/page.tsx (visitorSession()) → this notice → roleHome · signOut server action (global)

**Related files:**
- `app/login/page.tsx, components/marketing/LoginAside.tsx, lib/navigation.ts (roleHome)`

---

**Step 3** — `components/Footer.tsx`

> Footer: a slim strip inside the signed-in app (app / student / teen), the full site map on public pages.

**Data flow:** AppShell → <Footer variant="app">; public pages → <Footer> (site map) (global)

**Related files:**
- `components/navigation/AppShell.tsx`
- `lib/version.ts`
- `components/Header.tsx`

---

**Step 4** — `components/Header.tsx`

> Public-site header: logo, site nav, Sign in + Book a demo; a signed-in visitor sees their account instead.

**Data flow:** useSession → signed out: Sign in / Book a demo · signed in: Dashboard link + AccountMenu · the session comes from the server (MarketingSession, WEB-9), so no flash (global)

**Related files:**
- `components/Footer.tsx`
- `components/shell/AccountMenu.tsx`
- `components/navigation/AppShell.tsx (signed-in pages use the app shell, not this header)`

---

**Step 5** — `components/dashboard/config/dashboardActions.ts`

> Role action cards; getShortcutsForRole picks the header shortcuts from them (same titles).

**Data flow:** role → getActionCardsForRole (dashboards) / getShortcutsForRole (Header) (global)

**Related files:**
- `components/Header.tsx`

---

**Step 6** — `components/marketing/DashboardOr.tsx`

> WEB-9: a public-site call to action that becomes "Go to dashboard" for a signed-in visitor.

**Data flow:** useSession → signed out: children (Book a demo) · signed in: roleHome link · loading or signed out: children; MarketingSession supplies the session on the server (global)

**Related files:**
- `components/Header.tsx, components/marketing/DemoBand.tsx, components/marketing/HomeContent.tsx`

---

**Step 7** — `components/marketing/MarketingSession.tsx`

> WEB-9: the public site renders the visitor's state on the server (no flash, works without JS).

**Data flow:** visitorSession() → SessionProvider(session) → Header, DashboardOr (useSession has data on first render) (global)

**Related files:**
- `components/marketing/MarketingShell.tsx, lib/visitor-session.ts, components/Header.tsx`

---

**Step 8** — `components/navigation/AppShell.tsx`

> Signed-in page frame: picks the shell for the role (and a student's age tier), then page + footer.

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

**Step 9** — `components/navigation/NavigationProvider.tsx`

> Holds record names pages supply (<PageCrumb>) so the header trail can show them.

**Data flow:** <PageCrumb label> → setName(href, label) → names → Wayfinding → crumbsFor (global)

**Related files:**
- `components/navigation/PageCrumb.tsx`
- `components/shell/Breadcrumbs.tsx`
- `app/dashboard/layout.tsx`

---

**Step 10** — `components/navigation/PageCrumb.tsx`

> A page names its record in the header trail ("Ava Smith" instead of "Student").

**Data flow:** page (server data) → <PageCrumb label href?> → NavigationProvider.setName → Wayfinding (global)

**Related files:**
- `components/navigation/NavigationProvider.tsx`
- `lib/navigation.ts`

---

**Step 11** — `components/navigation/roleTint.ts`

> One colour per role (bar, pill, ink), set once on the shell as CSS variables.

**Data flow:** session role → roleTint → --role / --role-pill / --role-ink on the shell → back pill, active nav, focus ring (global)

**Related files:**
- `lib/design/tokens.ts`
- `components/shell/AppShellFrame.tsx`
- `components/shell/Breadcrumbs.tsx`

---

**Step 12** — `components/shell/Breadcrumbs.tsx`

> Back pill + breadcrumb trail in three sizes: full (staff, teen, parent), short (9–13), young (5–8: one big Back).

**Data flow:** usePathname + role + NavigationProvider names → crumbsFor/backFor/collapseCrumbs (lib/navigation.ts) → pill + trail (global)

**Related files:**
- `lib/navigation.ts`
- `components/navigation/NavigationProvider.tsx`
- `components/shell/TopBar.tsx`

---

### 🔌 Router Layer

**Step 13** — `app/admin/layout.tsx`

> Signed-in section frame: one header (shortcuts, trail, back pill) and the app footer.

**Data flow:** route → AppShell (auth session) → Header + Wayfinding + Footer (global)

**Related files:**
- `components/navigation/AppShell.tsx`

---

**Step 14** — `app/courses/layout.tsx`

> Signed-in section frame: one header (shortcuts, trail, back pill) and the app footer.

**Data flow:** route → AppShell (auth session) → Header + Wayfinding + Footer (global)

**Related files:**
- `components/navigation/AppShell.tsx`

---

**Step 15** — `app/dashboard/layout.tsx`

> Signed-in section frame: one header (shortcuts, trail, back pill) and the app footer.

**Data flow:** route → AppShell (auth session) → Header + Wayfinding + Footer (global)

**Related files:**
- `components/navigation/AppShell.tsx`

---

### ⚙️ Service Layer

**Step 16** — `lib/visitor-session.ts`

> WEB-9: the session of a visitor to the public site, or null when signed out or deactivated.

**Data flow:** auth() cookie → User row (deactivatedAt) → session | null (global)

**Related files:**
- `components/marketing/MarketingSession.tsx, app/login/page.tsx, lib/people.ts (signInBlocked)`

---

### 🏛 Domain Layer

**Step 17** — `lib/navigation.ts`

> Breadcrumb trail and back target for every page, derived from one route map.

**Data flow:** usePathname + session role + page-supplied record names → crumbsFor → Wayfinding (header strip) (global)

**Related files:**
- `components/shell/Breadcrumbs.tsx`
- `components/navigation/PageCrumb.tsx`
- `components/Header.tsx`

---

### 🧪 Test Layer

**Step 18** — `tests/api/dashboard-loading.test.ts`

> AUD-performance-8 (P-M8): the dashboard's loading shell while a page renders on the server.

**Data flow:** app/dashboard/loading.tsx → static markup (global)

**Related files:**
- `app/dashboard/loading.tsx`

---

**Step 19** — `tests/api/marketing-session.test.ts`

> WEB-9: the public header's server HTML already shows the visitor's state (no flash, works without JS).

**Data flow:** auth() + User row → MarketingSession → SessionProvider → Header HTML (global)

**Related files:**
- `components/marketing/MarketingSession.tsx, lib/visitor-session.ts, components/Header.tsx`

---

**Step 20** — `tests/api/navigation.test.ts`

> Breadcrumb trail and back target for every page, derived from one route map.

**Data flow:** tests → lib/navigation.ts (roleHome, crumbsFor, backFor) (global)

**Related files:**
- `lib/navigation.ts`
- `components/shell/Breadcrumbs.tsx`

---

**Step 21** — `tests/api/signed-in-visitors.test.ts`

> WEB-9: signed-in visitors on the public site (header, account menu, /login, demo buttons).

**Data flow:** session (useSession / auth()) → Header, AccountMenu, DashboardOr, /login (global)

**Related files:**
- `components/Header.tsx, components/shell/AccountMenu.tsx, components/marketing/DashboardOr.tsx, app/login/page.tsx`

---

**Step 22** — `tests/dead-ends.spec.ts`

> UX-8: nothing on a dashboard links somewhere the role can't go.

**Data flow:** Playwright → each role's dashboard → every internal link → must load and stay put

**Related files:**
- `components/dashboard/config/dashboardActions.ts, components/Header.tsx, tasks/archive/ux/UX-8-dead-ends.md`

---

**Step 23** — `tests/navigation-wayfinding.spec.ts`

> Every signed-in page, every role: one header, a Home-first trail, a named back pill.

**Data flow:** Playwright → pages → Header/Wayfinding (lib/navigation.ts) (global)

**Related files:**
- `lib/navigation.ts`
- `components/shell/Breadcrumbs.tsx`

---
