# FeatureTrace Tour: `school-terms`

> **Auto-generated** by `repolens featuretrace map` from `@featuretrace:school-terms` markers.
> Edit the markers in source files; re-run to refresh this tour.

---

## Quick Reference

| Aspect | Detail |
|--------|--------|
| Tables | `Center` |
| Test files | `tests/api/school-terms.test.ts` |
| Files in chain | 5 |

---

## Step-by-Step Walkthrough

### 🖥 Frontend Layer

**Step 1** — `app/admin/settings/page.tsx`

> "School terms": the centre's term dates for this year and next (R2-4), pre-filled with NSW dates.

**Data flow:** this page → prisma.center.findUnique → TutoringSettingsForm → PUT /api/academic/centre-settings (centre-scoped)

**Related files:**
- `components/tutoring/TutoringSettingsForm.tsx`
- `app/api/academic/centre-settings/route.ts`
- `lib/tutoring/capacity.ts`
- `components/templates/FormPage.tsx`

---

**Step 2** — `components/SchoolTermsForm.tsx`

> Centre Settings card: the school term dates for this year and next (R2-4), pre-filled with NSW dates.

**Data flow:** this form → PUT /api/academic/centre-settings/terms → Center.settings.terms[year] (centre-scoped)

**Related files:**
- `app/admin/settings/page.tsx, lib/academic/school-terms.ts`

---

### 🔌 Router Layer

**Step 3** — `app/api/academic/centre-settings/terms/route.ts`

> Read/update the centre's school term dates (R2-4): this year and next, pre-filled from NSW.

**Data flow:** SchoolTermsForm → GET/PUT /api/academic/centre-settings/terms → Center.settings.terms[year] (centre-scoped)

**Related files:**
- `lib/academic/school-terms.ts, components/SchoolTermsForm.tsx, app/admin/settings/page.tsx`

**Tables:** `Center`

---

### 🏛 Domain Layer

**Step 4** — `lib/academic/school-terms.ts`

> R2-4: a centre's school terms (Center.settings.terms, default NSW eastern division) and the

**Data flow:** Center.settings.terms → termsFor / termOf → periodRanges, termPoints, attendanceWeeks; User.foundationYear

**Related files:**
- `lib/supervisor-analytics.ts (periodRanges, attendanceWeeks), lib/parent-overview.ts (termPoints),`
- `app/api/academic/centre-settings/terms/route.ts, components/SchoolTermsForm.tsx, lib/people.ts (schoolYearOf)`

---

### 🧪 Test Layer

**Step 5** — `tests/api/school-terms.test.ts`

> R2-4: terms are the centre's school terms (default NSW), expected year follows the school year.

**Data flow:** Center.settings.terms → termsFor / termOf / periodRanges / termPoints; User.foundationYear → expectedSchoolYear (centre-scoped)

**Related files:**
- `lib/academic/school-terms.ts, lib/supervisor-analytics.ts, lib/parent-overview.ts,`
- `app/api/academic/centre-settings/terms/route.ts`

---
