# FeatureTrace Tour: `group-goals`

> **Auto-generated** by `repolens featuretrace map` from `@featuretrace:group-goals` markers.
> Edit the markers in source files; re-run to refresh this tour.

---

## Quick Reference

| Aspect | Detail |
|--------|--------|
| Test files | `tests/api/group-goals.test.ts` |
| Files in chain | 5 |

---

## Step-by-Step Walkthrough

### 🖥 Frontend Layer

**Step 1** — `app/dashboard/tutor/sessions/[id]/page.tsx`

> AUD-ui-6: the session's class goal this week (progress) and "Set a group goal".

**Data flow:** auth() → prisma.session (own, with enrolments + planItems + attendance) + open video joins (hybrid)

**Related files:**
- `components/tutoring/PlanEditor.tsx`
- `components/tutoring/SessionListParts.tsx`
- `lib/tutoring/session-views.ts (rosterGroups — same location rule as the live console)`
- `lib/tutoring/levels.ts`
- `lib/rewards/load.ts (groupGoalForClass), components/rewards/GroupGoalForm.tsx`

---

**Step 2** — `components/rewards/GroupGoalForm.tsx`

> AUD-ui-6: "Set a group goal" / "Change the goal" for the session's class this week.

**Data flow:** tutor session page → POST /api/v1/group-goals { classId, title, target } → router.refresh (centre-scoped)

**Related files:**
- `app/api/v1/group-goals/route.ts`
- `app/dashboard/tutor/sessions/[id]/page.tsx`

---

### 🔌 Router Layer

**Step 3** — `app/api/v1/group-goals/route.ts`

> AUD-ui-6: a tutor sets this week's shared goal for one of their classes (one per class per centre week).

**Data flow:** POST { classId, title, target } → class in the session's centre (a tutor's own; not finished) → active members all

**Related files:**
- `lib/rewards/weekly-run.ts (centreWeek)`
- `lib/rewards/load.ts`
- `components/rewards/GroupGoalForm.tsx`
- `app/dashboard/tutor/sessions/[id]/page.tsx`

---

### 🏛 Domain Layer

**Step 4** — `lib/rewards/load.ts`

> AUD-ui-6: groupGoalForClass (tutor session page) and groupGoalForStudent read the class goal this centre week.

**Data flow:** TutorStar · GroupGoal + AgeLessonCompletion (mastered this centre week) → student home, tutor session page (centre-scoped)

**Related files:**
- `lib/rewards/stars.ts`
- `lib/rewards/group-goal.ts`

---

### 🧪 Test Layer

**Step 5** — `tests/api/group-goals.test.ts`

> AUD-ui-6: a tutor sets this week's shared goal for one of their classes; the students are told once.

**Data flow:** tests → POST /api/v1/group-goals (centre-scoped) · centreWeek (pure)

**Related files:**
- `app/api/v1/group-goals/route.ts`
- `lib/rewards/weekly-run.ts`

---
