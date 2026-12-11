# AUD-security-2: invite links can't take over an account that has a password (A-M1, A-L8)

Status: In review (branch `aud/security-2-invite-links`)

## Goal
No supervisor or centre admin can get a working set-password link for someone else's existing account. Staff still never
set or see passwords.

## Findings (verified against master 2.8.1)
- **A-M1** confirmed. `POST /api/v1/people/[id]/invite` issued a fresh Invitation for any active person in the centre and
  returned `link` whenever `sendEmail` returned false. Production has no `EMAIL_SERVER_HOST`, so it always did. Accepting it
  sets the password and stamps `passwordChangedAt`, which also signs the real owner out.
- **A-L8** confirmed. `planImport` answered "This student is in another centre…" / "belongs to someone in another role or
  centre" for any address in a CSV.

## Scope
- `ownPasswordSet(person)` (`lib/people-db.ts`): `passwordChangedAt` set, or an accepted invitation (accepted before OPS-11
  added the field). Accounts made by staff start with an unusable password, so false = they never signed in.
- Invite route: password set + no `EMAIL_SERVER_HOST` → 409 with a message naming **Forgot password?**, nothing issued and
  older links left alone. Password set + email on → reset-worded email only, never `link`; a failed send cancels the new
  link (502). Never-set → as before (link back when not emailed). Audit gains `passwordSet`.
- Person page: description and button (**Email a new link**) when they have a password; outcome "Link emailed to …".
- Import: one message per column, "The parent's email is already in use." / "The student's email is already in use.".
- Guides: supervisor, centre admin, parent, super admin. API reference. CHANGELOG.

Out of scope (owner decision): a manager may still change a person's email (`PATCH /api/v1/people/[id]`) and then email a
link to the new address. See the PR.

## Tests (`tests/api/invitations.test.ts`, `tests/api/people-import.test.ts`)
- Negative: a password-holder (from `passwordChangedAt`, from an old accepted invitation, a staff target by a centre admin)
  with email off → 409, no link, no Invitation, no older link expired, no email.
- Positive: with email on, a password-holder gets a reset-worded email; the response has no `link`; audit has `passwordSet`.
  First invitations still return the link when not emailed (existing tests).
- Edge: email on but the send fails for a password-holder → 502 and the new invitation is expired.
- A-L8: a parent or student of another centre, or another role, all get "… is already in use."; no message names a centre or role.
