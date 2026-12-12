# OPS-11 Forgot password

**Status (2026-12-10):** Done (2.6.0, PR #187). Design approved (see `tasks/archive/DECISIONS-2026-12-10.md`); ships switched off until email works (OPS-4). Labels security, enhancement; milestone 5.

## Seen (2026-12-10)
The sign-in page has no "Forgot password". A person who forgets asks the centre for a new invitation link.

## Proposed design
- A **Forgot password?** link on `/login`, shown only when email is configured (`EMAIL_SERVER_HOST` set). Without email,
  the page says "Ask your centre for a new sign-in link".
- `POST /api/auth/forgot-password { email }` always answers the same "If that address has an account, we've emailed a
  link" (no account enumeration), with the same timing for known and unknown addresses (send the email after responding,
  or always do the same work).
- Reuse the invitation token machinery: a single-use, hashed, short-lived token (30 minutes) for an active user
  (`deactivatedAt` null, `signInBlocked()` false). Issuing a new one revokes earlier unused ones.
- The emailed link opens the existing set-password screen; setting the password consumes the token, and signs out the
  person's other sessions if the session store allows it.
- Rate limits: per address (3 an hour) and per client IP (`clientIp(request)`, 10 an hour), on top of the nginx API limit.
- Audit: request (no address in the log for unknown accounts) and password set.
- Staff still never see or set passwords.

## Tests
- Negative: unknown address, deactivated account and rate-limited requests return the same response and send nothing; an
  expired, used or revoked token is refused.
- Positive: a known address gets one email; the link sets the password once.
- Edge: no email configured → no link on `/login` and the route answers 404; two requests → only the newest link works.

## As built (differs from the design)
- Switched on only when `EMAIL_SERVER_HOST` **and** `NEXTAUTH_URL` are set: the emailed link is built from `NEXTAUTH_URL`,
  never from the request's Host header (a caller controls it).
- Limits are counted from a new table `PasswordResetRequest` (user id or null, client IP, time; no address), one row per
  request, so they hold across PM2 processes. Requests with no proxy-set IP share one bucket (fails closed). Rows older
  than a day are deleted by later requests.
- "Signs out the other sessions": sessions are JWTs, so a new `User.passwordChangedAt` is set whenever a password is set
  from a link (invitation or reset); the 5-minute token refresh in `lib/auth.ts` ends any session signed in before it.
- Reset links are `Invitation` rows with `createdById` = the person; the accept route audits them as
  `passwordSetBy: "forgot-password"`. The existing `/invite/[token]` page is the set-password screen.
- Migration `20261214090000_forgot_password` (additive). Tests: `tests/api/forgot-password.test.ts`.
