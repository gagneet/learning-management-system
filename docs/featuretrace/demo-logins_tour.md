# FeatureTrace Tour: `demo-logins`

> **Auto-generated** by `repolens featuretrace map` from `@featuretrace:demo-logins` markers.
> Edit the markers in source files; re-run to refresh this tour.

---

## Quick Reference

| Aspect | Detail |
|--------|--------|
| Test files | `tests/api/demo-accounts.test.ts, tests/login.spec.ts`, `tests/login.spec.ts, tests/api/demo-accounts.test.ts` |
| Files in chain | 3 |

---

## Step-by-Step Walkthrough

### 🖥 Frontend Layer

**Step 1** — `app/login/page.tsx`

> /login: a server page so the demo credentials are rendered only when DEMO_LOGINS allows.

**Data flow:** request → visitorSession() (WEB-9: signed in → SignedIn notice) · else demoAccounts(process.env) → LoginForm (client) (global)

**Related files:**
- `lib/demo-accounts.ts, app/login/LoginForm.tsx, lib/password-reset.ts (OPS-11: "Forgot password?" only when email is set up)`

---

### 🏛 Domain Layer

**Step 2** — `lib/demo-accounts.ts`

> The seeded demo accounts offered on /login, shown only when DEMO_LOGINS allows it.

**Data flow:** app/login/page.tsx (server) → demoAccounts(process.env) → LoginForm "Try a demo account" (global)

**Related files:**
- `prisma/seed.ts, prisma/seed-demo-extras.ts, tests/helpers/login.ts`

---

### 🧪 Test Layer

**Step 3** — `tests/api/demo-accounts.test.ts`

> Demo logins are opt-in for production and list one student per age band plus the Assessor.

**Data flow:** env (DEMO_LOGINS, NODE_ENV) → demoAccounts → /login list (global)

**Related files:**
- `lib/demo-accounts.ts, app/login/page.tsx`

---
