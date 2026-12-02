# FeatureTrace Tour: `assessor-moderation`

> **Auto-generated** by `repolens featuretrace map` from `@featuretrace:assessor-moderation` markers.
> Edit the markers in source files; re-run to refresh this tour.

---

## Quick Reference

| Aspect | Detail |
|--------|--------|
| Test files | `tests/api/p7-admin-pages.test.ts` |
| Files in chain | 3 |

---

## Step-by-Step Walkthrough

### 🔌 Router Layer

**Step 1** — `app/dashboard/assessor/moderation/page.tsx`

> Moderation (template D): marks sent to a second marker; the list | the first mark | what to do next.

**Data flow:** auth() → MARK_MODERATE → loadModeration (centre-scoped WorkMark moderation=true) → rubricScores → QueueLayout (?id= selects)

**Related files:**
- `lib/marking/load.ts, lib/marking/moderation.ts, app/dashboard/assessor/AssessorQueue.tsx (drafts open there to change and release)`

---

### 🏛 Domain Layer

**Step 2** — `lib/marking/load.ts`

> Marks flagged for moderation (draft or released), newest first, with the student, marker and item title.

---

**Step 3** — `lib/marking/moderation.ts`

> Moderation: read a stored WorkMark rubric back into criterion rows for the second marker.

**Data flow:** WorkMark.rubric (Json) → rubricScores → app/dashboard/assessor/moderation/page.tsx

**Related files:**
- `lib/marking/load.ts (saveMark writes the rubric, loadModeration reads it)`

---
