# FeatureTrace Tour: `area-guards`

> **Auto-generated** by `repolens featuretrace map` from `@featuretrace:area-guards` markers.
> Edit the markers in source files; re-run to refresh this tour.

---

## Quick Reference

| Aspect | Detail |
|--------|--------|
| Files in chain | 15 |

---

## Step-by-Step Walkthrough

### 🖥 Frontend Layer

**Step 1** — `app/dashboard/assessor/loading.tsx`

> Loading screen for /dashboard/assessor: below the area's layout, which checks the role first.

**Related files:**
- `components/dashboard/DashboardLoading.tsx, app/dashboard/assessor/layout.tsx`

---

**Step 2** — `app/dashboard/parent/loading.tsx`

> Loading screen for /dashboard/parent: below the area's layout, which checks the role first.

**Related files:**
- `components/dashboard/DashboardLoading.tsx, app/dashboard/parent/layout.tsx`

---

**Step 3** — `app/dashboard/student/layout.tsx`

> guardArea("student") runs first, before the loading screen streams.

**Data flow:** guardArea("student") → prisma.studentSessionEnrollment (own, LIVE) → PresenceReporter (centre-scoped)

**Related files:**
- `components/tutoring/PresenceReporter.tsx`
- `lib/tutoring/presence.ts`

---

**Step 4** — `app/dashboard/student/loading.tsx`

> Loading screen for /dashboard/student: below the area's layout, which checks the role first.

**Related files:**
- `components/dashboard/DashboardLoading.tsx, app/dashboard/student/layout.tsx`

---

**Step 5** — `app/dashboard/supervisor/loading.tsx`

> Loading screen for /dashboard/supervisor: below the area's layout, which checks the role first.

**Related files:**
- `components/dashboard/DashboardLoading.tsx, app/dashboard/supervisor/layout.tsx`

---

**Step 6** — `app/dashboard/tutor/loading.tsx`

> Loading screen for /dashboard/tutor: below the area's layout, which checks the role first.

**Related files:**
- `components/dashboard/DashboardLoading.tsx, app/dashboard/tutor/layout.tsx`

---

**Step 7** — `components/dashboard/DashboardLoading.tsx`

> The loading screen of a dashboard area, shown while a page renders on the server (AUD-performance-8).

**Data flow:** navigation inside an area → app/dashboard/<area>/loading.tsx (below the area's guarding layout) → this (global)

**Related files:**
- `app/dashboard/*/loading.tsx, lib/area-guard.ts, tests/api/dashboard-loading.test.ts`

---

### 🔌 Router Layer

**Step 8** — `app/dashboard/assessor/layout.tsx`

> /dashboard/assessor: sign-in and the area's roles are checked here, before the loading screen streams.

**Data flow:** auth() → guardArea("assessor") → redirect /login · /dashboard, or the page (global)

**Related files:**
- `lib/area-guard.ts, app/dashboard/assessor/loading.tsx`

---

**Step 9** — `app/dashboard/parent/layout.tsx`

> /dashboard/parent: sign-in and the area's roles are checked here, before the loading screen streams.

**Data flow:** auth() → guardArea("parent") → redirect /login · /dashboard, or the page (global)

**Related files:**
- `lib/area-guard.ts, app/dashboard/parent/loading.tsx`

---

**Step 10** — `app/dashboard/supervisor/layout.tsx`

> /dashboard/supervisor: sign-in and the area's roles are checked here, before the loading screen streams.

**Data flow:** auth() → guardArea("supervisor") → redirect /login · /dashboard, or the page (global)

**Related files:**
- `lib/area-guard.ts, app/dashboard/supervisor/loading.tsx`

---

**Step 11** — `app/dashboard/tutor/layout.tsx`

> /dashboard/tutor: sign-in and the area's roles are checked here, before the loading screen streams.

**Data flow:** auth() → guardArea("tutor") → redirect /login · /dashboard, or the page (global)

**Related files:**
- `lib/area-guard.ts, app/dashboard/tutor/loading.tsx`

---

### ⚙️ Service Layer

**Step 12** — `lib/area-guard.ts`

> The role check for a whole dashboard area, run in its layout before the loading screen streams.

**Data flow:** auth() (request-cached) → role / permission of the area → session, or redirect /login · /dashboard (global)

**Related files:**
- `app/dashboard/{student,parent,assessor,tutor,supervisor}/layout.tsx, lib/rbac.ts, tests/api/area-guards.test.ts`

---

### 🧪 Test Layer

**Step 13** — `tests/api/area-guards.test.ts`

> Each dashboard area's layout checks sign-in and role before its loading screen streams.

**Data flow:** auth() (mocked) → guardArea(area) → redirect() (mocked); app/dashboard/** layout.tsx / loading.tsx (filesystem) (global)

**Related files:**
- `lib/area-guard.ts, app/dashboard/*/layout.tsx, app/dashboard/*/loading.tsx, components/dashboard/DashboardLoading.tsx`

---

**Step 14** — `tests/api/dashboard-loading.test.ts`

> The dashboard areas' loading screen (AUD-performance-8): a placeholder that is accessible.

**Data flow:** components/dashboard/DashboardLoading.tsx → static markup (global)

**Related files:**
- `components/dashboard/DashboardLoading.tsx, app/dashboard/*/loading.tsx`

---

**Step 15** — `tests/area-guards.spec.ts`

> E2E: a wrong role or a signed-out visit gets a real redirect from the area layout, never a loading screen first.

**Data flow:** login → GET /dashboard/<area> without following redirects → 307 + Location (global)

**Related files:**
- `lib/area-guard.ts, app/dashboard/*/layout.tsx, app/dashboard/*/loading.tsx`

---
