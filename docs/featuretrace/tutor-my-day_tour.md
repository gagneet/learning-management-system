# FeatureTrace Tour: `tutor-my-day`

> **Auto-generated** by `repolens featuretrace map` from `@featuretrace:tutor-my-day` markers.
> Edit the markers in source files; re-run to refresh this tour.

---

## Quick Reference

| Aspect | Detail |
|--------|--------|
| Test files | `tests/api/tutor-home.test.ts, tests/api/help-requests.test.ts`, `tests/api/tutor-my-day.test.ts` |
| Files in chain | 10 |

---

## Step-by-Step Walkthrough

### 🖥 Frontend Layer

**Step 1** — `app/dashboard/tutor/my-day/MyDayClient.tsx`

> Keeps My Day live: re-reads the day every 60 s and loads the lesson marking queue.

**Data flow:** initial getTutorMyDayData → GET /api/academic/tutor/my-day (60 s) + GET /api/v1/lesson-marking-queue → MyDayView

**Related files:**
- `app/dashboard/tutor/my-day/MyDayView.tsx`
- `app/dashboard/tutor/my-day/MyDayPage.tsx`
- `lib/academic/tutor-actions.ts`

---

**Step 2** — `app/dashboard/tutor/my-day/MyDayView.tsx`

> My Day layout (no hooks): header, four stat tiles, today's sessions, help, marking, two charts.

**Data flow:** MyDayClient (getTutorMyDayData + /api/v1/lesson-marking-queue, refreshed every 60 s) → MyDayView

**Related files:**
- `lib/tutoring/my-day.ts`
- `app/dashboard/tutor/my-day/MyDayClient.tsx`
- `lib/academic/tutor-actions.ts`

---

### 🔌 Router Layer

**Step 3** — `app/api/academic/tutor/my-day/route.ts`

> 60 s refresh source for My Day (same data as the server render).

**Data flow:** MyDayClient → GET /api/academic/tutor/my-day → getTutorMyDayData (centre-scoped)

**Related files:**
- `lib/academic/tutor-actions.ts, app/dashboard/tutor/my-day/MyDayClient.tsx`

---

**Step 4** — `app/dashboard/tutor/my-day/MyDayPage.tsx`

> The tutor's My Day, rendered as the tutor Home /dashboard/tutor.

**Data flow:** auth() (TEACHER) → getTutorMyDayData(user, centre) → MyDayClient (centre-scoped)

**Related files:**
- `lib/academic/tutor-actions.ts`
- `app/dashboard/tutor/my-day/MyDayClient.tsx`
- `app/dashboard/tutor/page.tsx`

---

**Step 5** — `app/dashboard/tutor/my-day/page.tsx`

> /dashboard/tutor/my-day: old address of My Day, which is the tutor Home; kept so bookmarks still land.

**Related files:**
- `app/dashboard/tutor/page.tsx`

---

**Step 6** — `app/dashboard/tutor/page.tsx`

> Tutor Home is My Day (the only "today" page; /dashboard/tutor/my-day redirects here).

**Related files:**
- `app/dashboard/tutor/my-day/MyDayPage.tsx`

---

### ⚙️ Service Layer

**Step 7** — `lib/academic/tutor-actions.ts`

> Loads the tutor's Home (My Day): sessions, help, marking, attention, plus level-vs-age and this week's group sizes.

**Data flow:** My Day page + GET /api/academic/tutor/my-day → getTutorMyDayData → MyDayClient/MyDayView (centre-scoped)

**Related files:**
- `lib/tutoring/my-day.ts`
- `app/dashboard/tutor/my-day/MyDayPage.tsx`
- `app/api/academic/tutor/my-day/route.ts`
- `lib/tutor-students.ts (tutorStudentWhere: the same student list as My Students)`

---

### 🏛 Domain Layer

**Step 8** — `lib/tutoring/my-day.ts`

> Pure view rules for the tutor's My Day: greeting, date, session rows, stat deltas, charts.

**Data flow:** getTutorMyDayData (centre timezone) → these helpers → MyDayView

**Related files:**
- `lib/academic/tutor-actions.ts`
- `app/dashboard/tutor/my-day/MyDayView.tsx`
- `app/dashboard/tutor/my-day/MyDayClient.tsx`

---

### 🧪 Test Layer

**Step 9** — `tests/api/tutor-home.test.ts`

> Tutor Home is the one "today" page, and each tile counts what the page it links to shows.

**Data flow:** tests → getActionCardsForRole / getTutorMyDayData (centre-scoped)

**Related files:**
- `lib/academic/tutor-actions.ts`
- `lib/marking/tutor-load.ts (countTutorMarking: the Marking Queue's own where-clauses)`
- `lib/tutor-students.ts (needsAttention: My Students' flags)`
- `components/dashboard/config/dashboardActions.ts`

---

**Step 10** — `tests/api/tutor-my-day.test.ts`

> My Day view rules: greeting, date, session rows, stat deltas, level-vs-age and weekly load.

**Related files:**
- `lib/tutoring/my-day.ts`
- `app/dashboard/tutor/my-day/MyDayView.tsx`
- `lib/academic/tutor-actions.ts`

---
