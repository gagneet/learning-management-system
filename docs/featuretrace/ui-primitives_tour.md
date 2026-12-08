# FeatureTrace Tour: `ui-primitives`

> **Auto-generated** by `repolens featuretrace map` from `@featuretrace:ui-primitives` markers.
> Edit the markers in source files; re-run to refresh this tour.

---

## Quick Reference

| Aspect | Detail |
|--------|--------|
| Test files | `tests/api/ui-primitives.test.ts` |
| Files in chain | 8 |

---

## Step-by-Step Walkthrough

### 🖥 Frontend Layer

**Step 1** — `components/ui/Banner.tsx`

> Inline banner: warning (amber), info (blue), danger (red), success (green). Icon + words, never colour alone.

**Related files:**
- `components/tutoring/GroupSizeWarning.tsx`

---

**Step 2** — `components/ui/Chip.tsx`

> Small pill chips: subject (Maths/English/Reading/Writing tints) and a neutral/tinted generic chip.

**Related files:**
- `lib/design/tokens.ts (SUBJECT_CHIPS)`

---

**Step 3** — `components/ui/LevelProgress.tsx`

> Progress through a level's lessons: segmented bar (9+), stepping-stone path (5–8).

---

**Step 4** — `components/ui/NeedChip.tsx`

> Need state as colour plus word (Needs help, Idle, Stuck, Waiting for you, On track, Not here yet, Done).

**Related files:**
- `lib/design/tokens.ts (NEED_STATES), lib/tutoring/console.ts (NEED_LABEL)`

---

**Step 5** — `components/ui/PageHeader.tsx`

> Page header: mono eyebrow, H1 (30/600, −0.02em), optional description, actions on the right.

**Related files:**
- `components/ui/Segmented.tsx`

---

**Step 6** — `components/ui/SeatBar.tsx`

> Seat bar: one 6×12 tick per student, ticks past the recommended 6 in amber; the words say the same.

**Related files:**
- `components/charts/scale.ts (seatTicks)`

---

**Step 7** — `components/ui/Segmented.tsx`

> Segmented switch (view / period): #F3F1EC track, white active. Links when URL-driven, buttons otherwise.

---

### 🧪 Test Layer

**Step 8** — `tests/api/ui-primitives.test.ts`

> Shared redesign primitives render the right semantics (labels with colour, real controls, data tables for charts).

**Related files:**
- `components/ui/PageHeader.tsx`
- `components/ui/Segmented.tsx`
- `components/ui/Banner.tsx`
- `components/ui/LevelProgress.tsx`
- `components/ui/SeatBar.tsx`
- `components/ui/NeedChip.tsx`
- `components/ui/Chip.tsx`
- `components/charts/*`

---
