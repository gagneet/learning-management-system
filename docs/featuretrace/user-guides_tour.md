# FeatureTrace Tour: `user-guides`

> **Auto-generated** by `repolens featuretrace map` from `@featuretrace:user-guides` markers.
> Edit the markers in source files; re-run to refresh this tour.

---

## Quick Reference

| Aspect | Detail |
|--------|--------|
| Test files | `tests/api/guided-tour.test.ts`, `tests/api/parent-dashboard-view.test.ts`, `tests/api/user-guides.test.ts` |
| Files in chain | 13 |

---

## Step-by-Step Walkthrough

### 🖥 Frontend Layer

**Step 1** — `app/dashboard/parent/ParentDashboardView.tsx`

> GD-3: the progress and next-session cards carry data-tour ids the parent tour points at.

**Data flow:** page.tsx (Prisma → lib/parent-overview) → ParentView props → this view

**Related files:**
- `app/dashboard/parent/page.tsx`
- `app/dashboard/parent/ChildPills.tsx`
- `lib/parent-overview.ts`
- `components/parent/ReportAbsenceButton.tsx`

---

**Step 2** — `app/dashboard/parent/page.tsx`

> GD-3: mounts the parent's first-visit tour (User.accessibilitySettings.tourSeenAt, else localStorage).

**Data flow:** auth → parent's children → selectedChild(cookie) → Prisma (that child only) + starsForStudent → lib/parent-overview (levelStory, termFigure) + payLabel → ParentDashboardView (centre-scoped)

**Related files:**
- `lib/parent-overview.ts`
- `lib/parent-child.ts`
- `app/dashboard/parent/ParentDashboardView.tsx`
- `app/dashboard/parent/ChildPills.tsx`

---

**Step 3** — `app/dashboard/student/layout.tsx`

> GD-3: mounts the first-visit tour (Home only, never while a session is LIVE).

**Data flow:** guardArea("student") → prisma.studentSessionEnrollment (own, LIVE) → PresenceReporter (centre-scoped)

**Related files:**
- `components/tutoring/PresenceReporter.tsx`
- `lib/tutoring/presence.ts`

---

**Step 4** — `app/docs/page.tsx`

> GD-2: each role section links to its full guide at /docs/<role>.

**Data flow:** GUIDES (lib/guides.ts) → links (global)

**Related files:**
- `lib/navigation.ts (the page names used here), docs/user-guides/*, config/nginx/lms (rate limits)`

---

**Step 5** — `components/guides/GuideMarkdown.tsx`

> GD-2: renders a parsed guide as React elements (text is escaped by React; no HTML is injected).

**Data flow:** parseMarkdown blocks → headings, lists, tables (wide tables scroll in their own box) (global)

**Related files:**
- `lib/guides.ts`
- `app/docs/[role]/page.tsx`

---

**Step 6** — `components/guides/GuidedTour.tsx`

> GD-3: first-visit tour on the parent's or student's Home: a native <dialog> card points at each stop in turn.

**Data flow:** server (role, stops for the band, seen flag, live session) + localStorage + ?tour=1 → offerTour → placeStops → <dialog> · Skip/Finish → POST /api/users/tour (global)

**Related files:**
- `lib/tours.ts`
- `app/api/users/tour/route.ts`
- `app/dashboard/student/layout.tsx`
- `app/dashboard/parent/page.tsx`
- `components/exercises/player/ReadAloudButton.tsx`

---

**Step 7** — `components/shell/AccountMenu.tsx`

> GD-2: Help opens the signed-in role's guide (guideHref).

**Data flow:** shell user → AccountMenu → ThemeToggle (ThemeContext) · signOut (next-auth)

**Related files:**
- `components/shell/SideNav.tsx`
- `components/ThemeToggle.tsx`

---

### 🔌 Router Layer

**Step 8** — `app/api/users/tour/route.ts`

> GD-3: Skip or Finish marks the signed-in parent's or student's own tour as seen.

**Data flow:** auth() session (own user only; no body) → User.accessibilitySettings.tourSeenAt (global)

**Related files:**
- `lib/tours.ts`
- `components/guides/GuidedTour.tsx`

---

**Step 9** — `app/docs/[role]/page.tsx`

> GD-2: /docs/<role> renders that role's guide from docs/user-guides/roles/<role>.md. Public: no private data.

**Data flow:** slug (whitelist; unknown → 404) → read Markdown at build → parseMarkdown → DocPage + GuideMarkdown (global)

**Related files:**
- `lib/guides.ts`
- `components/guides/GuideMarkdown.tsx`
- `app/docs/page.tsx`

---

### 🏛 Domain Layer

**Step 10** — `lib/guides.ts`

> GD-2: the role guides in docs/user-guides/roles/ as in-app pages; which guide each role's Help opens.

**Data flow:** Markdown text → parseMarkdown → blocks (pure; no HTML is ever passed through) → GuideMarkdown (global)

**Related files:**
- `components/guides/GuideMarkdown.tsx`
- `app/docs/[role]/page.tsx`
- `components/shell/AccountMenu.tsx`

---

**Step 11** — `lib/tours.ts`

> GD-3: the first-visit tour for parents and students. Stops copied from the Markdown tours (same ids, same order).

**Data flow:** docs/user-guides/roles/{parent,student}-tour.md (reference) → PARENT_TOUR / STUDENT_TOUR → tourFor(role, tier) → GuidedTour (global)

**Related files:**
- `components/guides/GuidedTour.tsx`
- `app/api/users/tour/route.ts`
- `app/dashboard/student/layout.tsx`
- `app/dashboard/parent/page.tsx`

---

### 🧪 Test Layer

**Step 12** — `tests/api/guided-tour.test.ts`

> GD-3: the in-app tour follows the Markdown tours, points at real targets, and only shows when it should.

**Data flow:** docs/user-guides/roles/*-tour.md ↔ lib/tours.ts; POST /api/users/tour → User.accessibilitySettings.tourSeenAt (global)

**Related files:**
- `lib/tours.ts, components/guides/GuidedTour.tsx, app/api/users/tour/route.ts`

---

**Step 13** — `tests/api/user-guides.test.ts`

> GD-2: the role guides render inside the app from the Markdown in docs/user-guides/roles/.

**Data flow:** docs/user-guides/roles/*.md → parseMarkdown → GuideMarkdown (global)

**Related files:**
- `lib/guides.ts, components/guides/GuideMarkdown.tsx, app/docs/[role]/page.tsx, components/shell/AccountMenu.tsx`

---
