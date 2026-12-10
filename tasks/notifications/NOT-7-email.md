# NOT-7 Email through the same helper

**Status (2026-12-10):** Todo. After OPS-1 (nodemailer upgrade).

## Goal
An email is a copy of a notification, with the same words and link, in one plain-text layout.

## Scope
- `notify(type, userId, data, { email: true })`: after writing the row, sends `sendEmail` to the user's address with
  subject = title, body = "Hello <name>," / message / "Open it here: <NEXTAUTH_URL + link>" / a footer naming the centre.
- `lib/tutoring/session-report-db.ts` `notifyReleased` uses it; the invitation email uses the same layout function
  (it has no notification row).
- No email without an address; no email for staff-only types unless asked.

## Tests
- Negative: no host → no send, row still written; a user without an email → no send; a name or title with `\r\n` or
  over 200 characters is cleaned (line breaks removed, trimmed) before it goes into the subject or body.
- Positive: subject and body for `SESSION_REPORT_READY` match the in-app title, message and link.
- Edge: a link with a query string is kept whole.
