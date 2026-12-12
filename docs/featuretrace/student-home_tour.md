# FeatureTrace Tour: `student-home`

> **Auto-generated** by `repolens featuretrace map` from `@featuretrace:student-home` markers.
> Edit the markers in source files; re-run to refresh this tour.

---

## Quick Reference

| Aspect | Detail |
|--------|--------|
| Test files | `tests/api/student-home-views.test.ts`, `tests/api/student-home-views.test.ts, tests/api/student-young-band.test.ts`, `tests/api/student-home.test.ts`, `tests/api/student-young-band.test.ts (loadOpenHelp)`, `tests/api/wcag-media-motion.test.ts (no aria-pressed; cancels on unmount)` |
| Files in chain | 10 |

---

## Step-by-Step Walkthrough

### 🖥 Frontend Layer

**Step 1** — `app/dashboard/student/page.tsx`

> /dashboard/student: one home per age tier (5–8, 9–13, 14+), picked on the server from date of birth.

**Data flow:** auth() → loadStudentHome (own data, centre zone) → view.tier → YoungHome | MiddleHome | TeenHome

**Related files:**
- `lib/student-home-data.ts`
- `lib/student-news.ts (NOT-6 News card, ages 5–13)`
- `lib/student-band.ts (studentTier)`
- `components/student-home/YoungHome.tsx`
- `components/student-home/MiddleHome.tsx`
- `components/student-home/TeenHome.tsx`

---

**Step 2** — `components/student-home/MiddleHome.tsx`

> Ages 9–13 home: today's plan + Continue, homework, the teal level card, tutor note, weekly run.

**Data flow:** StudentHomeView (lib/student-home-data.ts) → sections; no XP, no level number from points, no ranking

**Related files:**
- `design_handoff_aetherlearn/designs/Student Home - Middle (9-13).dc.html`
- `lib/student-home.ts`

---

**Step 3** — `components/student-home/ReadAloudButton.tsx`

> "Read to me" (ages 5–8): reads the page's words aloud with the browser's own speech (Web Speech API).

**Data flow:** text prop → speechSynthesis.speak (no network, nothing stored); hidden where the browser has no speech

**Related files:**
- `components/student-home/YoungHome.tsx`

---

**Step 4** — `components/student-home/TeenHome.tsx`

> Ages 14+ home: three summary cards, Subjects table, level line vs expected, homework, goals, private feedback.

**Data flow:** StudentHomeView (lib/student-home-data.ts) → cards/table/LineChart (the dark sidebar is the shell's)

**Related files:**
- `design_handoff_aetherlearn/designs/Student Home - Teen (14+).dc.html`
- `lib/student-home.ts (levelChart, vsYear, dueThisWeek)`
- `components/charts/LineChart.tsx`

---

**Step 5** — `components/student-home/YoungHome.tsx`

> Ages 5–8 home: "Hi {name}!", three huge step cards, the reading path and My stars. No numbers but the stars.

**Data flow:** StudentHomeView (lib/student-home-data.ts) → cards; Start = the plan's current step

**Related files:**
- `design_handoff_aetherlearn/designs/Student Home - Young (5-8).dc.html`
- `lib/student-home.ts (youngSteps, pathWindow, readingFirst)`
- `components/student-home/ReadAloudButton.tsx`

---

### ⚙️ Service Layer

**Step 6** — `lib/student-home-data.ts`

> Loads everything the student home shows, for the signed-in student only, in the centre's zone.

**Data flow:** app/dashboard/student/page.tsx → loadStudentHome → Prisma (own rows, centre-scoped) → lib/student-home.ts → StudentHomeView

**Related files:**
- `lib/student-home.ts`
- `components/student-home/YoungHome.tsx`
- `components/student-home/MiddleHome.tsx`
- `components/student-home/TeenHome.tsx`

---

### 🏛 Domain Layer

**Step 7** — `lib/student-home.ts`

> Pure shaping for the student home (all three age tiers): plan steps, homework, levels, weekly run.

**Data flow:** lib/student-home-data.ts (Prisma rows) → these functions → StudentHomeView → components/student-home/*

**Related files:**
- `lib/student-home-data.ts`
- `app/dashboard/student/page.tsx`
- `lib/tutoring/plan-item.ts (currentPlanItem)`
- `lib/tutoring/levels.ts (students see Year levels only)`

---

### 🧪 Test Layer

**Step 8** — `tests/api/student-home-homework-window.test.ts`

> AUD-logic-1 (P-L8): Student Home's homework list keeps current work, not the 30 oldest.

**Data flow:** in-memory homework rows → mocked prisma.homeworkAssignment.findMany (applies where/orderBy/take) → loadStudentHome (centre-scoped)

**Related files:**
- `lib/student-home-data.ts, lib/student-home.ts`

---

**Step 9** — `tests/api/student-home-views.test.ts`

> The three student homes render the designed sections from a view, with no XP, ranks or streaks.

**Related files:**
- `components/student-home/YoungHome.tsx`
- `components/student-home/MiddleHome.tsx`
- `components/student-home/TeenHome.tsx`

---

**Step 10** — `tests/api/student-home.test.ts`

> Pure shaping for the three student homes: plan steps, homework rows, levels, weekly run, chart.

**Related files:**
- `lib/student-home.ts`
- `components/student-home/*`

---
