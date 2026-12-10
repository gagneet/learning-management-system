# FeatureTrace Tour: `student-news`

> **Auto-generated** by `repolens featuretrace map` from `@featuretrace:student-news` markers.
> Edit the markers in source files; re-run to refresh this tour.

---

## Quick Reference

| Aspect | Detail |
|--------|--------|
| Test files | `tests/api/student-news.test.ts` |
| Files in chain | 3 |

---

## Step-by-Step Walkthrough

### 🖥 Frontend Layer

**Step 1** — `components/student-home/NewsCard.tsx`

> NOT-6: the News card. Ages 5–8: a picture per notice, large type, "Well done!" on good news. Ages 9–13: a plain list.

**Data flow:** takeStudentNews (own unread rows, already marked read) → NewsCard → each notice links to its in-app `link` (global)

**Related files:**
- `lib/student-news.ts`
- `components/notification-icons.ts (iconFor, the bell's icons)`
- `components/student-home/YoungHome.tsx`
- `components/student-home/MiddleHome.tsx`

---

### ⚙️ Service Layer

**Step 2** — `lib/student-news.ts`

> NOT-6: the News card on the student Home (ages 5–13): the student's own unread notices, marked read when shown.

**Data flow:** app/dashboard/student/page.tsx (session user id) → takeStudentNews → prisma.notification (own rows only; global) → NewsCard

**Related files:**
- `components/student-home/NewsCard.tsx`
- `lib/notifications-db.ts (writes the rows)`

---

### 🧪 Test Layer

**Step 3** — `tests/api/student-news.test.ts`

> NOT-6: the News card on the student Home (ages 5–13) shows the student's own unread notices and marks them read.

**Data flow:** tests → lib/student-news.ts (takeStudentNews, mocked prisma) · components/student-home/NewsCard.tsx (global)

**Related files:**
- `lib/student-news.ts`
- `components/student-home/NewsCard.tsx`

---
