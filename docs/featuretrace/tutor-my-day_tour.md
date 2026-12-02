# FeatureTrace Tour: `tutor-my-day`

> **Auto-generated** by `repolens featuretrace map` from `@featuretrace:tutor-my-day` markers.
> Edit the markers in source files; re-run to refresh this tour.

---

## Quick Reference

| Aspect | Detail |
|--------|--------|
| Test files | `tests/api/help-requests.test.ts`, `tests/api/tutor-my-day.test.ts` |
| Files in chain | 9 |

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

> The tutor's My Day, rendered at /dashboard/tutor/my-day and (merged) at the tutor Home /dashboard/tutor.

**Data flow:** auth() (TEACHER) → getTutorMyDayData(user, centre) → MyDayClient (centre-scoped)

**Related files:**
- `lib/academic/tutor-actions.ts`
- `app/dashboard/tutor/my-day/MyDayClient.tsx`
- `app/dashboard/tutor/page.tsx`

---

**Step 5** — `app/dashboard/tutor/my-day/page.tsx`

> /dashboard/tutor/my-day: the tutor's day (same view as the tutor Home).

**Related files:**
- `app/dashboard/tutor/my-day/MyDayPage.tsx`

---

**Step 6** — `app/dashboard/tutor/page.tsx`

> Tutor Home: merged with My Day (page plan: "Redirect to My Day, or merge the two"); the URL stays.

**Related files:**
- `app/dashboard/tutor/my-day/MyDayPage.tsx`

---

### ⚙️ Service Layer

**Step 7** — `lib/academic/tutor-actions.ts`

> Loads the tutor's day: sessions, help, marking, attention, plus level-vs-age and this week's group sizes.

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

**Step 9** — `tests/api/tutor-my-day.test.ts`

> My Day view rules: greeting, date, session rows, stat deltas, level-vs-age and weekly load.

**Related files:**
- `lib/tutoring/my-day.ts`
- `app/dashboard/tutor/my-day/MyDayView.tsx`
- `lib/academic/tutor-actions.ts`

---
