# FeatureTrace Tour: `tutoring-presence`

> **Auto-generated** by `repolens featuretrace map` from `@featuretrace:tutoring-presence` markers.
> Edit the markers in source files; re-run to refresh this tour.

---

## Quick Reference

| Aspect | Detail |
|--------|--------|
| Tables | `SessionPresenceLog`, `StudentSessionEnrollment` |
| Test files | `tests/api/presence.test.ts`, `tests/api/tutoring-presence-client.test.ts` |
| Files in chain | 6 |

---

## Step-by-Step Walkthrough

### 🖥 Frontend Layer

**Step 1** — `app/dashboard/student/layout.tsx`

> Student area layout: mounts the presence reporter while the student is in a LIVE session.

**Data flow:** guardArea("student") → prisma.studentSessionEnrollment (own, LIVE) → PresenceReporter (centre-scoped)

**Related files:**
- `components/tutoring/PresenceReporter.tsx`
- `lib/tutoring/presence.ts`

---

**Step 2** — `components/tutoring/PresenceReporter.tsx`

> Invisible reporter: sends JOIN/HEARTBEAT/DISCONNECT/RECONNECT/LEAVE for a live enrolment.

**Data flow:** browser visibility + timer → presenceEvent → POST /api/academic/sessions/presence (centre-scoped)

**Related files:**
- `lib/tutoring/presence.ts`
- `app/dashboard/student/layout.tsx`

---

### 🔌 Router Layer

**Step 3** — `app/api/academic/sessions/presence/route.ts`

> Records presence events; only HEARTBEATs under 120 s apart add active time.

**Data flow:** PresenceReporter → POST /api/academic/sessions/presence → SessionPresenceLog + StudentSessionEnrollment.activeMs (centre-scoped)

**Related files:**
- `lib/tutoring/presence.ts`
- `components/tutoring/PresenceReporter.tsx`

**Tables:** `SessionPresenceLog`, `StudentSessionEnrollment`

---

### 🏛 Domain Layer

**Step 4** — `lib/tutoring/presence.ts`

> Which presence event the student's browser sends, and when.

**Data flow:** PresenceReporter (browser signals) → presenceEvent → POST /api/academic/sessions/presence (global)

**Related files:**
- `components/tutoring/PresenceReporter.tsx`
- `app/api/academic/sessions/presence/route.ts`

---

### 🧪 Test Layer

**Step 5** — `tests/api/tutoring-presence-client.test.ts`

> Tests for the client presence rules (which event to send when).

**Data flow:** tests → lib/tutoring/presence.ts (global)

**Related files:**
- `lib/tutoring/presence.ts`
- `components/tutoring/PresenceReporter.tsx`

---

**Step 6** — `tests/tutoring-presence.spec.ts`

> E2E: a student in a LIVE session reports JOIN, and active time is recorded.

**Data flow:** student browser → PresenceReporter → POST /api/academic/sessions/presence (centre-scoped)

**Related files:**
- `components/tutoring/PresenceReporter.tsx`
- `app/dashboard/student/layout.tsx`

---
