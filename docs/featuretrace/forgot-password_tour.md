# FeatureTrace Tour: `forgot-password`

> **Auto-generated** by `repolens featuretrace map` from `@featuretrace:forgot-password` markers.
> Edit the markers in source files; re-run to refresh this tour.

---

## Quick Reference

| Aspect | Detail |
|--------|--------|
| Test files | `tests/api/forgot-password.test.ts`, `tests/api/forgot-password.test.ts (route and rules)` |
| Files in chain | 5 |

---

## Step-by-Step Walkthrough

### 🖥 Frontend Layer

**Step 1** — `app/forgot-password/ForgotForm.tsx`

> OPS-11: the email form; whatever the address, it shows the one answer the route gives.

**Data flow:** form → POST /api/auth/forgot-password { email } → the same message for every address (global)

**Related files:**
- `app/forgot-password/page.tsx, app/api/auth/forgot-password/route.ts`

---

**Step 2** — `app/forgot-password/page.tsx`

> OPS-11: /forgot-password (no sign-in): ask for a link by email. Not found while email is off.

**Data flow:** forgotPasswordEnabled → ForgotForm → POST /api/auth/forgot-password → the emailed /invite/[token] link (global)

**Related files:**
- `app/forgot-password/ForgotForm.tsx, app/api/auth/forgot-password/route.ts, app/login/LoginForm.tsx`

---

### 🔌 Router Layer

**Step 3** — `app/api/auth/forgot-password/route.ts`

> OPS-11: POST { email } (no sign-in). 404 while email is off; otherwise the same 200 answer for

**Data flow:** POST → forgotPasswordEnabled → resetAddress → 200 FORGOT_SENT → after(issuePasswordReset) (global)

**Related files:**
- `lib/password-reset.ts, app/forgot-password/ForgotForm.tsx`

---

### ⚙️ Service Layer

**Step 4** — `lib/password-reset.ts`

> OPS-11: the work behind "Forgot password?", run after the response so the answer and its

**Data flow:** route after() → PasswordResetRequest (limits; no address kept) → User (active) → Invitation (sha256, 30 min, older revoked)

**Related files:**
- `app/api/auth/forgot-password/route.ts, lib/invitations.ts, app/api/invitations/accept/route.ts, app/forgot-password/page.tsx`

---

### 🧪 Test Layer

**Step 5** — `tests/api/forgot-password.test.ts`

> OPS-11: "Forgot password?" — same answer for every address, work after the response,

**Data flow:** tests → POST /api/auth/forgot-password · issuePasswordReset · POST /api/invitations/accept · passwordChangedSince (global)

---
