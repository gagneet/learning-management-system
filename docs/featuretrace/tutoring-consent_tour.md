# FeatureTrace Tour: `tutoring-consent`

> **Auto-generated** by `repolens featuretrace map` from `@featuretrace:tutoring-consent` markers.
> Edit the markers in source files; re-run to refresh this tour.

---

## Quick Reference

| Aspect | Detail |
|--------|--------|
| Test files | `tests/api/tutoring-consent.test.ts` |
| Files in chain | 6 |

---

## Step-by-Step Walkthrough

### 🖥 Frontend Layer

**Step 1** — `app/dashboard/parent/permissions/page.tsx`

> Parent's permissions page (template F): the selected child's consents, changed with ConsentSettings.

**Data flow:** auth() (PARENT) → children → selectedChild(al_child cookie) → active GuardianConsent rows → ConsentSettings

**Related files:**
- `components/tutoring/ConsentSettings.tsx`
- `lib/tutoring/consent.ts`
- `lib/parent-child.ts`

---

**Step 2** — `components/tutoring/ConsentSettings.tsx`

> Parent switches for a child: session recordings and photos of written work, each saying plainly

**Data flow:** switch → POST /api/v1/consents {studentId, kind, granted} → router.refresh

**Related files:**
- `app/api/v1/consents/route.ts`
- `app/dashboard/parent/permissions/page.tsx`

---

### 🔌 Router Layer

**Step 3** — `app/api/v1/consents/route.ts`

> Parents give or withdraw consent for their children; centre staff can enter a signed paper form.

**Data flow:** ConsentSettings → GET/POST /api/v1/consents → GuardianConsent + audit (centre from the student, never the body)

**Related files:**
- `lib/tutoring/consent.ts`
- `components/tutoring/ConsentSettings.tsx`

---

### 🏛 Domain Layer

**Step 4** — `lib/tutoring/consent.ts`

> Whether a guardian's consent is in force, and who blocks a recording or a work photo.

**Data flow:** video create/token, video page, paper-work upload, /api/v1/consents → GuardianConsent (centre-scoped)

**Related files:**
- `app/api/v1/consents/route.ts`
- `app/api/sessions/[id]/video/create/route.ts`
- `app/api/academic/paper-work/route.ts`
- `app/dashboard/parent/page.tsx (R2-5c: childrenAwaitingConsent, the first-sign-in card)`

---

### 🧪 Test Layer

**Step 5** — `tests/api/tutoring-consent.test.ts`

> TC-9: parents' consent decides recording and paper-work photos; every change is audited.

**Data flow:** tests → lib/tutoring/consent.ts, /api/v1/consents, video create/token gate, paper-work upload gate (centre-scoped)

**Related files:**
- `lib/tutoring/consent.ts`
- `app/api/v1/consents/route.ts`
- `app/api/sessions/[id]/video/create/route.ts`
- `app/api/academic/paper-work/route.ts`

---

**Step 6** — `tests/tutoring-consent.spec.ts`

> E2E: a parent allows and withdraws a permission for their child; the ledger keeps both.

**Data flow:** parent browser → /dashboard/parent/permissions → POST /api/v1/consents → GuardianConsent

**Related files:**
- `components/tutoring/ConsentSettings.tsx`
- `app/dashboard/parent/permissions/page.tsx`

---
