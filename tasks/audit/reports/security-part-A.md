# Security audit, part A: finance, governance, people/staff/families, invitations, auth flows, server actions

Scope: app/api/finance/**, app/api/governance/**, app/api/v1/people/**, app/api/v1/staff, app/api/v1/families/**,
app/api/invitations/**, app/api/auth/**, lib/auth.ts, lib/people*.ts, lib/staff.ts, lib/rbac.ts, lib/audit.ts,
lib/request-ip.ts, lib/password-reset.ts, lib/invitations.ts, lib/marketing/enquiry.ts, app/contact/actions.ts,
app/admin/enquiries/actions.ts, components/marketing/try-question-action.ts, app/login/*, config/nginx/lms. Code reading only.

## High

None found.

## Medium

### A-M1. A supervisor or centre admin can take over a family or staff account through the invite link the API returns
- Where: `app/api/v1/people/[id]/invite/route.ts:16-46`, `lib/people.ts:12` (FAMILY_MANAGERS includes CENTER_SUPERVISOR), `lib/staff.ts:53-58` (accountBlock: family accounts open to any family manager), `app/api/v1/people/[id]/route.ts:47-77` (the same roles may change the email).
- Evidence: the route issues a fresh Invitation for any active person in the centre, including someone who already has a password and signs in every day, and when email isn't sent it returns the working link: `...(emailed ? {} : { link })` (line 46). Production has no `EMAIL_SERVER_HOST` (absent from .env.production, `ecosystem.config.cjs` only passes it when set), so `sendEmail` is a no-op and the link always comes back to the caller. `POST /api/invitations/accept` then sets the password and stamps `passwordChangedAt`, which ends the real owner's sessions at their next refresh (`lib/auth.ts:114`).
- Why it matters: "Staff never set or see passwords" (CLAUDE.md), but a single-use set-password link gives the same power. A supervisor can sign in as any parent (their invoices, reports, children's work) or student. A centre admin can do the same to a finance admin or supervisor (accountBlock allows that), and then act with their permissions, for example approving the refund they requested themselves under their own login. The audit log shows the Invitation, but the owner isn't told, and then gets locked out.
- Smallest fix: return `link` only for an account that has never set a password (`passwordChangedAt == null` and no used Invitation). For an account that already has one, send the link by email only, and refuse with 409 "Email isn't set up" when it can't be sent. Optionally restrict re-issuing links for staff accounts to SUPER_ADMIN.

### A-M2. A refund linked to an approval request can be decided through two paths that don't agree
- Where: `app/api/governance/approvals/[id]/approve/route.ts:86-124`, `app/api/governance/approvals/[id]/reject/route.ts:77-93`, `app/api/finance/refunds/[id]/approve/route.ts:258-273`, `app/api/finance/refunds/[id]/reject/route.ts:342-350`, `app/api/finance/_lib/shared.ts:83-150`.
- Evidence:
  1. The approvals route flips the ApprovalRequest in one transaction and calls `approveRefund` afterwards, outside it (line 122). Its return value is ignored. If the refund was already approved or rejected on the Transactions page, the approval still says APPROVED while the refund is REJECTED and no money moves. If `approveRefund` throws, the approval stays APPROVED and the refund stays PENDING.
  2. `/finance/refunds/[id]/approve` and `/reject` never touch `approvalRequestId`, so the linked ApprovalRequest stays PENDING, and can be approved later, after the refund was rejected.
  3. The self-approval guard in the approvals route compares `approval.requestedById` (line 53), not `refund.requestedById`. Someone who requested a refund can approve it through an approval request raised by someone else.
- Scope today: no production code writes `Refund.approvalRequestId`. Only `prisma/seed.ts:2249` links a refund to an approval, so this happens with seeded or imported data, and on the demo site.
- Why it matters: money state and the approval record can contradict each other, and the four-eyes rule can be bypassed on this path.
- Smallest fix: in the approvals route, for REFUND, check `refund.requestedById !== session.user.id`, and move the refund flip into the same transaction (or 409 if `approveRefund` returns null and roll the approval back). In `approveRefund`/`rejectRefund`, also flip the linked approval (`updateMany where { id: refund.approvalRequestId, status: "PENDING" }`). If REFUND approvals are never created by the product, drop the REFUND branch from the approvals routes and remove it from the seed.

## Low

### A-L1. Deactivation, demotion and password resets take up to 5 minutes to reach an open session
- Where: `lib/auth.ts:13,103-121`.
- Evidence: `ROLE_REFRESH_INTERVAL_MS = 5 * 60 * 1000`. Between refreshes the JWT's role and centre are trusted by every route.
- Why it matters: a deactivated or demoted user keeps full API access for up to 5 minutes (documented as intended). There is no absolute session lifetime either: NextAuth's default is 30 days for every role, admins included.
- Smallest fix: accept the trade-off, or check `deactivatedAt` on privileged write routes (finance, people, approvals). Set `session.maxAge` (e.g. 12 h) for admin roles.

### A-L2. No per-account limit on failed sign-ins, and the timing shows whether an address exists
- Where: `lib/auth.ts:28-59`, `config/nginx/lms:107-108`.
- Evidence: an unknown or deactivated email returns before `bcrypt.compare`, so it answers about 50 to 100 ms faster than a wrong password. The only throttle is nginx, at 20 requests a minute per IP. There is no per-account lockout or backoff, and failed sign-ins are recorded only for admin roles.
- Why it matters: you can tell which emails have accounts. Password guessing is limited only per IP, so it spreads across many IPs.
- Smallest fix: compare against a fixed dummy hash when no user is found, and count failed sign-ins per account (stored rows, like `PasswordResetRequest`), refusing after N in 15 minutes.

### A-L3. Sign-in is case-sensitive on the email address
- Where: `lib/auth.ts:28-30` (`where: { email: credentials.email as string }`). `app/login/LoginForm.tsx` doesn't lowercase it either.
- Evidence: stored addresses are lower-cased (`lib/people.ts:42`, `lib/password-reset.ts:29`), but sign-in uses the address as typed.
- Why it matters: "Jane@x.com" can't sign in, and support then resets the password: more resets and more links handed around (see A-M1).
- Smallest fix: `email: String(credentials.email).trim().toLowerCase()`.

### A-L4. Fee plan amounts and fields are not validated
- Where: `app/api/finance/fee-plans/route.ts:83-94`, `app/api/finance/fee-plans/[id]/route.ts:95-104`.
- Evidence: `amount: body.amount` is stored without a Decimal or `>= 0` check. `updateData: any` copies name, currency, status, applicableCourses and applicableClasses straight from the body. The course and class IDs aren't checked against the centre.
- Why it matters: a negative or garbage fee plan, and IDs from another centre stored on a plan (display only; invoice lines are validated separately). `no-explicit-any` is violated.
- Smallest fix: `new Decimal(body.amount)`, refuse NaN or < 0, whitelist the status and frequency enums, and filter the ID arrays with `findMany({ where: { id: { in }, centerId } })`.

### A-L5. A fee plan with no invoices is hard-deleted
- Where: `app/api/finance/fee-plans/[id]/route.ts:196-200`.
- Evidence: `prisma.feePlan.delete` when nothing references the plan. CLAUDE.md says "Soft Deletes: Use ARCHIVED status instead of deletion".
- Smallest fix: always archive.

### A-L6. Approval types nobody can act on are approvable by anyone with APPROVAL_APPROVE
- Where: `app/api/governance/approvals/[id]/approve/route.ts:36-74`. The ApprovalType enum is at `prisma/schema.prisma:848-857`.
- Evidence: FEE_WAIVER, TUTOR_OVERRIDE and PAYROLL_EXCEPTION have no type-specific check and no effect. A CENTER_SUPERVISOR can "approve" a FEE_WAIVER, and nothing changes on the invoice. Only the seed creates them.
- Why it matters: an approval says APPROVED when nothing was applied, which misleads finance.
- Smallest fix: refuse types without a handler (409 "This request type can't be decided here"), or let only FINANCE_REFUND_APPROVE holders decide FEE_WAIVER.

### A-L7. Payment races with invoice cancellation, and free-text fields are unbounded
- Where: `app/api/finance/payments/route.ts:55-84`.
- Evidence: the status check (SENT, PARTIAL or OVERDUE) happens before the transaction. The conditional update checks only `balance >= amount`, so a payment can land on an invoice cancelled in between. `reference` and `notes` (and `reason` in `refunds/route.ts:166`, `comments` in the approvals routes) have no length limit or type check.
- Smallest fix: add `status: { in: ["SENT", "PARTIAL"] }` to the `updateMany` where, and cap the text fields (e.g. 500).

### A-L8. The people import dry-run shows whether an email belongs to another centre
- Where: `lib/people-import.ts:124-128`, `app/api/v1/people/import/route.ts:31-35`.
- Evidence: "This student is in another centre…" and "belongs to someone in another role or centre" answer for any email in a CSV.
- Why it matters: a supervisor can probe whether an address is a user anywhere on the platform, and in which role class. This is partly inherent, because emails are globally unique ("Someone already uses that email address").
- Smallest fix: one message for every foreign match: "This email is already in use".

### A-L9. Route handlers have no Origin check (they rely on SameSite=Lax alone)
- Where: all JSON POST, PATCH and DELETE handlers in scope, for example `app/api/finance/payments/route.ts:34` (`request.json()` parses any content type).
- Evidence: there is no Origin/Host check. Lax cookies block cross-site POSTs, but not same-site ones: any other `*.gagneet.com` host is same-site. Server actions are covered by Next's built-in Origin check.
- Smallest fix (defence in depth): in `proxy.ts`, reject non-GET `/api/*` requests whose `Origin` is set and isn't `NEXTAUTH_URL`'s origin.

### A-L10. A lesson suggestion that is never decided leaves leaders' notices open, and tutors can send unlimited suggestions
- Where: `app/api/v1/lessons/[lessonId]/suggestions/route.ts:43-57`, `lib/curriculum/lesson-suggestions.ts:41`.
- Evidence: every POST creates an approval and notifies every decider, with no per-tutor limit and no check for an existing PENDING suggestion for that lesson. Settling happens only on approve or reject, so a request that expires leaves the "suggested" notices unsettled (no expiry job touches it). Unconfirmed whether a job elsewhere settles expired ones: none found by grep.
- Smallest fix: 409 when the same tutor already has a PENDING suggestion for that lesson, and settle the notices of expired suggestions in an existing nightly job.

## Checked and fine
- Refund request: payment row locked with `SELECT … FOR UPDATE`, so the sum of non-rejected refunds is at most the payment amount, even under concurrent requests (`refunds/route.ts:148-159`). Decimal throughout. Amount must be positive, and centre checked via `validateCentreAccess(payment.centreId)`.
- Refund approve and reject: atomic `updateMany where status: "PENDING"`, can't decide your own request, centre checked, audited with `clientIp`. Approve credits the account and the invoice in one transaction (`_lib/shared.ts:83-129`).
- Payments: an atomic conditional `balance >= amount` update stops overpayment under a race. Decimal, centre checked, audited.
- Invoices: student and fee plan checked in the caller's centre. Decimal line math with `.add`/`.mul`. A student account in another centre is refused. Parents limited to their own children, students to themselves. Send is an atomic DRAFT → SENT flip.
- Approvals list: centre-scoped via `getCentreIdForQuery`. Approve and reject: an atomic PENDING flip with expiry in the same write. The role change is applied in the same transaction, and only if the user still holds the old role and is active. ROLE_CHANGE rules (`roleChangeBlock`): never your own, CENTER_ADMIN target needs SUPER_ADMIN. The lesson-suggestion decider is checked (`canDecideSuggestion`). A failed apply reverts to PENDING. The tutor is notified once, after the flip.
- People and staff: `familyRequest` checks role, rejects `centreId` in the body (`preventCentreIdInjection`) and takes the centre from the session. Target person checked in the caller's centre. `accountBlock`: staff accounts only by centre admins, another centre admin only by a super admin. No self-deactivation or self role change. The last centre admin is protected. Held work is checked before deactivation, and handover targets are validated (same centre, active, right role) and run in one transaction. Email uniqueness is handled, and every write is audited with `clientIp`.
- Staff creation: `canAssignRole` (only a super admin creates a CENTER_ADMIN). Unusable random password, so staff never know it.
- Family and student creation: the parent must be a PARENT in the same centre and active. The student is linked to the parent.
- Import: one transaction, applied only with no row errors. People in other centres and other roles are never touched. Audited per row.
- Invitations and reset links: 256-bit token, only the sha256 stored, single use via an atomic `updateMany usedAt: null`. Expiry is checked in the write, older links are revoked on reissue, and a deactivated account is refused. The password rule is at least 10 characters and not the email. `passwordChangedAt` ends other sessions.
- Forgot password: the same 200 answer for every address. All work happens in `after()` (no enumeration by content or timing). Limits are per IP (10/h) and per address (3/h), stored in the DB so they hold across PM2 processes. The link is built from `NEXTAUTH_URL`, never the Host header. The route returns 404 while email is off (as now).
- Enquiry form: honeypot, server-side validation with length caps, CR/LF stripped from header-bound fields, 5 per IP per hour counted from stored rows. The status change is SUPER_ADMIN-only and audited.
- Try-a-question action: no DB writes, input coerced and truncated to 50 characters, and the answer key stays on the server.
- Sign-out server action and the login flow: client `signIn` posts to `/api/auth/callback/credentials`, which nginx limits to 20/min.
- `clientIp` reads only the proxy-set `X-Real-IP` and validates it with `isIP`. nginx sets `real_ip_header CF-Connecting-IP` from Cloudflare ranges and localhost. The admin login log keeps X-Forwarded-For for diagnosis only. No other X-Forwarded-For reads found.
- `createAuditLog` strips sensitive keys and never fails the operation.
- RBAC: SUPERVISOR has APPROVAL_APPROVE but not FINANCE_REFUND_APPROVE, and the REFUND type is gated on the refund permission in both approvals routes.

Outside this part's scope (for the main report): `ecosystem.config.cjs:42` forces `DEMO_LOGINS: 'true'` in production (intended pre-launch, per its comment); no Content-Security-Policy in `proxy.ts` or `next.config.ts`.
