# AUD-security-9: remaining validation and audit-log gaps (security Lows)

Status: In review: PR #TBD

Findings: every Low in [reports/security.md](reports/security.md) parts A–C not owned by another slice. Each was checked
against master after AUD-security-2..7, AUD-simplify-2 and AUD-simplify-7 had merged (2.11.0 + PR #266).

## Goal
Bad input to an API answers 400 (not 500, not a silent write), privileged writes and bulk exports leave an audit row with
the right centre and IP, and a few small role and lifecycle gaps close. No guard refactor (AUD-simplify-6 does that).

## Already fixed elsewhere (no change here)
| Finding | Fixed by |
|---|---|
| A-L6, A-L7 | AUD-security-3 |
| A-L8 | AUD-security-2 |
| B-L9 | AUD-security-5 |
| C-L1, C-L2 | AUD-security-6 |
| C-L6, C-L11 | AUD-security-7 |
| B-L13 (video token ignores the end) | the route `app/api/sessions/[id]/video/token` no longer exists (AUD-simplify-2) |
| C-L3 (manual XP has no cap) | `gamification/award-xp` retired (AUD-simplify-2); tutor stars keep their daily cap |
| C-L9 (assessment-grid search without `escapeLike`) | `v1/assessment-grid` retired (AUD-simplify-2); the grid page has no free-text `contains` |
| C-L5, content half (`content` unchecked) | `NOTE_MAX` check (AUD-ui-4) |

## Fixed here
| Finding | Fix |
|---|---|
| A-L4 | `parseFeePlan` (`lib/finance/fee-plan.ts`): name ≤ 120, description ≤ 1000, amount a positive `Prisma.Decimal` with ≤ 2 dp, currency `^[A-Z]{3}$`, frequency/status enums, id lists; `feePlanIdsInCentre` checks course and class ids against the plan's centre. No `any`. |
| A-L5 | `DELETE /api/finance/fee-plans/[id]` always archives (audited as an update). |
| A-L9 | `proxy.ts` → `crossSiteWrite` (`lib/same-origin.ts`): an `/api/*` write whose `Origin` host is neither the `Host` nor `NEXTAUTH_URL`'s host → 403. No Origin → unchanged. |
| A-L10 (first half) | Suggestions: 409 while the same tutor has a waiting, unexpired suggestion for the lesson. |
| B-L1 | Bulk attendance: `ipAddress: clientIp(request)` on all three audit rows. |
| B-L2 | Session students POST/PATCH/DELETE and the mode route audit the session's centre. |
| B-L3 | Help GET (list 403, detail 404) only for `HELP_STAFF_ROLES` plus the student and parent. |
| B-L4 | `helpText`: string or null, ≤ `MAX_HELP_REPLY` (2000). |
| B-L5 | Presence: `studentCanWork()` or 409 (`ENDED_FOR_STUDENT`), nothing logged. |
| B-L6 | Students: `PENDING`/`OVERDUE` → `IN_PROGRESS` only; staff keep the direct close. |
| B-L7 | Parent provenance from `markedById === parent` (`withdrawCheck`, `childDetail`), not the note text. |
| B-L8 | `isHttpUrl` (`lib/academic/route-helpers.ts`) for `meetingLink` (mode, manage) and `recordingUrl` (session PUT). |
| B-L10 | `ensureCatchUpForAbsence` calls `withdrawCatchUpForAttendance` after the create: the correction writes its status before it withdraws, so one side always sees the other. |
| B-L11 (deactivated leaders) | The reminder job filters `deactivatedAt: null`. |
| B-L12 | Enrolment PATCH: ids text/null, `completed` boolean, `notes` ≤ 2000, JSON ≤ 50,000 characters; JSON null → `DbNull`. |
| C-L4 | Tutor note detail GET: FINANCE_ADMIN → 404 (the list already refused them). |
| C-L5 | Tutor note POST: `courseId` must be a course of the student's centre (404). |
| C-L7 | Homework PATCH: `totalScore` ≤ max; `feedback` text ≤ 2000. |
| C-L8 | `/api/users/me`: name 1–100, bio ≤ 1000, language code, theme and age tier enums, valid date → 400 instead of 500. |
| C-L10 | Lesson-builder save audited (`Lesson` CREATE/UPDATE, the course's centre, client IP). |
| C-L12 | Class POST: `centreId` = the tutor's centre. |
| C-L13 | Assessment export audited (`AssessmentExport`, row count); it also reads only `studentReadWhere(user)` (the grid's scope; it ignored the own-students switch). |

## Left on purpose
| Finding | Why |
|---|---|
| S-L1, S-L2, A-L1, A-L2, A-L3 | AUD-security-8 (launch hardening). |
| A-L10 (second half: settle notices of expired suggestions) | Needs a new nightly step; the 409 above stops the flood, and an expired item still opens in Approvals. Follow-up if leaders complain. |
| B-L11 (settle `SESSIONS_UNRESOLVED_CENTRE` and `ABSENCE_REPORTED`) | NOT-10 decided both on purpose (tasks/notifications/README.md): the centre count is re-sent daily while sessions are left, and absence notices are information. |
| C-L8 (`avatar` any external https URL; staff and parents change their own date of birth) | The avatar is already limited to http(s) or a site path (mixed content is blocked); an outside image is the user's own choice. Staff and parents' own birth dates have no effect on rules. |
| C-L14 (Try-one reveal is client-driven) | By design the answer shows after a few tries; making it server-side needs a per-try store for little gain. |

## Tests (tests/api/aud-security-9-helpers.test.ts, aud-security-9-routes.test.ts, plus existing files)
- Neg: `javascript:` links refused; a cross-origin `*.gagneet.com` POST refused; fee plan −1 / 0 / 3 dp / bad enum → 400;
  foreign course on a fee plan → 400; FINANCE_ADMIN help list 403, ASSESSOR detail 404; helpText object / 2001 chars →
  400; heartbeat after the end or after the session → 409, nothing logged; student PENDING → COMPLETED not offered;
  tutor re-marked absence → parent can't withdraw; enrolment PATCH bad types → 400; FINANCE_ADMIN note detail → 404;
  foreign `courseId` on a note → 404; homework score 11/10 → 400; bad theme, tier, name, date → 400; second waiting
  suggestion → 409.
- Pos: same-origin write passes; valid fee plan created with a Decimal in the caller's centre; tutor reads a help
  request; live heartbeat counts; own-centre course accepted; valid profile saved and trimmed; lesson-builder and export
  audited; bulk attendance rows carry the IP.
- Edge: no-Origin and GET requests pass; DELETE archives a fee plan, never deletes; a super admin's class lands in the
  tutor's centre and its mode change is audited in the session's centre; a correction racing the catch-up create
  withdraws it; homework score equal to the max is fine.
