# OPS-11 Forgot password (design only; needs the owner's sign-off)

**Status (2026-12-10):** Todo, design approved (see `tasks/DECISIONS-2026-12-10.md`); ships switched off until email works. Labels security, enhancement; milestone 5. Not built: it needs a security
review and working email (OPS-4).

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
