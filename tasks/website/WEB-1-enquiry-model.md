# WEB-1 Enquiry model and submission

**Status:** Done (2.4.0, PR #173) (shipped together with WEB-2).

## Goal
A demo request or enquiry from the public site is stored, checked on the server, protected from bots, and (when email is
configured) emailed to the owner.

## Scope
- Prisma: `enum EnquiryKind { PARENT CENTRE }`, `enum EnquiryStatus { NEW CONTACTED CLOSED }`, `model Enquiry` (kind, name,
  email, phone?, yearLevel?, location?, message?, consentAt, status default NEW, ipAddress?, timestamps). Global: enquiries
  reach the platform, not a centre. Additive migration written with `prisma migrate diff`.
- `lib/marketing/enquiry.ts`: `parseEnquiry(form)` (server-side validation, honeypot), `submitEnquiry(form, ip)` (rate
  limit: 5 per IP per hour counted from stored rows, so it holds across the PM2 cluster; stores; emails
  `ENQUIRY_NOTIFY_TO` through `sendEmail` when set).
- No user lookup anywhere: the reply never depends on whether the email has an account.

## Acceptance
- A valid parent or centre enquiry is stored with status NEW and `consentAt` set.
- A filled honeypot gets the same success reply and nothing is stored or sent.
- A sixth enquiry from one IP within an hour is refused with a plain message.

## Tests (`tests/api/enquiry.test.ts`)
- Negative: missing name/email, bad email, no consent, Year level 11, message over 2000 characters, honeypot filled (not stored), rate limit hit.
- Positive: parent with Year level stored; centre without phone stored; email sent only when `ENQUIRY_NOTIFY_TO` is set.
- Edge: whitespace trimmed; Year level blank for a centre; line breaks in the name never reach an email header.
