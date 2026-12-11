# AUD-security-10: an email change can't take over an account; super-admin password reset

Status: Done (2.9.0, PR #232)

## Goal
No one below super admin can take over someone's account by changing its email (owner decision 2026-12-11, (a)). A person
who has forgotten their password while the site doesn't send email can still get back in, through the super admin.

## Findings (verified against master 2fc57a8)
- Confirmed. After AUD-security-2, `PATCH /api/v1/people/[id]` still let a supervisor or centre admin set any
  password-holder's email to their own address; with email on, **Email a new link** or **Forgot password?** then sends the
  link to them.
- The only route that changes an existing user's email is `PATCH /api/v1/people/[id]`. The families, students and staff
  routes only create people; the people import matches by email and never changes it (`lib/people-import.ts`); the approval,
  invitation-accept, theme, tour and `users/me` routes don't write `email`.
- There is no self-service email change: `PATCH /api/users/me` doesn't accept `email`, and `/dashboard/profile` shows it
  read-only. So "they change it themselves in Profile" isn't possible today (families). Not built here: it needs a
  current-password check (no password-change form exists in Profile either). Staff can change their own on their person page.

## Scope
- PATCH: a new `email` for someone else with `ownPasswordSet` → 409 "… has their own password, so only a super admin can
  change their email." for every role below `SUPER_ADMIN`. Never-signed-in people, unchanged emails (case-insensitive after
  `personFields`), other fields, and your own email still work.
- Person page: **Email** read-only for them, with the hint.
- `POST /api/v1/people/[id]/reset` (new, small separate route; the invite route stays staff-only): `SUPER_ADMIN` only,
  person in any centre, `accountBlock` (no super admin accounts, your own included), active, `ownPasswordSet`. Same
  `Invitation` (sha256 only, 7 days), older unused links expired in the same transaction, link returned once, audited
  (`superAdminReset: true`, client IP), `notify("PASSWORD_RESET_ISSUED")` (new informational template, HIGH, link
  `/dashboard/profile`).
- Person page: **Password reset** section, **Create a reset link**, for super admins only.
- Guides: super admin, centre admin, supervisor, parent. API reference. CHANGELOG. Notifications README.

## Decisions
- A super admin can't reset their own account (or another super admin's): 403 via `accountBlock`. A reset is something done
  for someone else and audited as such; a signed-in super admin needs no link, and a stolen super-admin session shouldn't be
  able to mint a fresh credential for that account.
- The reset works across centres: the super admin is the platform administrator, and it is the only way back in for a
  family in another centre while email is off. (Other person-page edits stay read-only across centres.)
- The reset is refused for someone who never set a password (409): that is an invitation, sent by their centre.

## Tests (`tests/api/people.test.ts`, `tests/api/super-admin-reset.test.ts`)
- Negative: centre admin or supervisor changing a password-holder's email (from `passwordChangedAt` or an old accepted
  invitation; a tutor too) → 409, nothing written or audited; another centre's person → 404; supervisor, centre admin,
  finance admin, tutor, parent reaching the reset → 403 before the person is read; signed out → 401.
- Positive: staff fix the email of someone who never signed in; a super admin changes a password-holder's email; a centre
  admin changes their own; super-admin reset → link once (sha256 stored), older link cancelled, audit row with who / for whom
  / IP and no token, person notified with a link to their profile.
- Edge: deactivated person → 409; super admin resetting their own or another super admin's account → 403; never-set → 409.
