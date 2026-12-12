# Audit of 2.8.0 (2026-12-11): security, performance, WCAG 2.2 AA, simplification

Four read-only audits of master at `v2.8.0` and the live site. Full reports, with evidence, tests per slice and what
was checked and found fine: [reports/](reports/) (`security.md` with parts A–C, `performance.md`, `wcag.md`,
`simplify.md`). Finding ids (C-H1, A-M1, P-M1, M3 …) refer to those reports.

| Audit | High | Medium | Low |
|---|---|---|---|
| Security and logic flows | 1 (C-H1, fixed in 2.8.1) | 10 | 39 |
| Performance | 0 | 9 | 9 |
| WCAG 2.2 AA | 0 | 9 | 12 |
| Simplification and dead code | 0 | 9 | 12 |

No data leak across centres was found (all 134 API handlers and 35 `[id]` pages check the record's centre). Pages are
fast today (server 46–136 ms, LCP 0.2–0.4 s); public pages have 0 axe violations.

## Slices, in priority order

One PR each; the slice's tests (negative, positive, edge) are in the report section named. Agents write the slice file
here (`AUD-<area>-<n>.md`) when they start.

| Priority | Slice | What | Report | Status |
|---|---|---|---|---|
| Done | AUD-security-1 | Lesson plans stay staff-only (C-H1) | security C1 | Done (2.8.1, PR #218); promotion test hint/explanation (C-L1) left for AUD-security-6 |
| P0 | [AUD-security-2](AUD-security-2.md) | Invite links can't take over an account that has a password (A-M1, A-L8) | security A | Done (2.9.0, PR #221) |
| P0 | [AUD-security-5](AUD-security-5.md) | No removing a student or editing times/title once a session has ended (B-M2, B-M4, B-L9): removal deletes outcomes, notes and the released report | security B | Done (2.9.0, PR #224) |
| P0 | [AUD-security-6](AUD-security-6.md) | Level test integrity: staff submit, no per-question right/wrong for students, one attempt at a time, cooldown (C-M1, C-L1, C-L2) | security C2 | Done (2.9.0, PR #226) |
| P1 | AUD-wcag-1 | Focus you can see and find: solid focus ring, `scroll-padding-top`, bell item focus (M1, M5, M7) | wcag | Done (2.9.0, PR #223) |
| P1 | AUD-wcag-3 | Phone/zoom nav drawer as a modal dialog: focus moves in, Escape closes, nothing behind is reachable (M2) | wcag | Done (2.9.0, PR #229) (on AUD-wcag-1) |
| P1 | [AUD-performance-1](AUD-performance-1.md) | Curriculum out of the live console's and student session pages' bundles (P-M1, 156 KB gzip) | performance | Done (2.9.0, PR #220) |
| P1 | [AUD-performance-3](AUD-performance-3.md) | Polls pause when the tab is hidden (P-M4) | performance | Done (2.9.0, PR #227) |
| P1 | [AUD-logic-1](AUD-logic-1.md) | Opening Assessor Home claims a marking item (`AssessorQueue.tsx:164`; tutor queue too); student homework list keeps the 30 oldest (P-L8, = AUD-performance-9, done here) | performance "outside this area", P-L8 | Done (2.12.0, PR #248) |
| P0 | AUD-security-10 | Email change can't take over an account (owner, 2026-12-11): (a) staff can't change the email of anyone who already has a password: they change it themselves; plus a **super-admin reset**: the super admin can issue a set-password link for a person who has a password while email is off, shown once to the super admin, audited, and the person is told in the app | AUD-security-2 report (PR #221) | Done (2.9.0, PR #232) |
| P1 | [AUD-logic-2](AUD-logic-2.md) | Paper-marked Level Test can't promote: the tutor's score is ignored (attempt stays PENDING) and releasing the mark saves only feedback; with AUD-security-6 an unmarked paper attempt also blocks a new one. Marking a paper Level Test sets the outcome and promotes on a pass | AUD-security-6 report (PR #226) | Done (2.12.0, PR #252) |
| P1 | [AUD-logic-4](AUD-logic-4.md) | **Add Promotion Test** never works: the form (`/admin/assessments/[levelId]`, Promotion Tests tab) sends no questions, so `POST /api/v1/promotion-tests` always answers 400, and it reads the response wrongly. Reuse the AUD-ui-5 question editor (`LevelTestEditForm`, `lib/academic/level-test-edit.ts` validation) for create | AUD-ui-5 report (PR #242) | Done (2.12.0, PR #250) |
| P1 | [AUD-logic-3](AUD-logic-3-tutor-own-students.md) | Tutors read every student unless the centre switches on "own students only" (owner, 2026-12-11): one guard for every route; leaders and the assessor stay centre-wide | AUD-ui-1 review (PR #230) | Done (2.10.0, PR #237) |
| P1 | [AUD-security-4](AUD-security-4.md) | Conditional status writes for session PUT and help PATCH (B-M1, B-M3) | security B | Done (2.12.0, PR #246) |
| P1 | [AUD-security-7](AUD-security-7.md) | Student writes can't undo marking or write after the session ended for them (C-M2, C-M3) | security C3, C4 | Done (2.12.0, PR #251) |
| P1 | [AUD-security-3](AUD-security-3.md) | One path decides a linked refund (A-M2, A-L6, A-L7) | security A | Done (2.12.0, PR #249) |
| P1 | [AUD-simplify-2](AUD-simplify-2.md) | Retire ~20 uncalled API routes (~5,400 lines), incl. `gamification/award-badge` (any tutor awards badges) and the unescaped search in assessment-grid | simplify | Done (2.12.0, PR #247) |
| P2 | [AUD-wcag-2](AUD-wcag-2.md) | Reflow at 320 px (table `sr-only` overflow, supervisor cards, filters, revenue chart) (M3) | wcag | Done (2.12.0, PR #261) |
| P2 | [AUD-wcag-4](AUD-wcag-4.md) | Contrast: chart labels, young band Help and Back (M4, M8) | wcag | Done (2.12.0, PR #259) |
| P2 | [AUD-wcag-5](AUD-wcag-5.md) | Skip link target on every page (13 pages; assessor queue has no `<main>`) (M6) | wcag | Done (2.12.0, PR #256) |
| P2 | [AUD-performance-2](AUD-performance-2.md) | Fonts, logo, favicon, cache headers (P-M2, P-M3): ~293 KB on every page | performance | Done (2.12.0, PR #254) |
| P2 | [AUD-performance-4](AUD-performance-4.md) | Tutor Home query shape (P-M5, P-M6) | performance | Done (2.12.0, PR #264) |
| P2 | [AUD-performance-5](AUD-performance-5.md) | Supervisor overview counts with groupBy (P-M7) | performance | Done (2.12.0, PR #260) |
| P2 | [AUD-performance-6](AUD-performance-6.md) | Notifications `[userId, createdAt]` index and select (P-M9) | performance | Done (2.12.0, PR #257) |
| P2 | [AUD-performance-8](AUD-performance-8.md) | Dashboard `loading.tsx`; static vs dynamic public pages (P-M8) | performance | Done (2.12.0, PR #263); loading shell withdrawn at release (it turned every page redirect into a late client redirect) |
| P2 | [AUD-simplify-4](AUD-simplify-4.md) | Remove the dead 1.x age-tier system (old `localStorage.ageTier` can enlarge the whole site) (M2) | simplify | Done (2.12.0, PR #255) |
| P2 | [AUD-simplify-5](AUD-simplify-5.md) | One owner for dates and ages (11 age calculations, 3 rules) (M3) | simplify | Done (2.12.0, PR #265) |
| P2 | [AUD-simplify-7](AUD-simplify-7.md) | `canReadStudent` owner (10 hand-written copies) (M5) | simplify | Done (2.12.0, PR #266) |
| P2 | [AUD-simplify-9](AUD-simplify-9.md) | Test-suite health: tests that test themselves, 46 conditional E2E skips incl. tenancy (M8, M9) | simplify | Done (2.12.0, PR #262) |
| P2 | [AUD-simplify-10](AUD-simplify-10.md) | Docs drift: CLAUDE.md paths and tree, video doc, transfer guide; `owners --check` green | simplify | Done (2.12.0, PR #267) |
| P3 | AUD-security-8 | Launch hardening: demo logins off once a real centre exists, CSP report-only, Permissions-Policy, duplicate/conflicting security headers (S-M1, S-L1, S-L2, A-L1–A-L3) | security | At go-live, with OPS-14 part 2 |
| P3 | [AUD-security-9](AUD-security-9.md) | Remaining validation and audit-log gaps (Lows): fee plans, Origin check, help reads, presence, catch-up moves, absence provenance, links, audit IP/centre | security | Done (2.12.0, PR #273) |
| P3 | [AUD-wcag-6](AUD-wcag-6.md) | Explainer video transcript and audio description; Pip loop; status announcements (M9) | wcag | Done (2.12.0, PR #270) |
| P3 | [AUD-wcag-7](AUD-wcag-7.md) | Widen `tests/a11y.spec.ts` (widths, roles, themes); young path list semantics (Low 2); invitation outcome announced | wcag | Done (2.12.0, PR #272) |
| P3 | [AUD-performance-7](AUD-performance-7.md) | Per-render memoisation (P-L4) | performance | Done (2.12.0, PR #268) |
| P3 | [AUD-simplify-1](AUD-simplify-1.md) | Delete dead files and exports (~23k lines, mostly docs) | simplify | Done (2.12.0, PR #271) |
| P3 | [AUD-simplify-6](AUD-simplify-6.md) | One guard stack; 17 permissions never checked (M4, L4): class routes on rbac, 14 keys deleted | simplify | Done (2.12.0, PR #274) |
| P3 | [AUD-simplify-8](AUD-simplify-8.md) | One help queue (M6) | simplify | Done (2.12.0, PR #269) |
| P1 | AUD-ui-1 | **Assign homework** (tutor): pick students or a group, one or more exercises, due date; one prefix: `v1/homework` (the `academic/homework` routes and `/batch` are gone) ([slice](AUD-ui-1.md)) | simplify M1 | Done (2.9.0, PR #230) |
| P1 | AUD-ui-2 | **Reward redemptions** (centre staff): list pending, fulfil or reject with a reason; the student and parent are told (`v1/award-redemptions`) | simplify M1 | Done (2.9.0, PR #231) |
| P1 | [AUD-ui-2b](AUD-ui-2b.md) | Tutors hand out prizes too (owner, 2026-12-11): `/dashboard/tutor/rewards`, centre-wide; the student's own tutors get the notice | AUD-ui-2 | Done (2.10.0, PR #236) |
| P2 | [AUD-ui-3](AUD-ui-3.md) | **Prize catalogue** (centre admins and supervisors): add, edit, archive the prizes students redeem points for (`v1/awards`, moved onto `lib/rbac` `REWARD_CATALOGUE_MANAGE` from `api-middleware`) | simplify M1, M4 | Done (2.11.0, PR #241) |
| P2 | [AUD-ui-4](AUD-ui-4.md) | **Edit or delete a tutor note** (author edits; author or centre leader deletes; same centre; audited) (`v1/tutor-notes/[id]`) | simplify M1 | Done (2.11.0, PR #239) |
| P2 | [AUD-ui-5](AUD-ui-5.md) | **Edit a level test** (super admin for platform, leaders for centre copies, as `lib/academic/curriculum.ts` rules) (`v1/promotion-tests/[id]`) | simplify M1 | Done (2.11.0, PR #242) |
| P3 | [AUD-ui-6](AUD-ui-6.md) | **Group goals** (tutor sets this week's shared goal for their class, from the session page; students told once) (`v1/group-goals`) | simplify M1 | Done (2.11.0, PR #240) |
| P2 | [AUD-ui-7](AUD-ui-7.md) | **All Courses** notes that English and Maths F–10 are in the Skill Map, not courses, and links there (owner, 2026-12-12) | owner decision | Done (2.12.0, PR #245) |

## Owner decisions from the audit
- AUD-simplify-3 (owner, 2026-12-11): **build a screen for every API-only feature**: "they are required and useful". So
  AUD-simplify-2 must not delete homework, awards, redemptions, group goals, tutor-note or promotion-test routes; the
  screens are AUD-ui-1 to AUD-ui-6 above. Each slice: check the route against current rules first (centre from the
  session, rbac, audit, `notify()`), fix what the audit found, then build the screen with the house components and
  link it from the role's navigation (no orphan pages), and update the role guide.
- From NOT-10: `TICKET_ASKED`, `ASSESSMENT_READY_FOR_PROMOTION`, `ASSESSMENT_LESSON_SUBMITTED` ask for action but don't settle yet; seeded data without the notification the app would send (released report, ticket replies, promotion-ready, lessons to mark).
