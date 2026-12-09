# R2-5: Add, edit and deactivate people in the app (in progress, P1: R2-5a and R2-5b built)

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
