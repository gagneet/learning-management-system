# FeatureTrace Tour: `session-close-settings`

> **Auto-generated** by `repolens featuretrace map` from `@featuretrace:session-close-settings` markers.
> Edit the markers in source files; re-run to refresh this tour.

---

## Quick Reference

| Aspect | Detail |
|--------|--------|
| Tables | `Center`, `PlatformSetting` |
| Test files | `tests/api/close-settings.test.ts` |
| Files in chain | 6 |

---

## Step-by-Step Walkthrough

### 🖥 Frontend Layer

**Step 1** — `app/admin/settings/page.tsx`

> "Ending sessions": the centre's reopen window and wrap-up expiry (centre admin, supervisor), organisation defaults (super admin).

**Data flow:** this page → prisma.center.findUnique → TutoringSettingsForm → PUT /api/academic/centre-settings (centre-scoped)

**Related files:**
- `components/tutoring/TutoringSettingsForm.tsx`
- `app/api/academic/centre-settings/route.ts`
- `lib/tutoring/capacity.ts`
- `components/templates/FormPage.tsx`

---

**Step 2** — `components/tutoring/SessionCloseSettingsForm.tsx`

> Reopen window and wrap-up expiry: the organisation's values (super admin) or this centre's own (blank = the organisation's).

**Data flow:** this form → PUT /api/academic/platform-settings/session-close (organisation, global) or /api/academic/centre-settings/session-close (centre-scoped)

**Related files:**
- `app/admin/settings/page.tsx, lib/tutoring/close-settings.ts`

---

### 🔌 Router Layer

**Step 3** — `app/api/academic/centre-settings/session-close/route.ts`

> A centre's own reopen window and wrap-up expiry: 1 up to the organisation's value (centre admin, supervisor).

**Data flow:** Centre Settings → GET/PUT /api/academic/centre-settings/session-close → Center.settings.sessionClose (centre-scoped)

**Related files:**
- `lib/tutoring/close-settings.ts, components/tutoring/SessionCloseSettingsForm.tsx`

**Tables:** `Center`

---

**Step 4** — `app/api/academic/platform-settings/session-close/route.ts`

> The organisation's reopen window and wrap-up expiry (super admin only).

**Data flow:** Centre Settings (super admin) → GET/PUT /api/academic/platform-settings/session-close → PlatformSetting "sessionClose" (global)

**Related files:**
- `lib/tutoring/close-settings.ts, components/tutoring/SessionCloseSettingsForm.tsx`

**Tables:** `PlatformSetting`

---

### 🏛 Domain Layer

**Step 5** — `lib/tutoring/close-settings.ts`

> WF-3: how long a tutor may reopen an ended session, and how long a wrap-up stays outstanding.

**Data flow:** PlatformSetting "sessionClose" (organisation) + Center.settings.sessionClose (override, never above it) → closeSettingsFor → wrap-up route, run-sheet (global + centre-scoped)

**Related files:**
- `app/api/academic/platform-settings/session-close/route.ts`
- `app/api/academic/centre-settings/session-close/route.ts`
- `components/tutoring/SessionCloseSettingsForm.tsx`
- `lib/tutoring/wrap-up.ts`

**Tables:** `PlatformSetting`, `Center`

---

### 🧪 Test Layer

**Step 6** — `tests/api/close-settings.test.ts`

> WF-3b: reopen window and wrap-up expiry, organisation default with a centre override.

**Data flow:** tests → lib/tutoring/close-settings.ts, GET/PUT platform-settings/session-close, GET/PUT centre-settings/session-close (global + centre-scoped)

**Related files:**
- `lib/tutoring/close-settings.ts`
- `app/api/academic/platform-settings/session-close/route.ts`
- `app/api/academic/centre-settings/session-close/route.ts`

---
