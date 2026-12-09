# FeatureTrace Tour: `young-band`

> **Auto-generated** by `repolens featuretrace map` from `@featuretrace:young-band` markers.
> Edit the markers in source files; re-run to refresh this tour.

---

## Quick Reference

| Aspect | Detail |
|--------|--------|
| Files in chain | 5 |

---

## Step-by-Step Walkthrough

### 🖥 Frontend Layer

**Step 1** — `app/dashboard/student/layout.tsx`

> sets data-band (D4, server-derived from date of birth) for every student page.

**Data flow:** auth() → prisma.studentSessionEnrollment (own, LIVE) → PresenceReporter (centre-scoped)

**Related files:**
- `components/tutoring/PresenceReporter.tsx`
- `lib/tutoring/presence.ts`

---

### 🏛 Domain Layer

**Step 2** — `lib/student-band.ts`

> D4 base band for student UI: "young" (5–8) gets bigger targets and one-tap help.

**Data flow:** User.dateOfBirth (server only) → studentBand → data-band on the student layout

**Related files:**
- `app/dashboard/student/layout.tsx, app/globals.css`

---

### 🧪 Test Layer

**Step 3** — `tests/api/student-band.test.ts`

> D4 base band from date of birth (no Year level field yet): young = under 9.

**Related files:**
- `lib/student-band.ts, app/dashboard/student/layout.tsx`

---

**Step 4** — `tests/api/student-young-band.test.ts`

> R2-9: the pages behind Home for ages 5–8 (help, plan, sessions, lesson, menu, awards).

**Related files:**
- `lib/help-requests.ts, lib/student-home.ts, lib/student-home-data.ts, components/shell/YoungRail.tsx,`
- `app/dashboard/student/awards/page.tsx`

---

**Step 5** — `tests/young-band.spec.ts`

> E2E: young band (D4) from the server, one-tap help with no priority (D1), idle sign-out on centre devices (D6).

**Data flow:** seeded DOB (student4 = 8, student = 10) → data-band; centre_device cookie → IdleSignOut (fake clock)

**Related files:**
- `lib/student-band.ts, components/IdleSignOut.tsx, app/dashboard/student/layout.tsx`

---
