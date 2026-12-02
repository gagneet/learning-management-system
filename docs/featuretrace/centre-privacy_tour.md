# FeatureTrace Tour: `centre-privacy`

> **Auto-generated** by `repolens featuretrace map` from `@featuretrace:centre-privacy` markers.
> Edit the markers in source files; re-run to refresh this tour.

---

## Quick Reference

| Aspect | Detail |
|--------|--------|
| Tables | `Center` |
| Test files | `tests/api/help-requests-parent-visibility.test.ts` |
| Files in chain | 4 |

---

## Step-by-Step Walkthrough

### 🖥 Frontend Layer

**Step 1** — `components/PrivacySettingsForm.tsx`

> Admin checkbox: may parents read their child's help requests?

**Data flow:** this form → PUT /api/academic/centre-settings/privacy → Center.settings.privacy (centre-scoped)

**Related files:**
- `app/admin/settings/page.tsx, lib/centre-privacy.ts`

---

### 🔌 Router Layer

**Step 2** — `app/api/academic/centre-settings/privacy/route.ts`

> Read/update the centre's privacy choices (e.g. parents see help requests).

**Data flow:** admin settings page → GET/PUT /api/academic/centre-settings/privacy → Center.settings.privacy (centre-scoped)

**Related files:**
- `lib/centre-privacy.ts, app/admin/settings/page.tsx`

**Tables:** `Center`

---

### ⚙️ Service Layer

**Step 3** — `lib/centre-privacy.ts`

> Centre-level privacy choices (an organisation decision, not a code default).

**Data flow:** Center.settings.privacy → readPrivacySettings → help-request routes (parents) / admin settings page

**Related files:**
- `app/api/academic/centre-settings/privacy/route.ts, app/api/academic/help-requests/route.ts`

---

### 🧪 Test Layer

**Step 4** — `tests/api/help-requests-parent-visibility.test.ts`

> Centre decides whether parents can read their child's help requests (default: no).

**Related files:**
- `lib/centre-privacy.ts, app/api/academic/help-requests/route.ts, app/api/academic/help-requests/[id]/route.ts,`
- `app/api/academic/centre-settings/privacy/route.ts`

---
