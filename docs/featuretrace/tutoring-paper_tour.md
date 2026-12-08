# FeatureTrace Tour: `tutoring-paper`

> **Auto-generated** by `repolens featuretrace map` from `@featuretrace:tutoring-paper` markers.
> Edit the markers in source files; re-run to refresh this tour.

---

## Quick Reference

| Aspect | Detail |
|--------|--------|
| Test files | `tests/api/tutoring-paper.test.ts` |
| Files in chain | 9 |

---

## Step-by-Step Walkthrough

### 🖥 Frontend Layer

**Step 1** — `app/dashboard/tutor/sessions/[id]/labels/page.tsx`

> Printable worksheet labels (template H: a print sheet of QR + text tags, one per student

**Data flow:** auth() → canRunConsole → enrolments + WRITTEN plan items → paperTag → QR SVG; PaperUpload(tag) → POST paper-work (centre-scoped)

**Related files:**
- `lib/tutoring/paper.ts`
- `components/tutoring/PaperUpload.tsx`

---

**Step 2** — `components/tutoring/PaperMarkForm.tsx`

> Staff mark one piece of paper work (score / out of / feedback) next to the photo.

**Data flow:** form → PATCH /api/academic/paper-work/[id] → router.refresh (centre-scoped)

**Related files:**
- `app/api/academic/paper-work/[id]/route.ts`
- `components/tutoring/TutorConsole.tsx`
- `app/dashboard/tutor/marking/page.tsx`

---

**Step 3** — `components/tutoring/PaperUpload.tsx`

> Take or choose a photo of paper work and send it (by enrolment, or by the printed tag).

**Data flow:** camera/file input → POST /api/academic/paper-work (multipart) → router.refresh (centre-scoped)

**Related files:**
- `app/api/academic/paper-work/route.ts`
- `components/tutoring/StudentWorkspace.tsx`
- `components/tutoring/TutorConsole.tsx`

---

### 🔌 Router Layer

**Step 4** — `app/api/academic/paper-work/[id]/file/route.ts`

> Serves a stored paper-work file only to staff of the session, the student and their parent.

**Data flow:** <img>/<a> → GET /api/academic/paper-work/[id]/file → paperActor → UPLOAD_DIR/paper/{storageKey} (centre-scoped)

**Related files:**
- `lib/tutoring/paper.ts`

---

**Step 5** — `app/api/academic/paper-work/[id]/route.ts`

> Staff mark a piece of paper work: score out of a maximum, optional feedback.

**Data flow:** console focus / marking queue → PATCH /api/academic/paper-work/[id] → markBlock (WF-11 owner + claim) → PaperWork + recordWork(PAPER_MARKED)

**Related files:**
- `lib/tutoring/paper.ts`
- `components/tutoring/PaperMarkForm.tsx`

---

**Step 6** — `app/api/academic/paper-work/route.ts`

> Upload a photo/scan of paper work for a student, by enrolment or scanned tag.

**Data flow:** console focus / student workspace / tag upload → POST /api/academic/paper-work → UPLOAD_DIR/paper + PaperWork + recordWork(PAPER_UPLOAD) + audit (centre-scoped)

**Related files:**
- `lib/tutoring/paper.ts`
- `lib/tutoring/work-record.ts`
- `components/tutoring/PaperUpload.tsx`

---

### 🏛 Domain Layer

**Step 7** — `lib/tutoring/paper.ts`

> Paper work rules: accepted file types, size, private storage path, QR tag, marks, who may see it.

**Data flow:** paper-work routes → sniffPaperType/parsePaperTag/paperFilePath/validateMark/paperActor → PaperWork + UPLOAD_DIR (centre-scoped)

**Related files:**
- `app/api/academic/paper-work/route.ts`
- `app/api/academic/paper-work/[id]/route.ts`
- `app/api/academic/paper-work/[id]/file/route.ts`

---

### 🧪 Test Layer

**Step 8** — `tests/api/tutoring-paper.test.ts`

> TC-8: paper work is photographed, tagged to the student, stored privately and marked.

**Data flow:** tests → lib/tutoring/paper.ts, POST /api/academic/paper-work, GET …/[id]/file, PATCH …/[id] (centre-scoped)

**Related files:**
- `lib/tutoring/paper.ts`
- `app/api/academic/paper-work/route.ts`
- `app/api/academic/paper-work/[id]/route.ts`
- `app/api/academic/paper-work/[id]/file/route.ts`

---

**Step 9** — `tests/tutoring-paper.spec.ts`

> E2E: the tutor photographs a student's paper work in focus mode, marks it, and the file stays private.

**Data flow:** tutor browser → console focus → POST /api/academic/paper-work → PATCH mark; labels page → QR tags (centre-scoped)

**Related files:**
- `components/tutoring/PaperUpload.tsx`
- `components/tutoring/PaperMarkForm.tsx`
- `app/dashboard/tutor/sessions/[id]/labels/page.tsx`

---
