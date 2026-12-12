# Moving a person to another centre

AetherLearn has **no transfer feature yet**. An earlier version of this guide described
`/api/admin/transfer-user/export` and `/import` routes; they were never built.

## What you can do today

- **The person leaves the old centre.** A centre admin opens them under **Users** (`/admin/users`). For staff, use
  **Hand over** first to move their upcoming sessions and opened marking to a colleague. Then deactivate them.
  Their history (sessions, marks, reports, invoices) stays with the old centre. Nothing is deleted.
- **The person joins the new centre.** One email address belongs to one account on the whole platform, so the new
  centre can't add a second account with the same email. Change the email on the old account first. If the person
  has set their own password, only a super admin can change it.
- History does not move. The new centre places the student again (Starting Point Check) and starts a new record.

## What a transfer feature would need

Moving a person's centre (`User.centerId`) touches every centre-scoped record they own: enrolments, attendance,
work, marks, reports, invoices and consents. Each kind needs a decision (move, copy or leave) before it is built.
