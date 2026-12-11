# FeatureTrace Tour: `tutor-note-edit`

> **Auto-generated** by `repolens featuretrace map` from `@featuretrace:tutor-note-edit` markers.
> Edit the markers in source files; re-run to refresh this tour.

---

## Quick Reference

| Aspect | Detail |
|--------|--------|
| Test files | `tests/api/tutor-note-edit.test.ts` |
| Files in chain | 4 |

---

## Step-by-Step Walkthrough

### 🖥 Frontend Layer

**Step 1** — `app/dashboard/tutor/students/[studentId]/StudentProfileClient.tsx`

> Notes tab: Edit (the author) and Delete (the author or a centre leader) on each note (AUD-ui-4).

**Data flow:** canEditNote / canDeleteNote → PATCH / DELETE /api/v1/tutor-notes/[id] → router.refresh (centre-scoped)

**Related files:**
- `app/dashboard/tutor/students/[studentId]/page.tsx`
- `components/tutoring/GiveStar.tsx`
- `lib/tutor-students.ts`

---

### 🔌 Router Layer

**Step 2** — `app/api/v1/tutor-notes/[id]/route.ts`

> PATCH: the author edits; DELETE: the author or a centre leader; same centre, canReadStudent

**Data flow:** Notes tab → PATCH / DELETE /api/v1/tutor-notes/[id] → canEditNote / canDeleteNote → TutorNote + AuditLog (centre-scoped)

**Related files:**
- `lib/tutor-notes.ts`

---

### 🏛 Domain Layer

**Step 3** — `lib/tutor-notes.ts`

> AUD-ui-4: who may edit or delete a tutor note, and what an edit may carry. Pure, client-safe.

**Data flow:** PATCH / DELETE /api/v1/tutor-notes/[id] and the student record's Notes tab → canEditNote / canDeleteNote / parseNoteEdit (centre-scoped)

**Related files:**
- `app/api/v1/tutor-notes/[id]/route.ts, app/dashboard/tutor/students/[studentId]/StudentProfileClient.tsx`

---

### 🧪 Test Layer

**Step 4** — `tests/api/tutor-note-edit.test.ts`

> AUD-ui-4: the author edits their note; the author or a centre leader deletes it; same centre,

**Data flow:** tests → canEditNote / canDeleteNote / parseNoteEdit · PATCH / DELETE /api/v1/tutor-notes/[id] (centre-scoped)

**Related files:**
- `lib/tutor-notes.ts, app/api/v1/tutor-notes/[id]/route.ts`

---
