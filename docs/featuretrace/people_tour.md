# FeatureTrace Tour: `people`

> **Auto-generated** by `repolens featuretrace map` from `@featuretrace:people` markers.
> Edit the markers in source files; re-run to refresh this tour.

---

## Quick Reference

| Aspect | Detail |
|--------|--------|
| Test files | `tests/api/approval-waiting-for.test.ts, tests/api/notifications-settle.test.ts`, `tests/api/invitations.test.ts`, `tests/api/invitations.test.ts (route and rules)`, `tests/api/people-import.test.ts`, `tests/api/people.test.ts`, `tests/api/people.test.ts (routes and rules)`, `tests/api/staff.test.ts`, `tests/api/super-admin-reset.test.ts` |
| Files in chain | 29 |

---

## Step-by-Step Walkthrough

### 🖥 Frontend Layer

**Step 1** — `app/admin/users/PeopleForms.tsx`

> R2-5a: the family forms: add a family, add a student under it, edit a person, deactivate / reactivate.

**Data flow:** form → POST /api/v1/families | …/students | /api/v1/staff | PATCH /api/v1/people/[id] | POST …/handover → router (centre-scoped)

**Related files:**
- `app/admin/users/families/new/page.tsx, app/admin/users/[id]/page.tsx, lib/people.ts`

---

**Step 2** — `app/admin/users/[id]/page.tsx`

> R2-5a/b: a person's page: details, family links, starting levels; for staff: role (upward → approval),

**Data flow:** session + id → prisma.user (same centre unless SUPER_ADMIN, read-only then) → PeopleForms (centre-scoped; the reset is global)

**Related files:**
- `app/admin/users/PeopleForms.tsx, app/api/v1/people/[id]/route.ts, app/api/v1/families/[id]/students/route.ts`

---

**Step 3** — `app/admin/users/families/new/page.tsx`

> R2-5a: "Add family" page: the parent first, then their children on the family's page.

**Data flow:** session (centre admin / supervisor) → NewFamilyForm → POST /api/v1/families (centre-scoped)

**Related files:**
- `app/admin/users/PeopleForms.tsx, app/admin/users/[id]/page.tsx`

---

**Step 4** — `app/admin/users/import/page.tsx`

> R2-5c: "Import families": the CSV template, then a dry run with a result per row, then apply; new parents invited after.

**Data flow:** session (centre admin / supervisor) → ImportForm → POST /api/v1/people/import → POST /api/v1/people/[id]/invite (centre-scoped)

**Related files:**
- `app/admin/users/PeopleForms.tsx, lib/people-import.ts, app/api/v1/people/import/route.ts`

---

**Step 5** — `app/admin/users/staff/new/page.tsx`

> R2-5b: "Add staff" page: the roles offered are the ones the caller may give.

**Data flow:** session (centre admin / super admin) → canAssignRole → NewStaffForm → POST /api/v1/staff (centre-scoped)

**Related files:**
- `app/admin/users/PeopleForms.tsx, lib/staff.ts`

---

**Step 6** — `app/invite/[token]/InviteForm.tsx`

> R2-5c: choose a password from an invitation link (twice, to catch a typo); then sign in.

**Data flow:** form → POST /api/invitations/accept { token, password } → /login?password=set (centre-scoped)

**Related files:**
- `app/invite/[token]/page.tsx, app/api/invitations/accept/route.ts, lib/invitations.ts`

---

**Step 7** — `app/invite/[token]/page.tsx`

> R2-5c: /invite/[token] (no sign-in): a valid link shows "Choose your password"; anything else one calm message.

**Data flow:** token → hashToken → Invitation (unused, unexpired, account active) → InviteForm → POST /api/invitations/accept → /login?password=set (centre-scoped)

**Related files:**
- `lib/invitations.ts, app/api/invitations/accept/route.ts, app/invite/[token]/InviteForm.tsx, app/login/page.tsx`

---

### 🔌 Router Layer

**Step 8** — `app/api/invitations/accept/route.ts`

> R2-5c: accept an invitation (no sign-in): the token's hash finds it; unused, unexpired, account active;

**Data flow:** POST { token, password } → hashToken → Invitation → passwordProblem → $transaction(updateMany usedAt null → user.password) → auditUpdate (centre-scoped)

**Related files:**
- `lib/invitations.ts, app/invite/[token]/page.tsx, app/api/v1/people/[id]/invite/route.ts, lib/password-reset.ts (OPS-11 reset links)`

---

**Step 9** — `app/api/v1/families/[id]/students/route.ts`

> R2-5a: "Add student" under a family: the student joins the parent's centre and links to the parent, audited.

**Data flow:** POST body → familyRequest → parent (same centre, PARENT) → personFields(STUDENT) → prisma.user.create → auditCreate (centre-scoped)

**Related files:**
- `lib/people.ts, lib/people-db.ts, app/admin/users/[id]/page.tsx`

---

**Step 10** — `app/api/v1/families/route.ts`

> R2-5a: "Add family": a parent account in the caller's centre (centre admin, supervisor), audited.

**Data flow:** POST body → familyRequest → personFields(PARENT) → prisma.user.create (centre from the session) → auditCreate (centre-scoped)

**Related files:**
- `lib/people.ts, lib/people-db.ts, app/admin/users/families/new/page.tsx`

---

**Step 11** — `app/api/v1/people/[id]/handover/route.ts`

> R2-5b: hand a staff member's upcoming sessions and claimed marking to colleagues before they leave.

**Data flow:** POST { sessionsTo?, markingTo? } → familyRequest(STAFF_MANAGERS) → colleagues (same centre, active, right role)

**Related files:**
- `lib/staff-db.ts, app/api/v1/people/[id]/route.ts, app/admin/users/[id]/page.tsx`

---

**Step 12** — `app/api/v1/people/[id]/invite/route.ts`

> R2-5c: send an invitation link (first password, or "send a new link" as the reset); older unused links stop working.

**Data flow:** POST → familyRequest → person (same centre, accountBlock, active) → ownPasswordSet → Invitation (sha256 only) → sendEmail | link back once (never-set only) → auditCreate (centre-scoped)

**Related files:**
- `lib/invitations.ts, lib/staff.ts (accountBlock), app/api/invitations/accept/route.ts, app/admin/users/PeopleForms.tsx (InviteButton)`

---

**Step 13** — `app/api/v1/people/[id]/reset/route.ts`

> AUD-security-10: the super admin's password reset. A set-password link for someone who already has a

**Data flow:** POST → auth (SUPER_ADMIN only) → person (any centre; accountBlock, active, ownPasswordSet) → Invitation (sha256 only) → auditCreate → notify PASSWORD_RESET_ISSUED → link back once (global)

**Related files:**
- `app/api/v1/people/[id]/invite/route.ts (staff invitations), lib/invitations.ts, app/admin/users/[id]/page.tsx (ResetButton)`

---

**Step 14** — `app/api/v1/people/[id]/route.ts`

> R2-5a: edit a parent or student (name, email, phone, birth date, school year) or deactivate / reactivate them.

**Data flow:** PATCH body → familyRequest → person (same centre, PARENT/STUDENT) → personFields + active → email lock (ownPasswordSet) → prisma.user.update → auditUpdate (centre-scoped)

**Related files:**
- `lib/people.ts, lib/people-db.ts, lib/auth.ts (signInBlocked), app/admin/users/[id]/page.tsx`

---

**Step 15** — `app/api/v1/people/import/route.ts`

> R2-5c: import families from a CSV: "dry-run" returns a result per row; "apply" does the same in one

**Data flow:** POST { csv, mode } → familyRequest → readImport → prisma.user.findMany (emails) → planImport → $transaction(create/update) → auditCreate/auditUpdate (centre-scoped)

**Related files:**
- `lib/people-import.ts, lib/people.ts, app/admin/users/import/page.tsx, app/api/v1/people/[id]/invite/route.ts`

---

**Step 16** — `app/api/v1/staff/route.ts`

> R2-5b: "Add staff": a tutor, assessor, supervisor or finance admin (centre admin), or a centre admin

**Data flow:** POST body → familyRequest(STAFF_MANAGERS) → canAssignRole → personFields(STAFF) → prisma.user.create → auditCreate (centre-scoped)

**Related files:**
- `lib/staff.ts, lib/people-db.ts, app/admin/users/staff/new/page.tsx`

---

### ⚙️ Service Layer

**Step 17** — `lib/people-db.ts`

> R2-5a: shared request handling for the family routes: who may call, the body, "today" in the centre.

**Data flow:** request + session → familyRequest (role check, preventCentreIdInjection, centre "today") → route (centre-scoped)

**Related files:**
- `lib/people.ts, app/api/v1/families/route.ts, app/api/v1/families/[id]/students/route.ts, app/api/v1/people/[id]/route.ts`

---

**Step 18** — `lib/staff-db.ts`

> R2-5b: what a staff member still holds (upcoming sessions, claimed marking), handing it over, and the

**Data flow:** user id + centre → prisma.session / workMark / user (centre-scoped) → PATCH /api/v1/people/[id], POST …/handover

**Related files:**
- `lib/staff.ts, lib/tutoring/booking-conflicts.ts (findConflicts)`

---

### 🏛 Domain Layer

**Step 19** — `lib/approvals.ts`

> OPS-17: who decides an approval request, so Approvals shows the rest read-only ("Waiting for …").

**Data flow:** viewer + approval (type, requester, metadata) → approvalWaitingFor → approvals page label (centre-scoped)

**Related files:**
- `lib/staff.ts (roleChangeBlock), app/dashboard/supervisor/governance/approvals/page.tsx,`
- `app/api/governance/approvals/[id]/approve/route.ts, app/api/governance/approvals/[id]/reject/route.ts`

---

**Step 20** — `lib/invitations.ts`

> R2-5c: invitation rules (pure): a 256-bit token whose sha256 alone is stored, its life, the password rule.

**Data flow:** invite route → newInviteToken → Invitation.tokenHash; /invite/[token] + accept route → hashToken lookup, passwordProblem (centre-scoped)

**Related files:**
- `app/api/v1/people/[id]/invite/route.ts, app/api/invitations/accept/route.ts, app/invite/[token]/page.tsx`

---

**Step 21** — `lib/people-import.ts`

> R2-5c: the family import (pure): the CSV template, an RFC 4180 parser, each row checked with personFields,

**Data flow:** CSV text → parseCsv → readImport (columns, personFields, duplicates in the file) → planImport (existing users) → POST /api/v1/people/import (centre-scoped)

**Related files:**
- `lib/people.ts, app/api/v1/people/import/route.ts, app/admin/users/import/page.tsx`

---

**Step 22** — `lib/people.ts`

> R2-5a: the rules for adding and editing a family member (pure): fields, school year, who can sign in.

**Data flow:** request body → personFields → { data } | { error } → POST /api/v1/families, …/students, PATCH /api/v1/people/[id] (centre-scoped)

**Related files:**
- `lib/people-db.ts, app/api/v1/families/route.ts, app/api/v1/families/[id]/students/route.ts, app/api/v1/people/[id]/route.ts`

---

**Step 23** — `lib/staff.ts`

> R2-5b: the staff rules (pure): who adds which role, which moves need an approval, who may approve.

**Data flow:** actor role + target role → canAssignRole / roleChange / roleChangeBlock → staff routes and approvals (centre-scoped)

**Related files:**
- `lib/staff-db.ts, app/api/v1/staff/route.ts, app/api/v1/people/[id]/route.ts, app/api/v1/people/[id]/invite/route.ts (accountBlock), app/api/governance/approvals/[id]/approve/route.ts`

---

### 🧪 Test Layer

**Step 24** — `tests/api/approval-waiting-for.test.ts`

> OPS-17: Approvals shows requests the viewer can't decide read-only, "Waiting for <role>".

**Data flow:** fixtures → approvalWaitingFor (pure) → null (may decide) or who decides (centre-scoped)

**Related files:**
- `lib/approvals.ts, lib/staff.ts, app/dashboard/supervisor/governance/approvals/page.tsx`

---

**Step 25** — `tests/api/invitations.test.ts`

> R2-5c: invitation links set a first password (and are the reset): sha256 stored, 7 days, single-use.

**Data flow:** tests → newInviteToken · hashToken · passwordProblem (pure) · POST /api/v1/people/[id]/invite · POST /api/invitations/accept

---

**Step 26** — `tests/api/people-import.test.ts`

> R2-5c: families imported from a CSV (one row per student): dry run with a per-row result, then apply.

**Data flow:** tests → parseCsv · readImport · planImport (pure) · POST /api/v1/people/import (dry run, apply)

---

**Step 27** — `tests/api/people.test.ts`

> R2-5a: families and students added, edited and deactivated in the app (centre-scoped, audited).

**Data flow:** tests → personFields · signInBlocked (pure) · POST /api/v1/families · POST /api/v1/families/[id]/students · PATCH /api/v1/people/[id]

---

**Step 28** — `tests/api/staff.test.ts`

> R2-5b: staff added by a centre admin, role changes (upward ones approved by someone else),

**Data flow:** tests → canAssignRole · roleChange · roleChangeBlock (pure) · POST /api/v1/staff · PATCH /api/v1/people/[id]

---

**Step 29** — `tests/api/super-admin-reset.test.ts`

> AUD-security-10: the super admin's password reset: a set-password link for someone who has a password,

**Data flow:** tests → POST /api/v1/people/[id]/reset (global: super admin only)

**Related files:**
- `app/api/v1/people/[id]/reset/route.ts, lib/notifications.ts (PASSWORD_RESET_ISSUED)`

---
