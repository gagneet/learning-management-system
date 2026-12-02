# FeatureTrace Tour: `tutor-video-tiles`

> **Auto-generated** by `repolens featuretrace map` from `@featuretrace:tutor-video-tiles` markers.
> Edit the markers in source files; re-run to refresh this tour.

---

## Quick Reference

| Aspect | Detail |
|--------|--------|
| Test files | `tests/api/tutor-video-tiles.test.ts` |
| Files in chain | 4 |

---

## Step-by-Step Walkthrough

### 🖥 Frontend Layer

**Step 1** — `app/dashboard/tutor/sessions/[id]/video/page.tsx`

> Video session (template E): Daily room for the tutor and enrolled students; the tutor also

**Data flow:** auth() → Session (+ enrolments, plans, open help) → recordingBlockers → Daily room/token → compactTiles → MultiStudentSessionPage

**Related files:**
- `components/session/MultiStudentSessionPage.tsx`
- `lib/tutoring/video-tiles.ts`
- `lib/video-service.ts`

---

**Step 2** — `components/session/MultiStudentSessionPage.tsx`

> Video session workspace (template E): the video grid on the left; for the tutor, compact

**Data flow:** video page (Daily token + room, compactTiles snapshot) → MultiStudentVideoGrid (Daily participant times) → tiles

**Related files:**
- `app/dashboard/tutor/sessions/[id]/video/page.tsx`
- `components/video/MultiStudentVideoGrid.tsx`
- `lib/tutoring/video-tiles.ts`

---

### 🏛 Domain Layer

**Step 3** — `lib/tutoring/video-tiles.ts`

> Compact console tiles for the video page: the live console's need-state rules, fewer fields.

**Data flow:** video page (enrolments + plan items + open help + open video joins) → compactTiles → CompactConsoleTiles (global)

**Related files:**
- `lib/tutoring/console.ts (studentState, sortByNeed, studentLocation, waitMinutes — the console's own rules)`
- `lib/tutoring/workspace.ts (currentPlanItem)`
- `app/dashboard/tutor/sessions/[id]/video/page.tsx`
- `components/session/MultiStudentSessionPage.tsx`

---

### 🧪 Test Layer

**Step 4** — `tests/api/tutor-video-tiles.test.ts`

> Compact console tiles beside the video grid: need state, current item, wait, location, order.

**Data flow:** tests → lib/tutoring/video-tiles.ts (global)

**Related files:**
- `lib/tutoring/video-tiles.ts`
- `lib/tutoring/console.ts`

---
