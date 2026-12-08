# R2-5: Add, edit and deactivate people in the app (todo, P1)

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

**Decision needed**: one sign-in with several roles, or one account per role (today: one role per account).
