# FeatureTrace Tour: `idle-signout`

> **Auto-generated** by `repolens featuretrace map` from `@featuretrace:idle-signout` markers.
> Edit the markers in source files; re-run to refresh this tour.

---

## Quick Reference

| Aspect | Detail |
|--------|--------|
| Files in chain | 3 |

---

## Step-by-Step Walkthrough

### 🖥 Frontend Layer

**Step 1** — `app/dashboard/student/layout.tsx`

> mounts IdleSignOut only for students on a staff-marked centre device (D6).

**Data flow:** guardArea("student") → prisma.studentSessionEnrollment (own, LIVE) → PresenceReporter (centre-scoped)

**Related files:**
- `components/tutoring/PresenceReporter.tsx`
- `lib/tutoring/presence.ts`

---

**Step 2** — `components/CentreDeviceToggle.tsx`

> Staff mark the device in their hand as a shared centre device (D6). Home devices never get idle sign-out.

**Data flow:** staff tap → centre_device cookie (1 year) → read by the student layout on the server

**Related files:**
- `components/IdleSignOut.tsx, app/dashboard/student/layout.tsx, app/dashboard/settings/page.tsx, app/admin/settings/page.tsx`

---

**Step 3** — `components/IdleSignOut.tsx`

> D6: on a staff-marked centre device, an idle student is warned, then signed out.

**Data flow:** centre_device cookie + LIVE enrollment (student layout, server) → idle/warn times → alertdialog → signOut

**Related files:**
- `app/dashboard/student/layout.tsx, components/CentreDeviceToggle.tsx, tests/young-band.spec.ts`

---
