# R2-5: Add, edit and deactivate people in the app (done in 2.2.0: R2-5a #134, R2-5b #136, R2-5c #142)

**Seen**: "Manage Users" (supervisor) and "All Users" (admin) are a list with search, role filter and sort. There is no way to
add a student, a parent or a tutor, change a name or date of birth, link a child to a parent, move someone to another centre,
reset a password or deactivate an account. In code `app/admin/users/` is one page and `app/api/users/` has only `me` and
`theme`. Every person on the live site came from the seed. The student's profile says "Your centre keeps this up to date", and
the centre cannot.

**How others do it**: Teachworks adds a family first and then students under it, one form each, and offers a bulk import of
families and their students from a spreadsheet template with a choice of creating or updating profiles
(https://intercom.help/teachworks-e2d272c6e669/en/articles/11472433-adding-a-family,
https://blog.teachworks.com/2023/07/teachworks-import-templates-speed-up-data-recording/). School platforms do the same with a
CSV template per user type and a per-row result (https://help.managebac.com/hc/en-us/articles/360026717512).

**Scope** (three PRs)
1. **R2-5a Families and students**: "Add family" (parent name, email, phone) → "Add student" under it (name, date of birth,
   school year, starting levels or "book a placement assessment", consents asked of the parent at first sign-in). Edit and
   deactivate. Centre admin and supervisor, own centre; audited; `lib/tenancy.ts` for the centre.
2. **R2-5b Staff**: add tutor / assessor / supervisor / finance (centre admin and above), role change with an approval for
   upward changes, deactivate (sessions and marking reassigned first).
3. **R2-5c Import and first sign-in**: CSV template (one row per student, family columns repeated), dry run with a per-row
   result, create-or-update; an invitation link to set a password (no password typed by staff); "send a new link" as the reset.

**Acceptance**
- A centre admin can take a new family from nothing to a student booked into a session without the database
- Deactivated people cannot sign in and drop out of pickers, but their history stays (no deletes)
- No screen shows or sets another person's password; invitations expire and are single-use
- A parent sees only their own children; a student under the centre's age rule cannot be created without a parent
- Every create, edit, role change and deactivation is in the audit log

**Tests**
- Negative: supervisor cannot create a centre admin; centre from the request body is refused (`preventCentreIdInjection`);
  duplicate email; a student's date of birth in the future; import row with an unknown column
- Positive: family + two children; staff added and seen in the planner's tutor list; import dry run then apply
- Edge: a parent who is also a tutor (one email, two roles?) — decide; twins with the same name; moving a student to another centre

**Decision (2026-12-09)**: one account per role, as today. A person with two roles has two accounts.

**R2-5a built (2026-12-09)**
- Schema: `User.phone`, `User.deactivatedAt`, `User.foundationYear` (calendar year in Foundation, so the school year asked here
  for R2-4 never goes stale: `schoolYearOf`). Migration `20261210100000_people_management`, additive.
- Rules (pure): `lib/people.ts` (`personFields`, `schoolYearOf`, `signInBlocked`, `FAMILY_MANAGERS`); request handling:
  `lib/people-db.ts` (`familyRequest`: role, `preventCentreIdInjection`, centre "today"; `unusablePassword`).
- Routes: `POST /api/v1/families`, `POST /api/v1/families/[id]/students`, `PATCH /api/v1/people/[id]`, each audited.
- Screens: `/admin/users` (Add family, names open the person), `/admin/users/families/new`, `/admin/users/[id]`.
- Sign-in: `lib/auth.ts` refuses a deactivated account and drops its token at the next 5-minute refresh.
- Pickers filtering `deactivatedAt: null`: planner, assessment create, class create/edit, fees, homework batch. Lists and
  history (My Students, reports, analytics) still show deactivated people.
- Decisions made here: a student's email is required (sign-in is by email; twins need one each); every student is added under
  a parent, which meets "no student without a parent" for every age (no age rule needed yet); moving a student to another
  centre is not offered (a centre can't reach another centre's records; SUPER_ADMIN moves stay for R2-5b).
- Not yet: consents at first sign-in (parents use Permissions today; the prompt belongs with R2-5c's first sign-in), the
  booking step of "family to session" uses the existing planner.

**R2-5b built (2026-12-09)**
- Rules: `lib/staff.ts` (`STAFF_ROLES`, `canAssignRole`, `roleChange`, `roleChangeBlock`, `roleChangeOf`); data:
  `lib/staff-db.ts` (`heldWork`, `handOver`, `isLastCentreAdmin`). Migration `20261210110000_role_change_approval`.
- Ranks: tutor = assessor < supervisor = finance admin < centre admin. A move up is a `ROLE_CHANGE` approval (7 days) decided
  by a centre admin who did not ask (a move to centre admin: a super admin); the requester may withdraw it. A move down or
  between peers applies at once. Applying checks the person still has the old role and is active.
- Who: centre admins add and change staff below centre admin; super admins also centre admins. Supervisors manage families
  only (negative test: a supervisor can't add staff or a centre admin).
- Deactivation refuses while the person tutors upcoming or live sessions or holds draft marks (409 with the counts); the
  handover moves sessions to a tutor/supervisor/admin, skipping and naming any that clash with the colleague's own
  (`findConflicts`, tutor only), and draft marks to a tutor/assessor. The centre's last active centre admin can't be demoted or
  deactivated.
- Proposal not taken: reassigning a tutor's courses (`Course.teacherId`) on deactivation. Courses are history; they stay.
- Edge decided: a parent who is also a tutor has two accounts (the 2026-12-09 decision); family accounts never change role.

**R2-5c built (2026-12-09)**
- Schema: `Invitation` (userId, centreId, tokenHash unique, expiresAt, usedAt, createdById). Migration
  `20261211100000_invitations`, additive. Only the sha256 of a 32-byte base64url token is stored; the token is in the link only.
- Rules (pure): `lib/invitations.ts` (`newInviteToken`, `hashToken`, `passwordProblem`: 10+ characters, not the email;
  `INVITE_DAYS` 7; `INVITE_GONE`, the one calm message). Who may manage an account is now one function shared by the edit and
  invite routes: `accountBlock` in `lib/staff.ts` (families: centre admin or supervisor; staff: centre admin; another centre
  admin: super admin).
- Routes: `POST /api/v1/people/[id]/invite` (expires older unused links, so it is also the reset; emails via `sendEmail()`, and
  returns the link only when it wasn't emailed); `POST /api/invitations/accept` (no sign-in; hash lookup; unused, unexpired,
  account active; bcrypt 10; `updateMany` where `usedAt` null inside the transaction that sets the password, so it is
  single-use under races). Neither `proxy.ts` nor `lib/auth.ts` guards routes (pages and routes check `auth()` themselves), so
  `/invite/*` and the accept route are reachable signed out with no change there.
- Screens: `/invite/[token]` (password twice; a bad link gets the calm message and "Go to sign in"), `/login?password=set`
  ("Password set — sign in…"), the person page's **Sign-in** card (state of the last invitation; "Send invitation" / "Send a
  new link"; "Email isn't set up for this centre: copy the link and send it"), Users → **Import families**
  (`/admin/users/import`: template download, file or paste, Check (dry run) → Apply → "Send invitations to the N new parents").
- Import: `lib/people-import.ts` (`IMPORT_TEMPLATE`, `parseCsv` RFC 4180 with no new dependency, `readImport` with
  `personFields`, `planImport`), route `POST /api/v1/people/import`.
- First sign-in consents: `childrenAwaitingConsent` (`lib/tutoring/consent.ts`): a child with no decision (granted or refused,
  current policy) for a kind Permissions asks; the parent home leads with "Before {child}'s first session: choose photo and
  recording permissions" → Permissions. No redirect. The add-student form now says the parent is asked at first sign-in.
- Decisions: an unknown or missing column refuses the whole file (the header is wrong for every row); a row with more cells
  than columns is a row error. Apply runs only when no row has an error (fix and check again), so a file is all-or-nothing.
  A parent email repeated in the file is one parent (first row's name and phone). An updated student keeps their email, parent
  link and centre. New accounts from one import share one unusable bcrypt hash (one hash per row would take minutes for 500
  rows; nobody knows the password either way). Twins with the same name are fine: an email each. Moving a student to another
  centre by import is a row error. A link shown to staff (email off) is shown once; an emailed link isn't shown at all.
  Accepting doesn't sign anyone out (sessions refresh every 5 minutes as before).
- Not done: rate limiting on accept (256-bit tokens make guessing irrelevant; nginx already limits /api); a "forgot password"
  self-service form (the reset is staff sending a new link, as the slice asks).
