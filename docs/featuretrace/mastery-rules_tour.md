# FeatureTrace Tour: `mastery-rules`

> **Auto-generated** by `repolens featuretrace map` from `@featuretrace:mastery-rules` markers.
> Edit the markers in source files; re-run to refresh this tour.

---

## Quick Reference

| Aspect | Detail |
|--------|--------|
| Tables | `AcademicProfile`, `Center`, `PlatformSetting` |
| Test files | `tests/api/mastery-rules.test.ts` |
| Files in chain | 9 |

---

## Step-by-Step Walkthrough

### 🖥 Frontend Layer

**Step 1** — `app/admin/settings/page.tsx`

> "Ending sessions" → "Advance or repeat": the centre's pass mark and time factor; the organisation's band (super admin).

**Data flow:** this page → prisma.center.findUnique → TutoringSettingsForm → PUT /api/academic/centre-settings (centre-scoped)

**Related files:**
- `components/tutoring/TutoringSettingsForm.tsx`
- `app/api/academic/centre-settings/route.ts`
- `lib/tutoring/capacity.ts`
- `components/templates/FormPage.tsx`

---

**Step 2** — `app/dashboard/tutor/students/[studentId]/page.tsx`

> "Advance or repeat for this student": the tutor's pass mark / time factor for one student (WF-3g).

**Data flow:** tenancy guard → User + placements + notes + sessions (plan items) + stars + homework / attendance … → RecordHeader + StudentProfileClient (tabs in the URL) (centre-scoped)

**Related files:**
- `app/dashboard/tutor/students/[studentId]/StudentProfileClient.tsx`
- `components/tutoring/GiveStar.tsx`
- `lib/tutor-students.ts`
- `lib/rewards/load.ts (starsForStudent)`

---

**Step 3** — `components/tutoring/MasteryRulesForm.tsx`

> Pass mark and time factor: the organisation's band (super admin), a centre's value, or one student's (blank = the level above).

**Data flow:** this form → PUT /api/academic/platform-settings/mastery-rules (global), /api/academic/centre-settings/mastery-rules or /api/academic/students/[id]/mastery-rules (centre-scoped)

**Related files:**
- `app/admin/settings/page.tsx, app/dashboard/tutor/students/[studentId]/page.tsx, lib/tutoring/mastery-rules.ts`

---

### 🔌 Router Layer

**Step 4** — `app/api/academic/centre-settings/mastery-rules/route.ts`

> A centre's pass mark and time factor: 20 % below the organisation's minimum up to its maximum (centre admin, supervisor).

**Data flow:** Centre Settings → GET/PUT /api/academic/centre-settings/mastery-rules → Center.settings.masteryRules (centre-scoped)

**Related files:**
- `lib/tutoring/mastery-rules.ts, components/tutoring/MasteryRulesForm.tsx`

**Tables:** `Center`

---

**Step 5** — `app/api/academic/platform-settings/mastery-rules/route.ts`

> The organisation's band for the pass mark and time factor (super admin only).

**Data flow:** Centre Settings (super admin) → GET/PUT /api/academic/platform-settings/mastery-rules → PlatformSetting "masteryRules" (global)

**Related files:**
- `lib/tutoring/mastery-rules.ts, components/tutoring/MasteryRulesForm.tsx`

**Tables:** `PlatformSetting`

---

**Step 6** — `app/api/academic/students/[studentId]/mastery-rules/route.ts`

> One student's pass mark and time factor: 50 % either side of the centre's (their tutor, centre leaders).

**Data flow:** tutor's student page → GET/PUT /api/academic/students/[studentId]/mastery-rules → AcademicProfile.masteryRules (centre-scoped)

**Related files:**
- `lib/tutoring/mastery-rules.ts, components/tutoring/MasteryRulesForm.tsx, lib/tutor-student-access.ts`

**Tables:** `AcademicProfile`

---

### ⚙️ Service Layer

**Step 7** — `lib/tutoring/mastery-rules-db.ts`

> DB side: the organisation's band, a centre's rules, and each student's (server only; the rules themselves are in mastery-rules.ts).

**Data flow:** PlatformSetting "masteryRules" (global) + Center.settings + AcademicProfile.masteryRules → rules per student (centre-scoped)

**Related files:**
- `lib/tutoring/mastery-rules.ts, lib/tutoring/wrap-up-load.ts`

**Tables:** `PlatformSetting`, `Center`, `AcademicProfile`

---

### 🏛 Domain Layer

**Step 8** — `lib/tutoring/mastery-rules.ts`

> WF-3g (decision 3): pass mark and time factor for the wrap-up suggestion. Organisation band → centre value → per-student value.

**Data flow:** PlatformSetting "masteryRules" (global) + Center.settings.masteryRules + AcademicProfile.masteryRules → masteryRulesFor → loadWrapUp → suggestOutcome (centre-scoped)

**Related files:**
- `lib/tutoring/mastery-rules-db.ts (loading)`
- `app/api/academic/platform-settings/mastery-rules/route.ts`
- `app/api/academic/centre-settings/mastery-rules/route.ts`
- `app/api/academic/students/[studentId]/mastery-rules/route.ts`
- `components/tutoring/MasteryRulesForm.tsx`
- `lib/tutoring/wrap-up.ts`
- `tasks/archive/workflow/WF-3g-mastery-rules.md`

**Tables:** `PlatformSetting`, `Center`, `AcademicProfile`

---

### 🧪 Test Layer

**Step 9** — `tests/api/mastery-rules.test.ts`

> WF-3g (decision 3): pass mark and time factor, organisation band → centre value → per-student value.

**Data flow:** tests → lib/tutoring/mastery-rules.ts, the three mastery-rules routes, suggestOutcome (global + centre-scoped)

**Related files:**
- `lib/tutoring/mastery-rules.ts`
- `lib/tutoring/mastery-rules-db.ts`
- `app/api/academic/platform-settings/mastery-rules/route.ts`
- `app/api/academic/centre-settings/mastery-rules/route.ts`
- `app/api/academic/students/[studentId]/mastery-rules/route.ts`

---
