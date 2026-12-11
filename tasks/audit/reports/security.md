# Audit: security and logic flows (area `security`), AetherLearn 2.8.0, 2026-12-11

Code reading only. Nothing was edited, built, run or written to the database. One SELECT was run: every centre is still `settings.demo = true`, and part C checked how many lesson plans the platform holds.
Method: I tabulated all 134 `app/api/**/route.ts` handlers (auth / centre / audit use per file), then read them in three parts (A: money, governance, people, auth; B: session lifecycle, reports, help, catch-ups; C: v1 curriculum, marking, rewards, students and the rest). I also read the 35 dynamic `[id]` dashboard/admin pages, `proxy.ts`, `next.config.ts`, `ecosystem.config.cjs`, the XSS sinks and the public env. I checked each finding against the code; the top ones I re-read myself (C-H1, A-M1, B-M2).

## Counts
| Severity | Count | IDs |
|---|---|---|
| High | 1 | C-H1 |
| Medium | 10 | S-M1, A-M1, A-M2, B-M1, B-M2, B-M3, B-M4, C-M1, C-M2, C-M3 |
| Low | 39 | S-L1..S-L2, A-L1..A-L10, B-L1..B-L13, C-L1..C-L14 |

No cross-centre data leak was found. Every `[id]` route and page loads the row and checks its centre (or `canRunConsole` / parent `parentId` / student `studentId`). The one High is a role leak inside a centre: students and parents can read the staff-only answer key.

## Top 5
1. **C-H1 (High).** Students and parents can read every lesson plan (practice answers, the tutor support note). Three GETs have no role check and return the whole row: `app/api/v1/lessons/[lessonId]/route.ts:173-197`, `app/api/v1/assessment-levels/[id]/route.ts` and `app/api/v1/assessment-levels/[id]/lessons/route.ts`. Details in part C below.
2. **A-M1 (Medium).** A supervisor or centre admin can take over a family or staff account. `POST /api/v1/people/[id]/invite` issues a fresh set-password link for any active person, even one who has a password. Production has no email server set up, so the working link comes back in the response (`app/api/v1/people/[id]/invite/route.ts:38-46`).
3. **B-M2 (Medium).** Removing a student from a session hard-deletes the enrolment and everything that cascades from it: outcomes, notes, the work record, paper rows and the RELEASED parent report. This works even on completed sessions, and the uploaded files stay on disk with nothing pointing at them (`app/api/academic/sessions/[sessionId]/students/[studentId]/route.ts:263`).
4. **C-M1 (Medium).** Students can game the level test. They may submit it themselves, see which answers were right, and retry with no limit (`app/api/v1/promotion-tests/[id]/attempts/route.ts`).
5. **S-M1 (Medium).** Production sets `DEMO_LOGINS: 'true'`, so `/login` shows the SUPER_ADMIN password (`admin@lms.com` / `admin123`) to the public (`ecosystem.config.cjs:42`). This is harmless while every centre is a demo centre. It must be turned off, and the seeded passwords rotated, before the first real centre is added.

## Findings from my own pass (S-)

### S-M1. Demo logins, including SUPER_ADMIN, are offered on the production login page
- Where: `ecosystem.config.cjs:42` (`DEMO_LOGINS: 'true'`), `lib/demo-accounts.ts:14-26` (the list includes `admin@lms.com`/`admin123`), rendered by `app/login/page.tsx`.
- Evidence: the list is server-rendered, so it is not in the bundle, but on lms.gagneet.com anyone can read it and sign in as super admin. That account can change platform settings, edit Skill Map steps for everyone (`PATCH /api/v1/skill-steps/[code]`) and read every centre. A SELECT confirms both centres are `settings.demo = true` today. The comment says this is intended before launch.
- Why it matters: it becomes a full compromise the day a real centre is created on this database, and nothing in the code enforces that step (the seed guard OPS-14 protects only the seed).
- Smallest fix: make `demoLoginsEnabled` return false when any centre is not a demo centre. Alternatively, drop SUPER_ADMIN from `ACCOUNTS` and add "DEMO_LOGINS=false + rotate seeded passwords" to the launch checklist.

### S-L1. No Content-Security-Policy or Permissions-Policy header
- Where: `proxy.ts:24-35`, which sets only X-Frame-Options DENY, nosniff, Referrer-Policy and HSTS. `next.config.ts` adds no headers.
- Evidence: the XSS sinks are all safe today. `dangerouslySetInnerHTML` is used only for the theme boot script, server-made QR SVGs and KaTeX with `trust: false` (`lib/math.ts:25`). So a CSP is defence in depth, not a fix for a live hole.
- Smallest fix: add `Permissions-Policy: camera=(self), microphone=(self), geolocation=()` (video sessions need camera and mic) and a report-only CSP first.

### S-L2. Uploaded PDFs are served inline from the app origin
- Where: `app/api/academic/paper-work/[id]/file/route.ts:25-32` (`Content-Disposition: inline`).
- Evidence: the type is sniffed from the bytes and nosniff is set, so HTML can't be smuggled in. A PDF still opens in the browser's viewer on the same origin, where scripts in it are mostly sandboxed. Images are fine.
- Smallest fix: send `attachment` for `application/pdf`, or add `Content-Security-Policy: sandbox` on this response.

Also checked by me and fine: no secret in `NEXT_PUBLIC_*` (only the app version); `lib/demo-accounts` reaches the client only as a type import; uploads live outside `public/`, and `paperFilePath` stops `..` from escaping the folder; `/api/health` gives away only the version and uptime; production forces HTTPS and sends HSTS. All 35 dynamic dashboard and admin pages scope by centre plus owner: parent reports, sessions and payments by `parentId`; student pages by `studentId`; tutor sessions by `tutorId` or `canRunConsole`; tickets by creator or assignee; help requests by centre plus student. `escapeLike` is missed in only one place (C-L9).

## Proposed slices (one PR each)
- **AUD-security-1 (C-H1, C-L1): lesson plans stay staff-only.** Strip `contentData.lessonPlan` (or return `studentView`) unless the role is in `PLAN_READERS`, in all three GETs; promotion test GET via `publicQuestions()`. Tests: neg: a STUDENT or PARENT GET of a lesson, a level or a level's lessons has no `lessonPlan`; pos: a TEACHER gets it; edge: a centre copy for a student of that centre is stripped too.
- **AUD-security-2 (A-M1, A-L8): invite links.** Return the link only when the person has never set a password (or only to CENTER_ADMIN or above for staff targets). Once a password exists, "send a new link" goes by email only and is refused (409) when email is off. Tests: neg: supervisor invites a parent who has a password → no `link` in the response; pos: first invite of a new parent returns the link; edge: a deactivated person → 409 as now.
- **AUD-security-3 (A-M2, A-L6, A-L7): refund and approval consistency.** One path decides a linked refund (the approvals route calls the same `approveRefund` inside its transaction and checks the result); self-approval is checked against the refund's requester; approval types nobody can act on can't be approved; payment re-checks the invoice status in its conditional update. Tests: neg: approving via approvals after a reject via the refunds route → 409; pos: an approval-linked refund approved once credits once; edge: the requester can't approve via either path.
- **AUD-security-4 (B-M1, B-M3): conditional status writes.** Session PUT and help PATCH use `updateMany` with the status they validated. Tests per part B (B1).
- **AUD-security-5 (B-M2, B-L9, B-M4): enrolment and session edits after the end.** Refuse DELETE or adding a student once a session is COMPLETED/CANCELLED or wrapped up; freeze times and title for tutors after the end. Tests per part B (B2, B3).
- **AUD-security-6 (C-M1, C-L2): level test integrity.** Only staff submit; no per-question `isCorrect` for students; one PENDING attempt at a time (unique or conditional); cooldown after a FAILED attempt. Tests per part C (C2).
- **AUD-security-7 (C-M2, C-M3, C-L6, C-L11): student writes can't undo marking or write after the end.** Tests per part C (C3, C4).
- **AUD-security-8 (S-M1, S-L1, S-L2, A-L1, A-L2, A-L3): launch hardening.** Demo logins off once a real centre exists; Permissions-Policy and report-only CSP; PDFs as attachments; case-insensitive email at sign-in; per-account sign-in throttle; shorter JWT refresh for role or deactivation changes. Tests: neg: a non-demo centre exists → no demo list even with DEMO_LOGINS=true; pos: an all-demo database shows the list; edge: `Admin@LMS.com` signs in.
- **AUD-security-9 (other Lows): validation and audit gaps.** B4–B6 and C5 from the parts below, plus A-L4, A-L5, A-L9 and A-L10.

The full findings of each part follow. Part B's IDs are prefixed `B-` here.

---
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

---

# Security part B: session lifecycle, reports, help requests, catch-ups, absences, attendance, plan items

Scope: app/api/academic/sessions/**, app/api/sessions/**, app/api/academic/session-reports/**, app/api/academic/help-requests/** (+ v1 re-exports), app/api/catchups/**, app/api/v1/absences, app/api/academic/attendance/**, app/api/academic/plan-items/**, app/api/academic/tutor/my-day, lib/tutoring/{session-end,session-expiry,wrap-up*,session-report*,outcome-progress}, lib/catchups.ts, lib/help-requests*.ts, scripts/*.ts jobs. Code reading only.

No High findings. No cross-centre leak was found: every [sessionId]/[id]/[studentId] route loads the row and checks its centre, and the teacher checks match.

## Medium

### B-M1. Session status change is not atomic, so a terminal state can be overwritten
- Where: app/api/academic/sessions/[sessionId]/route.ts:221-231 (the transition is validated against `existingSession.status`), :265-274 (`tx.session.update({ where: { id: sessionId } ... status })`, with no status in the where).
- Evidence: the check and the write are separate, and the write is unconditional. Two cases: a leader resolving "did not run" (SCHEDULED→CANCELLED) while the tutor presses Start (SCHEDULED→LIVE), or a Cancel racing with End for all or the expiry job. In each, the last writer wins. That can bring a CANCELLED session back to life, or turn a COMPLETED session (enrolments already ended, catch-ups already made at :336-349) into CANCELLED. Every other flip in this area is conditional: reopen :81, expiry :45, report release, plan items :105, catch-ups :84.
- Why: the session is left in a state its side effects don't match: catch-ups exist for a cancelled session, or a LIVE session is left with its students ended.
- Fix: when `status` changes, write with `updateMany({ where: { id, status: existingSession.status } })` inside the transaction. On count 0, answer 409 "changed meanwhile", then re-read for the response.

### B-M2. Removing a student from a session hard-deletes their work, released report included
- Where: app/api/academic/sessions/[sessionId]/students/[studentId]/route.ts:263-271 (`studentSessionEnrollment.delete`). The schema cascades from StudentSessionEnrollment to SessionOutcome (prisma/schema.prisma:622), TutorNote (:1771), ActivityLog (:1963), SessionPresenceLog (:2015), SessionPlanItem (:2372), PaperWork (:2408) and SessionReport (:2600).
- Evidence: there is no session-status, wrap-up or report check. The session's tutor (or any leader) can delete an enrolment of a COMPLETED session. The wrap-up outcomes, tutor notes, work record and the family's RELEASED report go with it. PaperWork rows are deleted, but the uploaded files stay on disk under UPLOAD_DIR/paper with no row pointing at them.
- Why: this is lost work and lost history. It breaks the house rule "Soft Deletes: use ARCHIVED, never delete", and a parent's report link starts answering 404.
- Fix: refuse (409) once the session is not SCHEDULED, or once the enrolment has `endedAt`, `wrapUpAt` or any SessionReport, PaperWork or AttendanceRecord. Removal should only apply to a booking made by mistake before the session runs.

### B-M3. Help request PATCH is not conditional on the status it validated
- Where: app/api/academic/help-requests/[id]/route.ts:163-171 (`ALLOWED_TRANSITIONS[existing.status]`), :193 (`moveHelpRequests(tx, { id: helpRequestId }, updateData)`).
- Evidence: the where has only `id`. Race: endForStudent / endOpenEnrolments / closeHelpForEndedSessions (lib/tutoring/session-end.ts:39,55; lib/tutoring/session-expiry.ts:71) or a student's cancel sets CANCELLED, and at the same moment the tutor's "Helping now" writes IN_PROGRESS. The request reopens from a terminal state, and its HELP_REQUEST notice is already settled. For a student ended one by one in a still-LIVE session, the request stays open, and the partial unique index then blocks that student from raising a new request, until the session ends. A RESOLVED request can likewise be overwritten to CANCELLED, which loses `resolvedBy` for the response-time stats.
- Fix: pass `{ id, status: existing.status }` as the where. If no id comes back, answer 409.

### B-M4. A tutor can move a completed session's times, which extends their own wrap-up deadline and rewrites what the parent sees
- Where: app/api/academic/sessions/[sessionId]/route.ts:233-259, 266-272. Times and title are written whatever the session's status (the only terminal guard is on `status`). The deadline is computed in app/api/academic/sessions/[sessionId]/wrap-up/route.ts:89-93 via `wrapUpDeadline(s)`, which is `sessionEnd(s) + wrapUpDays` (lib/tutoring/wrap-up.ts:155).
- Evidence: a TEACHER past the wrap-up window can PUT a later `endTime` on their COMPLETED session, and the "Ask a supervisor" lock (leaders only) reopens for them. `title` can also be changed after a report is RELEASED. The parent report page reads `session.title` live (app/dashboard/parent/reports/[id]/page.tsx:30).
- Fix: for COMPLETED/CANCELLED sessions, refuse changes to startTime, endTime and title (or allow them for leaders only).

## Low

### B-L1. Bulk attendance audit rows have no client IP
- app/api/academic/attendance/bulk/route.ts:152-162, 171-181, 186-196: `createAuditLog({...})` is called without `ipAddress: clientIp(request)`. The sibling route sessions/[sessionId]/attendance/route.ts:95 passes it.
- Fix: add `ipAddress: clientIp(request)` to all three calls.

### B-L2. Audit rows record the caller's centre, not the session's (wrong or null centre when a SUPER_ADMIN acts)
- sessions/[sessionId]/students/route.ts:312, students/[studentId]/route.ts:172 and :287, sessions/[sessionId]/mode/route.ts:197 all pass `user.centerId`. OPS-12 already fixed this in the session PUT (:331).
- Fix: pass `liveSession.centreId` / `existingSession.centreId`.

### B-L3. Help requests are readable by every staff role in the centre, FINANCE_ADMIN and ASSESSOR included
- app/api/academic/help-requests/route.ts:59-63 (`else if (user.role !== "SUPER_ADMIN") where.centreId = ...`) and [id]/route.ts:89-96. The list includes student email and the free-text message. The PATCH is limited to HELP_STAFF_ROLES (lib/help-requests.ts:30), but the GETs are not.
- Fix: in both GETs, refuse roles outside HELP_STAFF_ROLES (and STUDENT/PARENT as now).

### B-L4. helpText is not validated
- app/api/academic/help-requests/route.ts:166, 262: `message: helpText` has no type or length check. A non-string gives a 500, and a very large string is stored and shown in the tutor's inbox.
- Fix: require a string or null, at most MAX_HELP_REPLY (2000) characters, and 400 otherwise.

### B-L5. Students can add presence time to sessions that are over
- app/api/academic/sessions/presence/route.ts:44-107: there is no check that the session is LIVE or that the enrolment has no `endedAt`. A student can keep sending HEARTBEATs on any of their enrolments, which raises `activeMs` (shown on the tutor's live page) and writes SessionPresenceLog rows without limit.
- Fix: add `if (!studentCanWork(session, enrollment.endedAt)) return 409`, using the existing helper in lib/tutoring/session-end.ts:21.

### B-L6. A student can mark their own catch-up COMPLETED with no work and earn the badge
- components/catchups/transitions.ts STUDENT_MOVES `PENDING: ["IN_PROGRESS","COMPLETED"]`. app/api/catchups/[id]/route.ts:46-53, 100 then calls `awardBadgesFor`. The `catchup_on_time` badge (lib/rewards/badges.ts:36,45) counts it, and badges are never taken back.
- Fix: drop PENDING→COMPLETED for students (they must start first), or have staff confirm completion before it counts toward the badge.

### B-L7. A parent can withdraw a centre-confirmed absence
- lib/parent-session.ts:124 decides whether the parent made the report by matching the `notes` text (PARENT_NOTE regex). The register routes update with `notes: record.notes`, which is undefined when the tutor sends no note (sessions/[sessionId]/attendance/route.ts:109; bulk :133). So a tutor re-marking the same absence keeps the parent's note text, and the parent can still withdraw it before the start time.
- Fix: decide provenance from `markedById` (the parent's id), not the note text.

### B-L8. Session links accept any URL scheme
- sessions/[sessionId]/mode/route.ts:115-117 uses `new URL()`, which accepts `javascript:`. manage/route.ts:55 has no check, and the session PUT `recordingUrl` (:179, :273) has none either. These are rendered as `<a href>` in app/dashboard/tutor/sessions/[id]/page.tsx:187,193, components/tutoring/SessionListParts.tsx:84 and StudentWorkspace.tsx:241. React 19 blocks `javascript:` URLs in href, so this is defence in depth only.
- Fix: one shared `httpUrl()` check (http/https only), used by all three routes.

### B-L9. Students can be added to a session that has ended or been cancelled
- sessions/[sessionId]/students/route.ts:146-295 has no status check. A student added to a COMPLETED session gets an enrolment with no plan, `endedAt` null and a wrap-up owed. A student added to a LIVE session gets no plan (generateSessionPlans is not called).
- Fix: refuse 409 unless the status is SCHEDULED or LIVE.

### B-L10. A catch-up can be made for a student whose absence has just been corrected
- lib/catchups.ts:48-67: the function reads ABSENT, then creates the package. A Present/Late correction that lands in between finds no package to withdraw, so a stray PENDING catch-up is left for a student who attended. The window is short.
- Fix: in a transaction, re-check `attendanceRecord.status === "ABSENT"` before the create. Alternatively, the nightly job could withdraw PENDING packages whose record is no longer ABSENT.

### B-L11. Some notices don't follow the data
- `SESSIONS_UNRESOLVED_CENTRE` (scripts/remindUnresolvedSessions.ts:57-62) is not in SETTLED_TYPES (lib/notifications.ts:43). A leader keeps "N sessions not resolved" after they are resolved.
- `ABSENCE_REPORTED` stays unread after the parent withdraws the absence (app/api/v1/absences/route.ts:219); a second notice is added instead of settling the first.
- The reminder job also notifies deactivated leaders: line 57 has no `deactivatedAt: null` filter.
- Fix: add `deactivatedAt: null`. Settle ABSENCE_REPORTED (by attendanceId) on withdraw. Settle the centre count when it reaches 0.

### B-L12. Unvalidated JSON fields on the enrolment PATCH
- sessions/[sessionId]/students/[studentId]/route.ts:129-135: `updateData: any`. `exerciseContent`, `assessmentData`, `notes` and `completed` are written as received, with no type or size check, and `no-explicit-any` is broken in a file of the tutoring core.
- Fix: type `Prisma.StudentSessionEnrollmentUpdateInput`, check `completed` is a boolean, `notes` is a string ≤ 2000, and cap the JSON size.

### B-L13. The video token ignores session status and per-student end
- app/api/sessions/[id]/video/token/route.ts:53-65: an enrolled student whose part was ended (or whose session is COMPLETED/CANCELLED) can still get a join token while the Daily room exists.
- Fix: for students, require `studentCanWork(session, enrolment.endedAt)`.

## Checked and fine
- app/api/sessions/[id]/route.ts wraps the academic GET/PUT with no auth of its own; the delegate checks auth, centre, teacher ownership, student/parent participation (classmates' rows and emails stripped) and refuses FINANCE_ADMIN.
- Session create (manage): RBAC SESSION_CREATE, preventCentreIdInjection, tutor/students/class all checked against the session centre, teacher only for themselves, capacity lock, conflict check, audit with clientIp.
- Students add/list/patch/delete: centre and own-session checks, studentId resolved via the (sessionId, studentId) unique key, seat lock against overfill.
- End for one student: endForStudent is conditional (`endedAt: null`) and closes help in the same transaction. End for all: endOpenEnrolments runs in the same transaction as the status change. The expiry job re-checks LIVE, so a tutor's own End or Cancel in between wins.
- Reopen: tutor-only window from closeSettingsFor, leaders unlimited, never after the wrap-up is saved, conditional updates (`status: "COMPLETED"`, `endedAt`, `wrapUpAt: null`), end time moved so expiry doesn't close it again at once, audited.
- Wrap-up: tutor or leader of the centre; the deadline applies to tutors only; outcomes must match exactly the lessons worked; attendance must be marked; a RELEASED report blocks edits, both checked and re-checked inside the transaction (ReportReleasedError). applyAdvances is idempotent (only before≠after, and guarded by currentLessonNumber). Audited with clientIp.
- Session reports: leaders only, centre-checked, release is conditional on AWAITING_REVIEW so two reviewers release and notify once, edits after release are refused, and the parent page shows only a RELEASED report of the parent's own child (404 otherwise). notifyReleased re-reads status RELEASED and never throws.
- Attendance (per session): ATTENDANCE_MARK, validateCentreAccess, teacher only for own sessions, every studentId must be enrolled, statuses and locations whitelisted, no catch-up while LIVE (made at the end), Present/Late withdraws a PENDING package (conditional delete), audited with clientIp.
- Bulk attendance: tutor of the session or a leader of the same centre, only enrolled students.
- Catch-ups: one per attendance (unique on attendanceId, P2002 handled), tenant from the record, status flip conditional on the validated status, resource URLs http(s) only, notes length-capped, students only their own and only status moves, teachers only their own sessions. The overdue job uses the centre's timezone per centre.
- Parent absences: PARENT only, centreId refused in the body, own child only (404), future SCHEDULED sessions only, idempotent, the tutor is notified via notify(), audited with clientIp. Withdraw only before the start and only for a parent-made report (but see L7).
- Help requests: a student raises one only for their own enrolment, in their centre, while LIVE and not ended; one open request per student per session (DB partial unique index plus P2002 → 409); the exercise context must be in the student's plan; priority is staff-only; raise/move go through raiseHelpRequest/moveHelpRequests, which settle HELP_REQUEST notices in the same transaction; a student can only cancel; staff PATCH is limited to HELP_STAFF_ROLES and the centre; replies length-capped; parents gated by the centre privacy setting and own children.
- Plan items: student only their own COMPUTER/WRITTEN items while LIVE and not ended, "done" on computer practice requires a handed-in attempt, staff scoped (teacher own session), locked once wrapped up, status flip conditional, audited.
- Visits: canRunConsole and enrolment must belong to the session. Mode: SESSION_CREATE, centre and teacher checks, room conflict. by-date: teacher own, student and parent own rows only, centre-scoped, FINANCE refused, range capped. my-day: TEACHER only, session centre.
- Video create/delete: tutor or SUPER_ADMIN only, recording only with every guardian's consent, audited with clientIp.
- Jobs: generateCatchups skips LIVE sessions; closeExpiredSessions/closeHelpForEndedSessions conditional updates; reminders de-duplicated within 20 h.

## Proposed slices
- AUD-security-part-B1 (M1, M3): conditional status writes for the session PUT and the help PATCH. Tests: neg: concurrent CANCELLED then LIVE → second gets 409; pos: a normal transition still works; edge: a help request cancelled by endForStudent then tutor IN_PROGRESS → 409, stays CANCELLED.
- AUD-security-part-B2 (M2, L9): enrolment removal and adding only before or while the session runs. Tests: neg: DELETE on COMPLETED or wrapped-up → 409, nothing cascades; pos: DELETE on SCHEDULED works; edge: POST into COMPLETED/CANCELLED → 409.
- AUD-security-part-B3 (M4): freeze times and title of ended sessions for tutors. Tests: neg: TEACHER PUT endTime on COMPLETED → 409; pos: leader allowed (if chosen) / SCHEDULED move still works; edge: status-only PUT unaffected.
- AUD-security-part-B4 (L1, L2, L12, L4): audit IP and centre, input validation. Tests: bulk audit row carries ipAddress; SUPER_ADMIN cross-centre edit logs the session centre; non-string helpText/notes → 400.
- AUD-security-part-B5 (L3, L5, L13, L6, L7): role and lifecycle gates. Tests: FINANCE_ADMIN GET help → 403; heartbeat on ended enrolment → 409; video token for ended student → 403; student PENDING→COMPLETED catch-up → 400; tutor re-mark keeps the parent from withdrawing.
- AUD-security-part-B6 (L8, L10, L11): URL scheme helper, catch-up re-check, notice settling. Tests: `javascript:` meetingLink → 400; ABSENCE_REPORTED settled on withdraw; deactivated leader gets no reminder.

---

# Security audit, part C: v1 student/curriculum/marking/rewards routes, academic classes/homework/settings/paper, gamification, tickets, notifications, users, lesson-builder

Code reading at master (v2.8.0). One SELECT was run against the DB to confirm data shape (noted under C-H1).

## High

### C-H1. Students and parents can read every lesson plan, including the practice answers and the tutor support note
- **Where:**
  - `app/api/v1/lessons/[lessonId]/route.ts:183-205` (GET): the only check is "signed in"; it returns the full `AgeAssessmentLesson` row.
  - `app/api/v1/assessment-levels/[id]/route.ts:11-60` (GET): includes `lessons` (every column) for the whole level.
  - `app/api/v1/assessment-levels/[id]/lessons/route.ts:32-90` (GET): `findMany` with no `select`, for the whole level (all subjects unless `?subject=`).
- **Evidence:** the lesson plan is stored in `contentData.lessonPlan`. Platform rows get it from the seed (`prisma/seed-curriculum.ts:56`, `withPlan`); centre copies get it from `copyContentData` (`lib/curriculum/centre-lessons.ts:37-41`). The plan holds `answer` on every practice item and worked example (`lib/curriculum/lesson-plan.ts:14-31`). A SELECT on production found 84 platform lessons with `contentData ? 'lessonPlan'`. The code itself says the plan must not reach these users:
  - `lesson-plans/[lessonId]/route.ts:12` keeps `PLAN_READERS` to staff only ("the plan holds answers, so students, parents and finance never get it").
  - `student-lessons/[lessonId]` sends students `studentView(plan)`, which strips the answers and the support note.

  None of the three routes above applies either rule.
- **Why it matters:** this is a staff-only answer key reaching the wrong roles. Any signed-in student can call `/api/v1/assessment-levels/<levelId>/lessons` and get every plan for the level, with answers. That makes the "Try one" check and practice items meaningless, and goes against the house rule that answer keys never reach students.
- **Smallest fix:**
  - Students, parents and finance: drop `contentData` (or run it through `studentView`) in all three GETs. Simplest is `select`/`omit: { contentData: true }`, or a role gate like `PLAN_READERS`.
  - Staff don't need `contentData` here either: `lesson-plans/[lessonId]` already serves the plan to them.

## Medium

### C-M1. Level test (promotion test) can be brute-forced: per-question right/wrong feedback, unlimited immediate retries, student may self-submit
- **Where:** `app/api/v1/promotion-tests/[id]/attempts/route.ts`
  - :236-248: `STUDENT` may POST its own attempt.
  - :60-100: `autoGrade` stores `{ questionId, answer, isCorrect, marksAwarded }`.
  - :560-569: `stripAnswerKey` only removes `correctAnswer`, so `isCorrect` stays.
  - GET :140-176 returns the same answers to a student or parent.
- **Evidence:** there is no attempt count, cooldown or "attempt in progress" check. `AgePromotionTest` has no max-attempts field (`prisma/schema.prisma` around :2270). A FAILED attempt leaves the placement `readyForPromotion` true, so the student can resubmit at once. Each response says which answers were right. Multiple-choice Level Tests (`lib/curriculum/papers.ts`) converge to a pass within a few calls. The only UI caller is the tutor's `PromoteStudentClient.tsx`, so student self-submission isn't needed by any screen.
- **Why it matters:**
  - Promotion moves the placement and pays XP.
  - It notifies the family (`ASSESSMENT_PROMOTED`).
  - It is the academic decision parents see.
  - Students can game it from the browser console.
- **Smallest fix:**
  - Remove `STUDENT` from the submitters (the tutor submits on the student's behalf), or
  - strip `isCorrect`/`marksAwarded` for non-staff in `stripAnswerKey`, and refuse a new attempt while the last one for the placement is newer than N hours.

### C-M2. A student can knock a marked (mastered) level lesson back to SUBMITTED, which also re-notifies the tutor
- **Where:** `app/api/v1/student-placements/[id]/lesson-completions/route.ts:190-215` and :282-318.
- **Evidence:**
  - `STUDENT_STATUSES = ["IN_PROGRESS", "SUBMITTED"]`.
  - The upsert writes `status` with no check on the current status, so a `MARKED` or `COMPLETED` row becomes `SUBMITTED` (or `IN_PROGRESS`). The old `score` stays.
  - `isMastered` needs a done status (`lib/academic/promotion-readiness.ts:26-27`), so the next `refreshLessonProgress` drops the lesson from `lessonsCompleted`. It can also clear `readyForPromotion`.
  - Each SUBMITTED sends `ASSESSMENT_LESSON_SUBMITTED` to the placing tutor (:366-382), with no dedupe.
- **Why it matters:**
  - Marked work is lost.
  - Promotion readiness regresses.
  - The tutor's marking queue fills again.
  - The tutor can be flooded with notifications.
- **Smallest fix:** for students, make the write conditional: `updateMany({ where: { ..., status: { in: ["NOT_STARTED","IN_PROGRESS","NEEDS_REVISION"] } } })`, or refuse when the existing row is MARKED or COMPLETED. Only notify when the status actually changes to SUBMITTED.

### C-M3. Exercise start/submit write into a session after it has ended for the student
- **Where:** `app/api/v1/exercises/[id]/start/route.ts:66-74` and :127-133; `app/api/v1/exercises/[id]/submit/route.ts:127-141`.
- **Evidence:**
  - `start` checks only that `sessionEnrollmentId` belongs to the caller. It never checks `endedAt` or the session status.
  - `submit` uses the attempt's stored enrolment and still calls `recordWork(EXERCISE_SUBMIT)` and flips plan items to DONE.
  - The other student write routes refuse with `ENDED_FOR_STUDENT`: `paper-work/route.ts:60`, `plan-items/[id]/route.ts:75`, `help-requests/route.ts:234` and `student-lessons` via `studentCanWork`. CLAUDE.md says student write routes ask `studentCanWork()`.
- **Why it matters:** after "End session for this student" or the wrap-up, the student can still change the session's work record and plan-item states. That includes a wrapped-up plan, which is supposed to be locked (WF-3d), and the report the tutor already wrote.
- **Smallest fix:**
  - In `start`: select `endedAt` and `session { status, endTime }` with the enrolment and refuse `!studentCanWork(...)` with 409 `ENDED_FOR_STUDENT`.
  - In `submit`: still save the attempt, but skip `recordWork` and the plan-item update when the enrolment can no longer work.

## Low

- **C-L1. Promotion test GET strips only `correctAnswer`.** At `promotion-tests/[id]/route.ts:85-92`, a centre-authored test that carries `hint`, `explanation`, `answer`, `correctIndex` etc. leaks those to students. Fix: use `publicQuestions()` from `lib/exercises.ts` (the same `ANSWER_KEY_FIELDS` list).
- **C-L2. Promotion attempt race leaves an orphan PENDING attempt.** At `promotion-tests/[id]/attempts/route.ts:400-412`, the attempt row is created outside the grading transaction. When `AlreadyPromotedError` fires (a concurrent double submit), the PENDING row stays and shows in the marking queue. Fix: create the attempt inside the same `$transaction`.
- **C-L3. Manual XP has no total cap.** At `app/api/gamification/award-xp/route.ts`, each award is capped at `XP_AWARDS.TUTOR_STAR`, but the count is unlimited and there is no daily cap. A tutor can mint spendable prize-shop XP for one student by looping. It is audited. Fix: a per-tutor/student/day cap, the same as tutor stars.
- **C-L4. Tutor notes visibility differs between list and detail.**
  - `GET /api/v1/tutor-notes` refuses `FINANCE_ADMIN` (`tutor-notes/route.ts:52`).
  - `GET /api/v1/tutor-notes/[id]` lets FINANCE_ADMIN (and ASSESSOR) read any INTERNAL note in the centre by id (`[id]/route.ts:96-101`).
  - Fix: refuse FINANCE_ADMIN in the detail GET too.
- **C-L5. Tutor note POST trusts `courseId` from the body** (`tutor-notes/route.ts:214-221`). It isn't checked against the student's centre, and the response `include`s that course's title and slug, a small cross-centre read. `content` has no type or length check. Fix: `findFirst({ id: courseId, centerId: student.centerId })`, and cap `content`.
- **C-L6. Lesson completion grader fields are unvalidated** (`lesson-completions/route.ts:203-206`, :250-262):
  - `score`, `feedback`, `timeSpentMinutes` and `sessionId` go straight into the upsert. A non-number gives a 500, and `score` can exceed `maxScore` (percent over 100).
  - `sessionId` can name another centre's session.
  - Grader status `COMPLETED` skips `markBlock` (only MARKED and NEEDS_REVISION are checked, :238-242) but still counts as done for mastery.
  - Fix: type and range checks; run `markBlock` for COMPLETED too; check that `sessionId` is in the placement's centre.
- **C-L7. Homework PATCH accepts `totalScore` above the max** (`academic/homework/[id]/route.ts`, `totalScore` check :213-221), so a percentage over 100 feeds `homeworkXp`. `feedback` is untyped. Fix: `totalScore <= maxScore`.
- **C-L8. `/api/users/me` PATCH validation gaps** (`app/api/users/me/route.ts:94-101`):
  - `name` has no type or length check.
  - `themePreference`, `languagePreference` and `ageTier` aren't checked against their enums (a 500 instead of a 400).
  - Staff and parents can change their own `dateOfBirth` and `ageTier`.
  - `avatar` allows any external http(s) URL, a tracking pixel shown to staff who view the student.
  - Fix: enum and length checks; restrict `avatar` to site paths or https.
- **C-L9. `assessment-grid` search doesn't use `escapeLike()`** (`app/api/v1/assessment-grid/route.ts:130`, `contains: search`). This breaks the house rule; `%` and `_` act as wildcards. It doesn't cross centres (`centerId` is applied).
- **C-L10. `lesson-builder` POST has no audit log** for creating or updating course modules, lessons and plans (`app/api/lesson-builder/route.ts`, no `audit` import).
- **C-L11. Exercise submit stores unvalidated client JSON** (`exercises/[id]/submit/route.ts:36-37`, :111-121): `answers` and `questionTimes` are stored as sent, and `timeSpent` may be negative. Fix: cap the array length and the per-item shape; `timeSpent >= 0`.
- **C-L12. A super admin's class gets the wrong centre** (`academic/classes/route.ts:129-150`). POST writes `centreId: user.centerId!` (the super admin's home centre) while `teacherId` may be in another centre, so the class lands in the wrong centre. Fix: use `teacher.centerId` for SUPER_ADMIN.
- **C-L13. Assessment CSV export is not audited** (`app/api/v1/assessment-export/route.ts`). It is a bulk PII export (name, email, date of birth for the whole centre). The formula-injection guard is present.
- **C-L14. Student "Try one" reveal is client-driven** (`student-lessons/[lessonId]/route.ts:64-80`). `wrongSoFar` comes from the client, so a student can send a big number and get the worked answer at once. This is low impact because the answer is shown after a few tries by design.

## Checked and fine
- Exercises:
  - GET strips `expectedAnswers` and in-question keys via `publicQuestions` for students and parents.
  - `check` returns only verdict, hint or shown, and validates the attempt owner, `IN_PROGRESS` and the index.
  - `submit` has an atomic `IN_PROGRESS` flip (no double submit).
  - `start` checks that the homework or enrolment is the student's own and includes the exercise.
  - `canUseExercise` limits access to the centre or the platform.
- Homework: GET (student own, parent children, staff centre); POST and batch (student, course, enrolment and exercise all in the student's centre; `preventCentreIdInjection`; audited); PATCH (centre check, `markBlock`, XP idempotent per homework).
- Award redeem: atomic stock decrement and conditional `deductXP` (no double spend), prize-shop switch, centre match, audited. Redemption PATCH: conditional PENDING flip, refund idempotent per redemption, audited.
- Tutor notes: parents and students get EXTERNAL notes for own or children only (list and detail); edit is the author or admin; delete is admin only; the audit never copies the text.
- Marking queue: GET, claim, flag and marks. Centre from the session only, a body `centreId` is refused, a tutor is limited to `tutorMarkSource`, release and moderation are permission-gated, and everything is audited.
- Promotion tests: list is staff-only, detail hides other centres' tests, PATCH uses `canEditCurriculumRow`. Attempts check the placement owner, level and subject, `isEffectiveForCentre`, centre, `readyForPromotion`, and promote conditionally (`AlreadyPromotedError`); XP is idempotent per attempt.
- Placements: GET and PATCH are centre-checked, students see their own, parents their children. A level change resets readiness. Staff may override `readyForPromotion` explicitly: an intended override, audited.
- Skill checks: the centre comes from the student, `preventCentreIdInjection`, a tutor only for their own students, graded server-side.
- Skill steps: SUPER_ADMIN only.
- Assessment levels: PATCH is SUPER_ADMIN only; the lessons POST uses `curriculumOwnerFor` and `canEditCurriculumRow`.
- Curriculum, LP-5: `centre-copy` POST/DELETE and `plan` PUT use `editorCentre` (session centre only) and are audited. `suggestions` is tutor only, with the centre from the session, notifies deciders and is audited. `lesson-plans/[id]` is staff only and centre-checked.
- Assessment grid, KPIs and export: centre-scoped (`User.centerId` is non-null in the schema, so the `?? undefined` fail-open can't happen). The export neutralises CSV formulas; so does `supervisor-overview/export` (`csvCell`, `OVERVIEW_ROLES`, same loader as the page).
- Student goals, tutor stars, student traits, group goals, consents, `students/[id]/assessments`, `next-content`, `courses/[id]`: role, centre and parent-child checks present; writes audited. Consents take the centre from the student and refuse `centreId` in the body.
- Academic classes, members and schedule: admin roles, `validateCentreAccess`, teacher and student in the class's centre, audited.
- Centre settings: GET and PUT need `CENTRE_SETTINGS_MANAGE` (or the session-close permission). `writeCentreId` honours `?centreId` for SUPER_ADMIN only. The base GET exposes only tutoring limits. Platform settings: SUPER_ADMIN only. `students/[id]/mastery-rules`: centre plus `isTutorsStudent`.
- Paper work:
  - Upload sniffs magic bytes (JPEG, PNG, WebP, PDF), has a 10 MB cap, random storage keys, and a path-escape guard (`paperFilePath`).
  - It checks consent and refuses a student whose session is ended or not live.
  - Serving uses `paperActor` (staff, own student, parent), `nosniff` and `no-store`.
  - PATCH has `markBlock`, a validated mark and an audit.
- Gamification `award-badge`: staff only, same centre, student target, idempotent, audited.
- Tickets:
  - Centre via `getCentreIdForQuery`/`validateCentreAccess`.
  - VIEW_OWN users are limited to tickets they created or are assigned.
  - Internal comments are hidden from non-admins and never notified.
  - Update, assign, close and escalate are permission-gated; the assignee must be in the centre.
- Notifications: every read, delete and read-all is scoped by `userId: session.user.id`.
- `users/theme` (enum-checked), `users/tour` (own row).
- `lesson-builder`: the course is scoped by centre (and `teacherId` for teachers), and the module and lesson are checked against that course.

## Proposed slices
- **AUD-security-part-C1: lesson plans stay staff-only (C-H1, C-L1).**
  - Neg: STUDENT and PARENT GET of `/lessons/[id]`, `/assessment-levels/[id]` and `/assessment-levels/[id]/lessons` contain no `contentData` and no `answer` text.
  - Neg: a promotion test GET as a student has no `hint`/`explanation`.
  - Pos: TEACHER still gets the plan via `/lesson-plans/[id]`.
  - Edge: a centre copy's plan doesn't leak; a lesson with null `contentData`.
- **AUD-security-part-C2: level test integrity (C-M1, C-L2).**
  - Neg: a STUDENT POST to attempts gets 403 (or no `isCorrect` in its response); a second attempt inside the cooldown gets 409.
  - Pos: a tutor submits on the student's behalf and the student is promoted.
  - Edge: a concurrent double submit leaves no PENDING orphan.
- **AUD-security-part-C3: student status writes can't undo marking (C-M2, C-L6).**
  - Neg: a student SUBMITTED on a MARKED completion gets 409 and the row is unchanged.
  - Neg: a grader score that is a string, or above max, gets 400; COMPLETED is refused while another marker's claim holds it.
  - Pos: a student IN_PROGRESS→SUBMITTED notifies once.
  - Edge: NEEDS_REVISION→SUBMITTED is allowed.
- **AUD-security-part-C4: ended-for-student on exercises (C-M3, C-L11).**
  - Neg: start with the enrolment of an ended student gets 409 `ENDED_FOR_STUDENT`; submit after the end saves the attempt but writes no ActivityLog and no plan-item DONE.
  - Pos: a live enrolment works.
  - Edge: homework without an enrolment is unaffected.
- **AUD-security-part-C5: small validation and audit gaps (C-L3, L4, L5, L7, L8, L9, L10, L12, L13).**
  - Neg: FINANCE_ADMIN GET of an internal note gets 403; another centre's `courseId` on a note gets 404; homework `totalScore` above max gets 400; a bad theme or ageTier enum gets 400; manual XP over the daily cap gets 429.
  - Pos: `assessment-grid` search with `%` matches literally; a lesson-builder save writes an audit row; an export writes an audit row.
  - Edge: a super admin creates a class for another centre's teacher and the class lands in the teacher's centre.
