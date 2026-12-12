# Changelog

All notable changes to the LMS project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

## [2.13.0] - 2026-12-12

Area guards and the loading screen back, the public site for our own AetherLearn centres with a page for other centres, Level Test on staff screens, tasks archived, and WCAG checks on every public page. No migration.

### Added
- **Loading screen back, after the role checks**: each dashboard area (student, parent, tutor, supervisor, assessor) checks
  sign-in and its roles in its own layout (`guardArea`, `lib/area-guard.ts`), and its loading screen sits below that layout.
  A wrong role or a signed-out visit gets a real redirect before anything is sent; `/dashboard` itself still sends each role
  Home with a real redirect. Pages keep their own, narrower checks. The tutor area is staff only: a parent no longer opens a
  tutor's assessment report (parents have **Year levels & progress**).
- **For tutoring centres** (`/for-centres`, in the header, footer and sitemap): the software our centres run on, offered to
  other tutoring centres by arrangement under a written agreement; no prices or clauses on the site. A draft outline of the
  agreement's topics for the owner's lawyer: `tasks/site/for-centres-agreement-outline.md` (not published).
- The WCAG 2.2 AA E2E check now covers every public page, not only the home and sign-in pages.

### Changed
- **Level Test on staff screens too** (owner, 2026-12-12): the assessor's queue and sidebar, Assessment Levels, the promote page, marking titles, notifications, risk flags, seed text and the role guides say Level Test, the name families already saw (OPS-9). API paths and enum values keep `promotion`.
- **Tasks tidied**: finished slices (the 2.8.0 audit, review 3, the 2026-12-10 decisions and done slices of active features) moved to `tasks/archive/`; `tasks/README.md` lists only open work; AUD-security-8 now sits with the go-live items in `tasks/ops/`.
- **README** describes AetherLearn as the software our own centres run on.
- **Public site speaks for our own centres** (owner, 2026-12-12): the home page, About, Features, Contact and the footer
  present **AetherLearn centres** to families ("AetherLearn is how our tutoring centres run small-group English and
  Maths…"); the FAQ now says AetherLearn runs its own centres. Headline: "Tutoring that your child looks forward to".

### Fixed
- **Loading screen announced (WCAG 4.1.3)**: the loading status no longer carries `aria-busy`, which held back the
  "Loading…" announcement.
- **Public copy**: Privacy and Terms no longer describe centre transfers (there is no such feature) or call the service
  "Learning Management System (LMS)"; Terms say changes are audited, not every view; family pages say **Level Test**, not
  "promotion test"; the finance page says supervisors see money only when the centre allows it.

## [2.12.0] - 2026-12-12

The rest of the December audit (every slice but AUD-security-8, which waits for go-live), the supervisor All Courses card and the Skill Map note on All Courses. Deploy runs one migration (an index on notifications) and needs `npm ci` (a package was removed).

### Added
- **All Courses for supervisors**: a sidebar card to `/admin/courses` (view only; centre admins still publish).

### Changed
- AUD-simplify-6 (M4): one guard stack. `lib/api-middleware` and `lib/api-utils` are gone (`student-goals/[id]` uses
  `auth()`; `parseRequestBody` moved to `lib/academic/route-helpers`), and so are the rbac helpers nobody called. Of the 17
  permissions nothing checked, the three class ones now guard the class routes and screens; the other 14 are deleted. A
  supervisor can no longer create a class through the API (the screen was already admins only). Finance error replies use
  the same wording as every other route. No migration.
- AUD-wcag-7: the accessibility check (`tests/a11y.spec.ts`) now covers every demo role, including the assessor, finance
  and the three student age bands, at 1440, 390 and 320 px in Light, Gray and Dark, and checks reflow at 320 px. It no
  longer changes anyone's saved theme. The young level path is a list again for screen readers (wcag Low 2), and the
  result of **Send invitation** or **Create a reset link** is announced.
- AUD-simplify-8 (M6): one help queue. **Help Requests** for centre leaders is the tutor's queue with the centre's
  requests, the **Open now** and **Median time to acknowledge today** tiles and response times on each row. A request
  opens in the queue with its timeline (same URLs). The selected request is checked with `canReadStudentRecord`.
  Removed the unused `HelpRequestList` and the old detail page. No migration.
- AUD-simplify-1 (L1, L2, L10, M7 part): about 23.9k lines of dead code and docs removed: five unused files
  (`lib/query-helpers.ts`, `CollapsibleSection`, `HelpRequestList`, `lib/config/constants.ts`, the `Wayfinding`
  shim), seven unused exports, the unused recording half of `lib/video-service.ts`, the `@daily-co/daily-react`
  package, and four stale docs (`docs/lms.md`, `TEST_RESULTS.md`, `DEPLOYMENT_SUMMARY.md`,
  `docs/CODE_REFACTORING_SUMMARY.md`). No behaviour change, no migration.
- AUD-simplify-10 (docs drift, L3): CLAUDE.md names only paths that exist (project tree, docs links, lint and test
  lists, badge categories; new line for the student-read owner), checked by `tests/api/claude-md-paths.test.ts`. The
  video doc and the centre transfer guide describe what the app does. `repolens owners --check` passes again
  (carry-over is an allowed plan writer). No migration.
- AUD-wcag-6 (M9, Lows 7–9): each explainer film on the home page has **Read what the film shows**, a timed transcript
  of what the picture shows and every word on screen. Pip flutters once and stops (under 5 s). A done message
  ("Saved.") is announced by screen readers. The read-aloud buttons no longer say "pressed", and **Read to me** stops
  when the student leaves the page.
- AUD-performance-7 (P-L4): one server render reads the centre's row, the signed-in student's own row and the session
  once (React `cache()`, `lib/request-cache.ts`, `auth` in `lib/auth.ts`). Supervisor Today read the centre 5 times per
  refresh, Student Home the student 3 times. No visible change, no migration.
- AUD-performance-4 (P-M5, P-M6): Tutor Home and its 60 s poll read only what they show: today's and this week's
  sessions count seats with `_count` (no student emails, avatars or attendance rows), help requests carry only the
  fields listed, and the numeracy chart is read in the same round trip. **Absent last session** (Home and My Students)
  now looks at the tutor's sessions in the last 8 weeks, not the whole history.
- AUD-performance-8 (P-M8): the public pages stay dynamic on purpose (signed-in
  header in the first HTML, deactivated cookies ignored); the reason is written on `MarketingSession`. The dashboard
  loading placeholder it added was withdrawn before release: it turned every page's redirect into a late client-side one.
- AUD-simplify-9 (M8, M9): tests check the real code and the seed. `assessment-schema.test.ts` (it tested its own
  literals) is gone; the Phase 3 test imports the age-band and Level Test rules. 41 E2E skips on seeded data, the
  cross-centre and cross-tutor checks among them, now fail with "seed must …" instead of passing silently.
- AUD-performance-6 (P-M9): the bell's poll (`GET /api/notifications`, every 30 s) reads one user's newest 50 notices
  on a new `Notification(userId, createdAt)` index and returns only the fields the bell shows (no `data`, `userId` or
  `updatedAt`). The student News card's unread read uses the same index. **Migration:**
  `20261217090000_notification_user_created_index` (one `CREATE INDEX`, additive).
- AUD-performance-5 (P-M7): the centre overview counts **Active students** and **Attendance** in the database (a student
  count and an attendance `groupBy` by status) instead of loading every enrolment and attendance row of the period, twice
  (the Year period loaded two years). The numbers on screen are unchanged. No migration.
- All Courses: a note says English and Maths from Foundation to Year 10 are in the Skill Map, not courses, with a link to the Skill Map and Assessment Levels (AUD-ui-7).

### Fixed
- **Reflow at 320 px (release check)**: a chart's screen-reader table with five or more columns no longer widens the supervisor overview and assessment analytics pages; E2E login waits for the role redirect, and the bell test waits for its notifications.
- AUD-simplify-5 (M3): one rule for a child's age. Every age (profile, student shell band, level gaps, assessment
  grid and export, parent and tutor pages) now comes from `ageInYears`/`decimalAge` in `lib/profile-rules.ts`: the
  exact birthday, with today in the centre's zone (a 29 Feb birthday counts on 1 Mar). Before, three rules (UTC
  birthday, 365.25-day years rounded or floored) could give one child two ages, and a decimal age could reach the next
  year a day early. "Today" as a date key has one helper, `dayKeyInZone`, and local date formatters use `formatInZone`.
- A Level Test marked on paper can now promote (AUD-logic-2). The tutor's paper score is kept: it decides the test at once when the tutor marks Level Tests in their centre (no assessor) or a centre leader records it; otherwise the assessor confirms it. Releasing the mark sets the score and the result by the test's pass mark and, on a pass, moves the student up through the same path as an online test (mastery points, the student told).
- **Contrast** (AUD-wcag-4, M4, M8, Low 1, Low 3): chart percent labels pick ink or white by contrast (white on the light
  greens and oranges was 2.0–2.2:1); the 5–8 **Help** button is the need-help red (5.45:1) and the young **Back** pill
  reads in Gray and Dark; the assessor queue's selected row and the exercise player's incorrect answer letter reach
  4.5:1; level-gap values use text-safe orange and green tokens. Contrast helpers in `lib/design/tokens.ts`.
- Pages fit a 320 px screen (AUD-wcag-2, WCAG 1.4.10 Reflow): screen-reader text in scrolling tables no longer widens
  the page (every scroll region is `relative`); supervisor home, Tutor Home and rubric cards sit in one shrinkable
  column on a phone; `Segmented` filters wrap; the revenue and fees charts shrink their columns (the fees chart shows
  short amounts such as "$12.3k"; the note above it keeps the exact totals); an invoice's line items scroll in their own
  region. No migration.
- **Lighter pages** (AUD-performance-2, P-M2, P-M3, P-L6): Inter (never used) is gone and Atkinson is no longer
  preloaded, so 2 fonts are preloaded instead of 5 (71 KB, was 152 KB). The header logo is 8 KB (was 157 KB), the small
  mark 8 KB (was 45 KB), the favicon 4 KB (was 279 KB) and the home page screenshots 65 KB and 41 KB (were 195 KB and
  116 KB). The logo, favicon and `/marketing/*` images are cached for a week instead of revalidated on every page.
  Unused icons and logo copies deleted. No migration.
- AUD-wcag-5 (M6, Low 10): "Skip to content" now lands on the page on every signed-in screen; 11 pages (student
  exercise and lesson players, help detail and list, level editing, tutor suggestions, catch-up detail) lacked the
  target and the assessor queue had no main landmark. Heading levels no longer skip on Parent Home and the assessor
  queue. A test fails if a dashboard or admin page renders without the target.
- AUD-simplify-4 (simplify M2): a browser that kept a 1.x `ageTier` no longer shows every page in large text, for
  any user; the stale value is cleared on the next visit. The dead 1.x age-tier module (`lib/design/age-tiers.ts`) and
  the theme's unused tier and font-size state are gone. Student shells keep their text sizes (now scoped to the shell
  frame), and students added in the app or by import store the same age tier the shell shows. No migration.
- **Add Promotion Test** works (AUD-logic-4, Assessment Levels → a level → **Promotion Tests**): the form now uses the
  Level Test editor, so it sends questions (it sent none, so every save was refused) and reads the saved test back
  correctly. Pick a subject with no test of your own yet; a centre's new test supersedes the platform one for that centre.
  Only staff who can change tests see the button. `POST /api/v1/promotion-tests` checks the body with the edit rules
  (no `hint`/`explanation`, whole-number marks, total marks from the questions, no `centreId` in the body); defaults now
  match the schema (pass 70, excellence 90). No migration.
- Opening Assessor Home or the tutor's Marking Queue no longer claims the first item; only clicking an item (or a link to it) claims it (AUD-logic-1).
- Student Home's homework list shows all open work and work due in the last 14 days, open first, instead of the 30 oldest assignments (AUD-logic-1, P-L8).

### Security
- AUD-security-9 (audit Lows A-L4, A-L5, A-L9, A-L10, B-L1–B-L8, B-L10–B-L12, C-L4, C-L5, C-L7, C-L8, C-L10, C-L12,
  C-L13): API writes sent by a browser from another origin are refused (403); fee plans are checked (positive Decimal
  amount, enums, course and class ids of the centre) and never hard-deleted (archived); help requests are read only by
  the staff who answer them, and a student's message is capped at 2000 characters; presence time stops when the session
  or the student's part ends; a student starts a catch-up before finishing it; a parent can withdraw only an absence they
  marked themselves; meeting and recording links must be http(s); the enrolment PATCH, homework grading, tutor note
  course, own-profile fields and lesson suggestions (one waiting per tutor per lesson) are validated; a super admin's
  class lands in its tutor's centre; lesson-builder saves and the assessment CSV export are audited (the export lists
  only students the caller may read); bulk attendance audit rows carry the client IP and session audit rows the
  session's centre; a catch-up made while an absence was being corrected is withdrawn; the unresolved-sessions job skips
  deactivated leaders. No migration.
- AUD-simplify-7 (simplify M5): one owner decides who may read a student: `studentReadWhere` / `canReadStudent` (and
  `canReadStudentRecord` for help requests and placements) in `lib/tutor-student-access.ts`. Fourteen hand-written
  copies are gone. Same or stricter for every role: parents and students are now held to their own centre, a tutor with
  "Tutors see only their own students" on no longer reads another tutor's student's homework, help request, placement or
  lesson completions, and a student or user the caller may not read answers 404 (was 403 in most). Registered as the
  repolens concept `student-read-access`.
- AUD-security-7 (C-M2, C-M3, C-L6, C-L11): a student can no longer move a handed-in, marked or completed level lesson back
  to Submitted or In progress (`409`, row unchanged; the write is conditional, so a mark landing at the same moment wins),
  so marked work, mastery and promotion readiness can't regress and the tutor gets one notice per hand-in. Grader fields
  are checked (`score` a number from 0 to the row's maximum, `feedback` text, `timeSpentMinutes` a whole number, `sessionId`
  in the placement's centre, staff only); `COMPLETED` now goes through the marking-ownership check; marking no longer
  wipes the student's time spent. Exercise **start** with a session enrolment refuses `409` once the session ended for the
  student (`ENDED_FOR_STUDENT`) or isn't running; **submit** still saves the attempt but no longer writes the session's
  work record or ticks its plan items; `answers` ≤ 500, `timeSpent` ≥ 0, `questionTimes` a list. No migration.
- AUD-security-3 (A-M2, A-L6, A-L7): one path decides a refund. Approving or rejecting a refund request under **Approvals**
  now goes through the same code as **Transactions**, and either one settles the other in the same transaction, so the
  request and the refund can't disagree; the person who asked for a refund can't approve it through someone else's request.
  Fee waivers, tutor overrides and payroll exceptions (nothing applies them) can only be declined. A payment can't land on an
  invoice cancelled a moment earlier; payment reference and notes, refund reason and approval comments are capped at 500
  characters. No migration.
- Session and help-request status changes are compare-and-set (AUD-security-4, B-M1, B-M3): `PUT /api/academic/sessions/[sessionId]`
  and `PATCH /api/v1/help-requests/[id]` write only while the row still has the status they checked, else `409` "changed
  meanwhile", nothing written. A cancelled session can no longer come back to life, and a help request cancelled when
  the student's session ended is no longer reopened by a late "Helping now". No migration.

### Removed
- **Uncalled API routes** (AUD-simplify-2): `POST /api/gamification/award-badge` and `award-xp` (any tutor could hand-award
  a badge; badges now come only from `awardBadgesFor`, effort from tutor stars), `GET /api/v1/assessment-grid` (its search
  was not escaped), `GET /api/v1/assessment-kpis`, `GET /api/academic/sessions/by-date`,
  `GET /api/v1/students/[id]/next-content`, `/api/v1/students/[id]/assessments`, `/api/sessions/[id]/video/create` and
  `/video/token` (the video page makes the room and token itself, with the same consent gate) and the
  `GET /api/governance/approvals` list (approve and reject stay). Each now answers 404; the screens are unchanged.

## [2.11.0] - 2026-12-11

A screen for every feature that only had an API (owner: "they are required and useful"), each with its route brought up to the current rules first. Prize catalogue for centre admins and supervisors (AUD-ui-3); edit or delete a tutor note (AUD-ui-4); edit a Level Test, with centre copies of platform tests (AUD-ui-5); group goals on the session page (AUD-ui-6). Tutors no longer create or reprice prizes (they still hand them out). No migration. Re-seed: yes (fresh live rooms).

### Added
- **Prize catalogue** (AUD-ui-3, `/dashboard/supervisor/rewards/catalogue`, menu card and a link on **Rewards to hand
  out**): centre admins and supervisors add, edit, archive, put back and delete (only if never chosen) the prizes students
  spend Mastery points on. Search, **Show** (on the shelf, archived, all), sort by points or name; dates in centre time; a note
  when the centre's prize shop is off. New permission `REWARD_CATALOGUE_MANAGE`. No migration.

### Changed
- `/api/v1/awards` and `[id]` (AUD-ui-3): moved off `lib/api-middleware` / `api-utils` onto `lib/rbac`; tutors can no longer
  create or change prizes (`403`); the centre comes from the session only; prizes are validated (name ≤ 80, whole points
  1–100000, stock empty or ≥ 0, https picture link); `q` search is escaped; another centre's prize is `404`; students and
  parents can't open an archived prize; `DELETE` on a prize students have chosen is now `409` instead of a silent archive.
- **Edit a Level Test** (AUD-ui-5, Assessment Levels → a level → **Promotion Tests** → **Edit**): super admin edits the
  platform test; a centre admin or supervisor editing it gets their centre's own copy (**Save as my centre's copy**),
  which then supersedes it for that centre. Title, description, pass and excellence marks, time limit, marking, active,
  and each question's text, type, answer, options and marks. `PATCH /api/v1/promotion-tests/[id]` now validates the
  questions, refuses `hint`/`explanation` on them and any field it doesn't edit, keeps total marks equal to the
  questions' marks, won't change the questions or marks while an attempt waits to be marked (409), and returns 404 for
  another centre's test.
- **Set a group goal** (AUD-ui-6): on a session of a running class, the tutor's session page shows **Group goal: [class]**
  with this week's progress and a form to set or change the goal. Each student is told once when it is set
  (`GROUP_GOAL_SET`); parents aren't told. `POST /api/v1/group-goals` now uses the `GROUP_GOAL_SET` permission, takes the
  centre from the session, lets a tutor set goals only for their own classes (leaders: any in the centre), refuses a
  finished class, an empty class and a class with a student the tutor may not read, and runs weeks Monday to Sunday in the
  centre's time (it was UTC, so Monday morning in Sydney still counted as last week). No migration.
- **Edit or delete a tutor note** (AUD-ui-4): on a student's record, **Notes** tab, each note you wrote has **Edit** (text and
  **Visible to parent**) and **Delete** (asks first). Centre admins and supervisors can delete any note in their centre but
  never rewrite one. An edited note shows "edited". `PATCH`/`DELETE /api/v1/tutor-notes/[id]`: author only for edits (leaders
  could edit before), author or leader for deletes (only admins before); another centre or a student the caller can't read
  answers 404 (was 403); empty text 400; notes capped at 5,000 characters (POST too). Audited with the client IP, without the
  note text. Released session reports never change (they keep their own copy).

## [2.10.0] - 2026-12-11

The owner's decisions on 2.9.0. A centre switch lets centre admins and supervisors limit tutors to their own students (off by default: tutors see every student in the centre); one guard for every student read (AUD-logic-3). Parents are told when homework is set (NOT-11). Tutors hand out or turn down prizes too, and the student's own tutors are told when one is chosen (AUD-ui-2b). Assessors and finance admins no longer read prize requests. No migration. Re-seed: yes (fresh live rooms).

### Added
- **Tutors see only their own students** (AUD-logic-3, Centre Settings → **Staff access**; centre admins and supervisors):
  a centre switch, off by default. Off: a tutor can open any student in the centre (record, homework, goals, notes,
  assessments); searching **My Students** now covers the whole centre, and the record page no longer sends a tutor away from a
  student who isn't theirs. On: a tutor reads only students in their courses or booked into their sessions; anyone else's
  record, homework, goals, notes, traits, stars, assessments, Level Test attempts, prize redemptions and sessions answer
  404 or drop out of lists. Leaders and the assessor always see every student. One guard (`studentReadWhere` /
  `canReadStudent`, `lib/tutor-student-access.ts`); the change is audited. No migration (`Center.settings`).
  Rewards to hand out follows the switch (`redemptionWhere` is now async). `GET /api/v1/award-redemptions/[id]` is for
  prize deciders and the student only: assessors, finance admins and parents get 403 (it carried the student's email).
- Tutors hand out prizes too (AUD-ui-2b, owner 2026-12-11): **Rewards to hand out** at `/dashboard/tutor/rewards` (tutor
  menu), the same screen as the centre's, for any student in the centre. The student's own tutors (a course they teach, a
  session they run) get the **Prize to hand out** notice; other tutors don't. Same rules: one decision, a reason to turn
  down, points back once, audited, student and parent told.
- Notifications: parents get **Homework set** when a tutor sets homework for their child, one per child, naming the first
  exercise, how many more and the due day (NOT-11). It opens the parent overview. No opt-out or overdue reminder yet.

## [2.9.0] - 2026-12-11

Fixes from the 2.8.0 audit, and two new screens. Security: set-password links and email changes can't take over an account, and the super admin can issue a reset (AUD-security-2, -10); a finished session keeps its students and their work (AUD-security-5); the Level Test can't be gamed (AUD-security-6). Accessibility: a focus ring you can see, focus never hidden under the top bar, and the phone menu as a proper dialog (AUD-wcag-1, -3). Speed: the live screens no longer download the curriculum, and polls pause in background tabs (AUD-performance-1, -3). New screens: tutors assign homework (AUD-ui-1); centre staff hand out or turn down prizes (AUD-ui-2). No migration. Re-seed: yes (fresh live rooms).

### Added
- **Rewards to hand out** (AUD-ui-2, `/dashboard/supervisor/rewards`, card on the centre admin and supervisor Home): the prizes
  students chose, with **Hand out** or **Turn down** (with a reason; the points go back). A **Done** tab shows the latest decisions.
- Notifications: **Prize to hand out** for the centre's admins and supervisors when a student chooses a prize (settles when
  decided), and the decision for the student and their parent.

### Changed
- `PATCH /api/v1/award-redemptions/[id]` and `POST /api/v1/awards/[id]/redeem` use `lib/rbac` (`REWARD_REDEMPTION_DECIDE`,
  `REWARD_REDEEM`) instead of `lib/api-middleware`. Tutors can no longer decide redemptions (the front desk does). Another
  centre's redemption is `404`, not `403`. A rejection needs a reason; the "add notes only" update is gone.
- Assign homework (AUD-ui-1). Tutors get a **Homework** page (menu, and **Set homework** on a student's page): the
  homework they set, filtered by Not handed in, To mark or Marked; handed-in rows open the marking detail
  (`/dashboard/tutor/homework/[id]`, no longer an orphan). **Assign homework** picks students (or a whole group from one
  of their sessions), up to 10 exercises in order and a due day in the centre's time. Each student is told once
  (`HOMEWORK_ASSIGNED`) and sees it on Home and Homework.
- `POST /api/v1/homework` takes `studentIds`, `exerciseIds` and a `dueDate` day; it writes the `HomeworkExercise` rows,
  one audit row per assignment and the students' notifications. A tutor may set homework only for their own students;
  switched-off or other centres' exercises and past days are refused. New permission `HOMEWORK_MANAGE` (`lib/rbac.ts`)
  guards it and the grading PATCH.

### Fixed
- Focus you can see and find (AUD-wcag-1, audit M1, M5, M7, Low 6). The focus ring is now solid: the role's ink colour
  on light pages, and its light pill colour in Dark and in the teen sidebar, at least 3:1 in Light, Gray and Dark
  (it was the role colour at 40 %, 1.3–1.9:1). Fifteen controls that drew their own faint ring now use it, as do
  notification items in the bell, the auto-graded switch and "Jump to a page". Focus scrolled into view now clears the
  sticky top bar, the parent and 9–13 headers, and the 5–8 rail (`scroll-padding`).
- The phone and 200 % zoom menu is a proper dialog (AUD-wcag-3, audit M2, Low 4, Low 5). "Open menu" moves focus
  into the menu, the page behind can't be reached with Tab, Escape or a tap outside closes it, and focus goes back to
  "Open menu", which now says whether the menu is open. Bulk Placement on the assessment grid works the same way.
  Escape in the account menu puts focus back on the account button.

### Security
- Level Test can't be brute-forced (audit C-M1, C-L1, C-L2, AUD-security-6). Only staff record a Level Test attempt
  (`POST /api/v1/promotion-tests/[id]/attempts`); a student's own submit gets 403. Students and parents no longer see
  which answers were right or the marks per question, and a student or parent reading a test gets no answer, hint or
  explanation. A new attempt is refused (409) while one at the level waits to be marked, and for 24 hours after a fail
  (`PROMOTION_RETRY_COOLDOWN_HOURS`). The attempt is written in the same transaction as the promotion, so a double
  submit no longer leaves a waiting attempt in the marking queue. The "moved up" notification now names the level the
  student was on, not the level they first started at. No migration, no re-seed.
- A session that has ended keeps its students and its times (audit B-M2, B-M4, B-L9, AUD-security-5). Removing a student
  (`DELETE /api/academic/sessions/[sessionId]/students/[studentId]`) deleted the enrolment with its outcomes, notes, work,
  papers and the family's released report, even on a completed session. It now only undoes a booking: the session is
  still Scheduled and the student has no work recorded; otherwise 409 with the reason. Adding a student to a Completed
  or Cancelled session is refused (409). A tutor can no longer change the times or title of a Completed or Cancelled
  session (that moved their own wrap-up deadline and changed the parent's report); a centre leader still can, audited.
  Rules in `lib/tutoring/session-end.ts` (`enrolmentAddBlock`, `enrolmentRemoveBlock`, `endedSessionEditBlock`).
- Invitation links can't take over an account that has a password (audit A-M1). `POST /api/v1/people/[id]/invite`
  returned a working set-password link to the supervisor or centre admin whenever email wasn't sent, even for someone
  who already signs in. Now the link comes back only for a person who has never set a password; once they have one, a new
  link goes to their email only (409 while the site doesn't send email, 502 and the link cancelled if the send fails). The
  person page says **Email a new link** for them.
- The people import gives one message, "The parent's email is already in use." or "The student's email is already in
  use.", for any address that belongs to someone of another role or centre, so a CSV can't probe where an address is used
  (audit A-L8).
- Staff can't change the email of someone who has their own password (AUD-security-10). A supervisor or centre admin could
  change it to their own address and then get a link to it. `PATCH /api/v1/people/[id]` now answers 409 "… has their own
  password, so only a super admin can change their email." for anyone below super admin; the person page shows the
  **Email** read-only. Someone who never signed in can still be corrected, and staff can change their own.
- Super-admin password reset (AUD-security-10). `POST /api/v1/people/[id]/reset`: a super admin can create a set-password
  link for someone who has a password, even while the site doesn't send email. **Password reset** on the person page shows
  it once, cancels older links, is audited, and tells the person in the app ("Password reset issued").

### Removed
- `/api/academic/homework` (and `/[id]`, `/batch`) and `POST /api/v1/homework/batch`: `/api/v1/homework` is the one
  prefix (audit simplify L12).

### Performance
- The live console, the student session page and the student help page no longer ship the Skill Map curriculum to the
  browser (audit P-M1): about 494 KB less JavaScript each (152 KB gzip). `currentPlanItem` moved to
  `lib/tutoring/plan-item.ts`, and a test stops any client file reaching the curriculum data again.
- Polls pause in a background tab (audit P-M4): the bell, Tutor Home, the live console, Supervisor Today, Today's
  Sessions and the student session page skip their refresh while the tab is hidden, and refresh once when it is
  shown again (`everyVisible` in `lib/visible-interval.ts`). A 401 still stops the bell.

## [2.8.1] - 2026-12-11

Security fix from the 2.8.0 audit: lesson plans no longer reach students or parents through the general lesson routes. No migration, no re-seed.

### Security
- Lesson plans stay staff-only (audit C-H1). `GET /api/v1/lessons/[lessonId]`, `GET /api/v1/assessment-levels/[id]` and
  `GET /api/v1/assessment-levels/[id]/lessons` returned the whole lesson row to any signed-in user, so a student or
  parent could read the plan's practice answers and the tutor's support note. They now leave the plan out for everyone
  (`withoutPlan` in `lib/curriculum/lesson-plan.ts`); other lesson material is kept. Staff still read plans from
  `/api/v1/lesson-plans/[lessonId]`, and students get the answer-free `studentView`.

## [2.8.0] - 2026-12-11

Notifications follow the data: dealt-with items show Done, and opening one already dealt with or removed explains why (NOT-10); lesson suggestion notifications and a tutor's My suggestions page (LP-15); the public site knows a signed-in visitor (WEB-9); the Playwright E2E suite green against the demo database, 527 passed (OPS-3), with three fixes it found; scheduled jobs as systemd timers (OPS-2). Migration: `20261216090000_notification_settled_at` (column and index). Re-seed: yes (the seed clears old notifications and raises the live rooms' help requests through the app).

### Added
- Scheduled jobs as systemd timers (OPS-2): `deploy/systemd/` (`lms-job@.service` and five `lms-job-*.timer`, Sydney
  times), `scripts/jobs.sh` (install, start, stop, status, logs, run, uninstall); the server's `ubuntu-serverctl.sh`
  starts and stops them with the app.
- Playwright refuses to run when the database holds a centre without `settings.demo: true` (OPS-3, `globalSetup`).

### Changed
- Signed-in visitors on the public site (WEB-9): **Go to dashboard** in the phone menu and first in the header's
  account menu; the public pages read the session on the server (`MarketingSession`, `lib/visitor-session.ts`), so the
  header no longer flashes **Sign In** / **Book a demo** and is right without JavaScript; `/login` says
  "You're signed in as {name}." with **Go to dashboard** and **Sign out** (a deactivated account still gets the form);
  the home hero and demo band show **Go to dashboard** instead of **Book a demo** when signed in.
- A lesson suggestion is decided only by someone who can edit the centre's lessons (LP-15): a finance admin now sees it
  as **Waiting for a supervisor or centre admin**, and the approve and reject routes refuse them (403).
- Tasks: WEB-9 to WEB-11 (signed-in visitors, feature screenshots, example report); NOT-9 points at LP-15; OPS-3 runs E2E
  against the demo database and OPS-14 part 2 happens at the move to production (owner, 2026-12-11).
- E2E run (OPS-3): 527 passed, 0 failed, 0 skipped; specs follow the current screens; run steps in `tests/README.md`.

### Fixed
- Gray theme: the student teal on the home page's "How it works" meets 4.5:1 contrast.
- Parent Sessions: each session link is a 44 px tap target on a tablet.
- Live console focus panel: choosing a paper-work photo no longer gets lost before Upload (a `<dialog>` inside a `<p>`
  made React re-render the panel).
- Lesson suggestion follow-ups (LP-15 / NOT-9): supervisors and centre admins of the tutor's centre get a **Lesson change
  suggested** notification that opens the suggestion in **Approvals**; the tutor gets **Lesson suggestion decided** with
  the decision and reason. New tutor page **My suggestions** (`/dashboard/tutor/suggestions`), linked from the lesson's
  **Plan**, lists the tutor's own suggestions and their status.
- Notifications follow the data (NOT-10). A **Help requested** notification is marked read for everyone told once its
  request moves on (acknowledged, being helped, helped, cancelled, or closed with its session); a **Session not started**
  reminder once the session is started or resolved; a **Lesson change suggested** notice once the suggestion is decided.
  Information (badges, reports, replies) is never marked read for the reader. A settled notification shows **Done** in
  the bell. Opening an item someone already dealt with shows "Already dealt with: … by … at …" (help requests,
  approvals); an item that no longer exists opens its list (**Help Requests**, **Approvals**, **My Sessions**) with a note
  saying so, not a 404. New column `Notification.settledAt` (migration `20261216090000_notification_settled_at`). The demo seed clears old notifications and raises the live rooms' help
  requests through the app's own function, so each tutor's bell matches their room (re-seed after deploying).

## [2.7.0] - 2026-12-10

Centres copy, edit and write their own lessons, and tutors suggest changes (LP-5); English practice questions apart from the Quick Check, Foundation to Year 10 (LP-14); in-page confirmations, error and not-found pages, empty-state wording (NOT-4, NOT-5, NOT-8); parent and student screens fit phones and tablets (review 3); read-only approvals marked with who decides; a released session report in the demo; effect pinned for npm audit. Migration: `20261215090000_lesson_suggestion` (enum value). Re-seed: yes (demo session report).

### Added
- **English practice bank** (LP-14: Foundation to Year 10): each English step has its own practice questions
  (at least six), kept apart from its Quick Check. The lesson pack's **Stretch** tier and the **Practice Sheet** take
  English questions only from them, so practising never shows the student the check. Mathematics is unchanged.
  66 steps, 6 or 7 questions each. Code-only content: no migration, no re-seed.
- **Error and not-found pages** (NOT-5): `app/error.tsx` says "Something went wrong on this page." with **Try again** and
  **Home**, and never shows the error text (the server logs it; the browser console gets only the digest).
  `app/not-found.tsx` says "We couldn't find that page." with **Home** (the reader's own home), **Help**, and **Sign in**
  for a visitor who is signed out. Both replace the unstyled framework pages.
- **Centre copies of lessons** (LP-5, part 1): a supervisor or centre admin opens a lesson from **Assessment Levels** and
  chooses **Copy to my centre**, then changes the lesson plan, the Quick Check wording and the resources in the editor
  (checked on the server; every problem shown at its field). The copy is used for that centre everywhere (tutor plan,
  student lesson, lesson pack, readiness) and no other centre is affected. **Use the platform version** switches the
  copy off again; marked work keeps its record. When the platform plan changes after a copy, the editor says
  "Platform version changed." Every copy, save and revert is audited. Routes `POST`/`DELETE
  /api/v1/lessons/[lessonId]/centre-copy`, `PUT /api/v1/lessons/[lessonId]/plan`; page
  `/admin/assessments/[levelId]/lessons/[lessonId]`. No migration.
- **Write a new lesson** (LP-5, part 2): on a level's **Lessons** tab a supervisor or centre admin chooses **Write a new
  lesson**, fills in the plan and chooses **Add lesson**. It takes the level's next free number, for their centre only,
  so their students need one more lesson before the promotion test. **Remove this lesson** takes it out again.
  `POST /api/v1/assessment-levels/[id]/lessons` now checks a plan with `parseLessonPlan` (every problem returned) and
  brings back a row the centre switched off.
- **Tutors suggest lesson changes** (LP-5, part 3): **Suggest a change** in a lesson's **Plan** panel opens the plan
  editor with a **Why this change?** box; **Send suggestion** files a "Lesson suggestion" in **Approvals**, which shows the
  suggested plan. Accepting writes it to the centre's copy (made from the platform lesson if needed); a suggestion that no
  longer fits the lesson is refused with the reason. Declining leaves the lesson as it is. All audited. Route
  `POST /api/v1/lessons/[lessonId]/suggestions`. **Migration** `20261215090000_lesson_suggestion` (additive: enum value
  `ApprovalType.LESSON_SUGGESTION`).

### Changed
- **Use the platform version** (LP-5) asks in the page with `ConfirmButton`, like every other one-way action (NOT-4).
- A crash inside the dashboard now shows the NOT-5 error page inside the sidebar and header (`app/dashboard/error.tsx`),
  instead of replacing the whole screen.
- **Confirm in place** (NOT-4, accessibility): the three browser "Are you sure?" dialogs (remove a student from a class,
  cancel a help request, archive a fee plan or approve a refund) now ask on the page with `components/ui/ConfirmButton.tsx`:
  the question names the thing, focus moves to **Keep**, Escape cancels, and focus returns to the button.
- **Empty-state wording** (NOT-8): the empty lines that were faint grey are now `text-ink-2` and read "No X yet."
  (class roster, catch-up resources, level lessons, promotion tests, linked exercises, lessons tracked). A student with
  no placement now says "Give a Starting Point Check to place them." with a link to the student's checks, instead of
  "Use the placement API". The assessment levels list says "No levels yet." or, when filtered, "No levels match.".
  The roster adds "Add one from the list above.". There was no "Oops" or "Sorry, no" left to remove.
- **Approvals: who decides** (OPS-17, ux): on **Approval Requests**, a pending request the viewer can't decide carries a
  grey **Waiting for a centre admin** label (**a super admin** for a move to centre admin, **a finance admin or centre
  admin** for a refund) in the list and on the request, and the **Decision** panel says so with no buttons. Supervisors
  and finance admins used to see these with only "You can't decide this kind of request." The routes still refuse.
  `approvalWaitingFor` in `lib/approvals.ts`.

### Fixed
- **Student screens on a phone, and progress bars in dark theme** (review 3, M-4, M-5, M-8, M-9): Home for ages 9–13
  and 14+ fits a 390 px phone (the page grid grew to the Continue button or the Subjects table: 675 and 583 px). The
  ages 9–13 top bar puts every tab under **Menu** on a phone and keeps the help button there (**Help**); it was hidden
  below 640 px. In dark theme, lessons still to come in a level bar or on the 5–8 stepping stones are darker than the
  lessons done (they were a fixed light grey or white).
- **Ages 5–8 on a phone and a tablet** (review 3, M-3, M-7, M-10): the bottom bar fits a 390 px phone (it was 436 px
  wide, so the phone zoomed out and the bar, with **Help**, sat below the screen); the account menu opens upwards from
  it instead of off the right edge; on a tablet the Home plan cards stack until 1024 px instead of three 180 px columns.
- **Parent screens on a phone and a tablet** (review 3, M-1, M-2, M-6): the parent header no longer runs off a 390 px
  screen or hides tabs behind the child switcher at 820 px. On a phone every tab sits under **Menu**; on a tablet
  Overview and Sessions show and the rest sit under **More**. **Permissions** puts each switch under its description on
  a phone instead of squeezing the words into a narrow column.
- `GET /api/v1/assessment-levels/[id]/lessons` lists active lessons only, so a centre copy that was switched off no longer
  hides the platform lesson.
- A student's lesson opens the Quick Check of the lesson their centre uses (its own copy's), not the platform one.
- **Demo: a released session report** (OPS-19): the seed wraps up one recent completed session of a `parent1@lms.com`
  child and releases its report, built the way the wrap-up builds it (`loadWrapUp`, suggested outcomes,
  `buildReportBody`, `saveReports`), so the parent's report screen has something to show. `seedReleasedReport` in
  `prisma/seed-demo-extras.ts`. **Re-seed** to see it; no migration.
- **Lesson-plan number-sentence check** (OPS-16, test): `tests/api/lesson-plan-content.test.ts` skipped any number
  sentence followed by a full stop ("so 7 + 5 = 12."), about 75 sentences across the plans. It now reads them; a full
  stop followed by a digit is still a decimal. All 75 were already true, so no plan changed.

### Security
- **Seed guard: only the demo mark counts** (OPS-15): `npm run db:seed` and `npm run seed:check` treat a centre as demo
  only when `Center.settings.demo` is `true`. The fallback for the seed's own slugs (`main-campus`, `online-campus`)
  is gone, so a real centre with one of those slugs is protected. Production's centres carry the mark since the 2.6.0
  re-seed. An empty database still seeds. No migration, no re-seed.
- `npm audit` clean: the Prisma CLI's config package pulled `effect` 3.20.0 (ReDoS, GHSA-7589-6fvf-x4pw, high); an
  override pins it to 3.22.6 until Prisma ships the fix. Build-time only: the running app never loads `effect`.

### Documentation
- **Parent guide** (OPS-18): `docs/user-guides/roles/parent.md` explains **Year level pending** (a level not yet matched
  to a school Year; nothing to do) and what happens when the centre can't add a child to a full session
  ("Session is full: capacity N, …", shown to staff, not to parents).

## [2.6.0] - 2026-12-10

Decisions of 2026-12-10 built: centre admins decide refunds; the super admin sees every centre (lists) or picks one (settings, Today); forgot password (off until email is set up); a News card for students aged 5–13; the seed refuses to erase a real organisation; Australian privacy rights on /privacy, /gdpr removed. Migration: `20261214090000_forgot_password` (additive). Re-seed: yes (marks the demo centres).

### Added
- **Forgot password** (OPS-11, security): a **Forgot password?** link on `/login` and a `/forgot-password` page, shown only
  when outgoing email is set up (`EMAIL_SERVER_HOST`, `NEXTAUTH_URL`); otherwise the page says "Ask your centre for a new
  sign-in link" and the route answers 404, so it ships switched off. `POST /api/auth/forgot-password` gives the same
  answer for every address and does its work after responding; it reuses the invitation link (hashed, single-use,
  30 minutes, newest revokes older), rate-limits 3 an hour per account and 10 per IP from stored rows, and audits the
  request and the password set. Setting a password from any link now ends the person's other sessions within 5 minutes.
  **Migration** `20261214090000_forgot_password` (additive: `User.passwordChangedAt`, table `PasswordResetRequest`).
- **News card for students aged 5 to 13** (NOT-6): their homes have no bell, so badge and level-up notices were never
  read. Home now shows up to three unread notices (newest first), marked read when shown; more wait for the next visit.
  Ages 5–8 get a picture per notice, large type and "Well done!" on good news; ages 9–13 a plain list. No card when
  there is nothing new; students 14+ keep the bell. `lib/student-news.ts`, `components/student-home/NewsCard.tsx`; the
  bell's icon per type moved to `components/notification-icons.ts` so both share it.

### Changed
- **Privacy rights for Australia** (decisions 9–11, 2026-12-10): `/gdpr` is removed (the GDPR does not apply to an
  Australian business without an EU presence). `/privacy` "Your rights" now covers access (APP 12) and correction
  (APP 13) under the Privacy Act 1988, and how to ask (the centre first, or the contact page); the GDPR line under
  international transfers is gone. The footer's "Your privacy rights" and the sitemap point at `/privacy`.
  `/privacy` and `/terms` say audit logs are kept for at least 7 years (they include financial records).
- **Super admin sees every centre** (OPS-12): **Fees & Invoices**, **Transactions**, **Support Tickets** and **Audit
  Log** list every centre for a super admin, with a **Centre** column and a **Centre** filter (`?centreId=`, read through
  `getCentreIdForQuery`/`centreScope` in `lib/centre-scope.ts`; other roles stay on their own centre whatever the URL says).
  **Centre Settings** and **Today in the centre** get a centre picker (home centre first); settings saved there go to the
  picked centre and are audited against it (`writeCentreId` in every `PUT /api/academic/centre-settings/*`). People in
  other centres stay read-only. A super admin's sidebar gains **Today in the centre**.
- **Centre admins approve and reject refunds** (OPS-13): `CENTER_ADMIN` has `FINANCE_REFUND_APPROVE`, so **Transactions**
  shows them **Approve** and **Reject**. The routes still refuse your own request, another centre's refund and one
  already decided; a refund decided by someone else a moment earlier now answers 409 (was 400).

### Security
- **The seed cannot erase a real organisation** (OPS-14 part 1): `npm run db:seed` checks the centres before its first
  delete and stops with exit 1 when any is not a demo centre. The seed marks its centres `Center.settings.demo: true`;
  its own two centres (`main-campus`, `online-campus`) made before the mark still count as demo, so the next re-seed
  runs and marks them. `SEED_ALLOW_REAL_DATA=1` overrides (throwaway copy only). `npm run seed:check` lists unmarked
  centres. No migration (settings is JSON).

### Removed
- `public/aether-learn.png` (2.2 MB, referenced nowhere).

## [2.5.0] - 2026-12-10

Year 3 lesson plans complete Years 1–6; notifications and alerts made consistent: one server path for notifications, the bell redesigned, and one notice style for inline messages. No migration; no re-seed needed.

### Added
- Plan for one notifications and alerts pattern: audit and slices NOT-1 to NOT-8 in `tasks/notifications/`.
- **Year 3 lesson plans** (LP-8): a full 45-minute plan for each of the 14 Year 3 steps (6 English, 8 Mathematics) in
  `lib/curriculum/plans/english-3.ts` and `maths-3.ts`, written for AetherLearn and aligned to v9.0. Mathematics goes
  concrete → pictorial → abstract; English is I do, we do, you do; four English plans read the Year 3 passage (wombats).
  Every number sentence is re-checked by `tests/api/lesson-plan-content.test.ts`. Not yet reviewed by a teacher.

### Changed
- NOT-1: every notification is written by `notify()` / `notifyAll()` (`lib/notifications-db.ts`); a failed notification never fails
  the action behind it. Every notification type links to the thing it is about.
- NOT-2: the notification bell uses the design tokens, an icon per type instead of emoji, and says "Urgent" or "Soon" beside
  urgent notices. Titles are sentence case without emoji or "!" ("Help requested", "Badge earned", "Moved up a level").
  Opening the list moves focus into it and Escape returns to the bell; new notifications are announced to screen readers;
  "Clear all" asks once more before clearing.
- NOT-3: one set of notice colours (`NOTICE_TONES` in `lib/design/tokens.ts`, Tailwind `notice-*`) behind `Banner` and the new
  `FormMessage` (an error or "done" line next to the button). About 40 screens that wrote their own red or green line or box now
  use them, so errors look and sound the same everywhere. The student lesson page's message stays on screen instead of vanishing
  after 3.5 seconds.

### Removed
- NOT-1: `POST` and `PATCH /api/notifications` (no caller; POST let a user send any message and link to another user) and nine
  notification types nothing sent.

## [2.4.0] - 2026-12-10

Lesson plans for Years 2, 4, 5 and 6, the student's online lesson and the printable lesson pack; Science, Reading, Writing and STEM in the Skill Map; the explainer videos; a new public website with Book a demo, enquiries for the super admin, a try-a-question sample and SEO basics. Migration: `20261213100000_enquiries` (new table). Re-seed: yes (band lessons get their Skill Map steps).

### Added
- SEO basics (WEB-7): `/robots.txt` (app, admin, API, sign-in and invites kept out), `/sitemap.xml` (public pages, feature
  pages, role guides), a shared-link image (`app/opengraph-image.tsx`), and root metadata with `metadataBase` (from
  `NEXTAUTH_URL`), Open Graph and Twitter cards. The old "comprehensive LMS" description is gone.
- **Lesson pack to print** (LP-4): on the Skill Map, a step with a lesson plan prints a pack. **Student copy**: a
  worksheet in three tiers (**Getting there**, **On track**, **Stretch**; 10–15 questions from the plan's guided,
  independent and fast-finisher practice plus the step's own questions, never the same question twice on a sheet).
  **Answer copy** (staff only, like the whole Skill Map): the tutor's lesson plan on its own page, then the worksheet with
  the key. Mathematics has **New numbers**. Foundation–Year 2 sheets print large with room to write; the step code and the
  Practice Sheet's QR (`AL:SHEET:<code>`) stay on the sheet. No schema change.
- **Online lesson for students** (LP-3): a level lesson with a lesson plan has **Learn the lesson**, on the lesson page in
  **My Assessment** and on the **Now** box of a session. It runs **Learn** → **See it** (worked examples, **Show the
  answer**) → **Try one** (one guided question: a hint after one wrong try, the answer after two) → **Quick Check**, with
  **Skip to the Quick Check**. Ages 5–8 get one idea per screen and **Read to me**; 14+ get fewer screens. Students get
  only `studentView` of the plan (no support note, no practice answers). Opening it and finishing Try one from a plan item
  show in the tutor's work record (**Opened the lesson**, **Finished Try one**). New page
  `/dashboard/student/lessons/[lessonId]` and route `GET/POST /api/v1/student-lessons/[lessonId]`. No schema change.
- **Explainer videos** (GD-5): "Learning with AetherLearn" (children, 67 s: Pip leads Mia through a lesson, a hint, help and a
  badge) and "Your child's tutoring, at a glance" (parents, 89 s: Kestrel walks through the parent tour), built with HyperFrames from
  read-only captures of the demo site. Sources in `media/explainers/`; MP4s on the GitHub release. Music CC BY 3.0 (credits in
  each project's `assets/audio/CREDITS.md`).
- **Science, Reading, Writing and STEM in the Skill Map** (CUR-12): every band lesson (6 Science, Reading and Writing, 5 STEM
  projects in each of Foundation–Year 2, Years 3–5, Years 6–8, Years 9–10) is now a Skill Map step with Australian
  Curriculum v9.0 codes, such as `SC-BIO-FA` or `ST-ENG-9A`. Reading and Writing cite English codes; Science cites the
  Science codes; STEM cites the Science, Mathematics and Technologies codes each project uses. The seed links each band
  lesson to its step and stores its first code, so lesson plans can be written for these lessons by step code (LP-12,
  LP-13). Lessons keep their numbers, titles and exercises. Needs a re-seed to take effect; no migration.
- Enquiries (WEB-1): a Book a demo request from the public site is stored as an `Enquiry` (new table, additive
  migration), checked on the server, with a hidden honeypot field and a limit of 5 per IP an hour. When
  `ENQUIRY_NOTIFY_TO` is set and email is configured, the owner gets an email.
- Book a demo form (WEB-2) on `/contact` replaces the email link: parent or centre, name, email, phone (optional),
  child's school year, suburb or centre, message and consent. Works without JavaScript. `/privacy` has a new
  "Enquiries and demo requests" section. Every **Book a demo** link goes to the form, and phones get it in the site menu.
- Enquiries list (WEB-3) for the super admin at `/admin/enquiries` (new **Enquiries** card): search, filter by status,
  and mark each request New, Contacted or Closed; every change is audited.
- Year 5 lesson plans (LP-10): all 14 Year 5 Skill Map steps (8 Mathematics, 6 English) now have a tutor lesson plan,
  45 minutes each, shown on the step page, in the planner and in the live console. Four English plans read the Year 5
  passage. Not yet reviewed by a teacher.
- **Year 2 lesson plans** (LP-7): a full plan for each of the 14 Year 2 steps (6 English, 8 Mathematics) in
  `lib/curriculum/plans/english-2.ts` and `maths-2.ts`, written for AetherLearn and aligned to v9.0. Mathematics goes
  concrete → pictorial → abstract; English is I do, we do, you do; three English plans read the Year 2 passage. Checked by
  `tests/api/lesson-plan-content.test.ts` ("Year 2 (LP-7)"). Not yet reviewed by a teacher. No re-seed needed.
- **Year 6 lesson plans** (LP-11): a full lesson plan for every Year 6 step, 6 English and 8 Mathematics, shown on the
  Skill Map step page, the planner and the live console. Three English plans read the Year 6 passage (Market Street).
  Written for AetherLearn and waiting on a teacher's review. No re-seed needed: platform plans are read from code.
- **Year 4 lesson plans** (LP-9): a full lesson plan for each of the 14 Year 4 Skill Map steps (6 English, 8
  Mathematics), shown on the step page, the planner and the live console. Not yet reviewed by a teacher. No re-seed
  needed: platform plans are read from code.

### Changed
- Home page rewritten for parents and children (WEB-4): Pip the paper kite (from the explainer videos) in the hero,
  For parents and For kids with real demo-centre screenshots, a "How a session works" stepper (each step for the child and
  the parent), a For tutoring centres block with the feature cards, and parents' questions as native `<details>`. The main
  button is **Book a demo**; "Get Started Free" (which led to sign-in) is gone. Pip's flutter stops under reduced motion.
- Try a question on the home page (WEB-5): pick Maths or English and a school year (Foundation to Year 10) and answer one
  real Quick Check question. The answer is checked on the server; a right answer shows the worked explanation, a wrong one
  the hint. No answer key reaches the page. The hero's second button is now **Try a question**.
- Explainer video slots (WEB-6): "Learning with AetherLearn" and "Your child's tutoring, at a glance" appear on the home
  page under **Watch how it works** when `EXPLAINER_CHILDREN_URL` / `EXPLAINER_PARENTS_URL` are set (optional `_POSTER` and
  `_CAPTIONS`; read at build time). `preload="none"`, so nothing downloads until play. Unset = no section.

### Fixed
- Legal pages (WEB-8): `/privacy` and `/terms` no longer cite FERPA (a US law) or promise a 7-year audit-log retention the
  product does not enforce; they now say audit logs are kept and no screen deletes them.

## [2.3.0] - 2026-12-10

Lesson plans for tutors (with all of Year 1 written), the role guides and a first-visit tour inside the app, and fixes for the
gaps found while writing the guides. Migration: `20261212090000_refund_rejection_reason` (one nullable column). No re-seed
needed: platform lesson plans are read from code.

### Added
- **Second opinion from the tutor's queue** (OPS-10): in a centre with an assessor, a tutor can tick **Send to an assessor
  for a second opinion** on a lesson or homework; it moves to the assessor. New `POST /api/v1/marking-queue/flag`.

- **Refunds can be rejected** (OPS-8): whoever may approve a refund can now **Reject** it on **Transactions**, with a reason
  (shown on the row, kept in the audit log). New `POST /api/finance/refunds/[id]/reject`; new nullable column
  `Refund.rejectionReason` (migration `20261212090000_refund_rejection_reason`).
- **Refund banner** (OPS-8): the Home banner for pending refunds opens **Transactions** filtered to pending refunds, not
  **Approvals** (refunds never create an approval request). It shows only to people who can open Transactions.

- **Level Test on student screens** (OPS-9): the student Home, My Assessment and the rewards page say **Level Test**
  (`TERMS.levelTest`), not "promotion test".

- **Menu links** (OPS-7): tutors get **Skill Map** in the sidebar, centre admins get **All Courses** (`/admin/courses`,
  where they publish courses).
- **Lesson plan format** (LP-1): one `LessonPlan` shape (`lib/curriculum/lesson-plan.ts`): objective, success criteria,
  new words, warm-up, teach with worked examples, guided and independent practice, fast-finisher, support note,
  resources and timings. Checked by `parseLessonPlan` (lengths, 1–5 success criteria, at least one worked example,
  minutes within the lesson's time). Platform plans live in code (`lib/curriculum/plans/`, keyed by step code); the seed
  writes them to `AgeAssessmentLesson.contentData.lessonPlan`, and a centre copy of a lesson carries its own. No schema
  change.
- **Lesson plans for tutors** (LP-2): the Skill Map shows a step's **Lesson plan** (and **Lesson plan to print**); the
  planner's **Library** and the console's **Today's plan** have a **Plan** button that opens it in a side panel. The plan
  is the one the tutor's centre uses: a centre's own copy of a lesson replaces the platform plan. New route
  `GET /api/v1/lesson-plans/[lessonId]` (staff only).
- **Year 1 lesson plans** (LP-6): a full plan for each of the 14 Year 1 steps (6 English, 8 Mathematics) in
  `lib/curriculum/plans/english-1.ts` and `maths-1.ts`, written for AetherLearn and aligned to v9.0. Mathematics goes
  concrete → pictorial → abstract; English is I do, we do, you do; three English plans read the Year 1 passage. Every
  number sentence is re-checked by `tests/api/lesson-plan-content.test.ts`. Not yet reviewed by a teacher.

- **Help in the app** (GD-2): **Help** in the account menu opens the guide for your role at `/docs/<role>` (student, parent,
  tutor, assessor, supervisor, centre admin, finance admin, super admin, and the two tours). The pages are rendered from
  the Markdown in `docs/user-guides/roles/` (a small built-in parser: no new dependency, raw HTML is shown as text), need no
  sign-in, and wide tables scroll inside their own box. `/docs` links each role section to its full guide.
- **Guided tour for parents and students** (GD-3): on the first visit to Home, a card walks through the stops of
  `parent-tour.md` / `student-tour.md` (same ids, in `lib/tours.ts`), pointing at each part of the screen. Native
  `<dialog>`, no library: keyboard only works, Escape skips, focus moves into the card, smooth scrolling only without
  reduced motion. Ages 5–8 get six stops in larger type with **Read to me**; 14+ gets the dark card. Never shown to staff or
  while the student is in a live session. Skip or Finish records it (`POST /api/users/tour` →
  `User.accessibilitySettings.tourSeenAt`, no migration; also remembered in the browser). Replay: **Take the tour** on
  the parent and student guides (Help in the account menu).

### Fixed
- **Moderation** (OPS-10): a draft sent to moderation no longer shows "Being marked by" to a second assessor; any assessor
  can moderate it. A released mark stays as it is.

## [2.2.2] - 2026-12-10

Security release: no open Dependabot alerts remain.

### Security
- **nodemailer 10** (OPS-1): `nodemailer` 7.0.13 → 10.6.6, clearing every open Dependabot alert (4 high, 15 medium, 1 low;
  highest fix 10.1.4, address parser). `@types/nodemailer` removed: nodemailer 10 ships its own types. An `overrides` entry
  lets next-auth's optional nodemailer peer (`^7 || ^8`, its unused email provider) take 10.x.
- `sendEmail()` refuses a recipient or subject with a line break (header injection) and sends nothing.

## [2.2.1] - 2026-12-10

Documentation and planning release; no code paths change. Includes the seed fix merged after 2.2.0.

### Added
- **User guides for every role** (GD-1): `docs/user-guides/roles/`: student (the three age bands), parent, tutor, assessor,
  supervisor, centre admin, finance admin and super admin, each with "How do I…" steps using the labels the screens show.
- **Guided tours for parents and students**: `parent-tour.md` and `student-tour.md`, stop by stop with stable ids, ready to
  become the in-app tour (GD-3) and the explainer videos (GD-5).
- **Product mind maps**: `docs/architecture/product-mindmap.md` (what AetherLearn does by role, and what is planned next).
- **New task folders**: `tasks/lessons/` (LP-1 to LP-13: lesson plans, online lessons and paper packs for Years 1–6, centre
  editing), `tasks/guides/` (GD-1 to GD-5: help in the app, guided tour, screenshots, explainer videos) and `tasks/ops/`
  (OPS-1 to OPS-6: the nodemailer upgrade that clears all open Dependabot alerts, cron jobs, E2E on a throwaway database,
  email, review 3).

### Changed
- `tasks/workflow/` (WF-1 to WF-14) and `tasks/review2/` (R2-1 to R2-14), both done, moved to `tasks/archive/`; references
  in code comments and docs follow. CUR-14 moved to `tasks/lessons/`; the duplicate CUR-13 row is now CUR-13b
  (centre-authored steps).
- CloudFlare setup guides moved from `docs/user-guides/` to `docs/deployment-operations/`; the old `TUTOR_WORKFLOW.md` and
  `tutoring-core-guide.md` are replaced by the role guides (their planner steps were out of date).
- Featuretrace maps, function lens, owners and generated tech docs regenerated.

### Fixed
- Seed: re-seeding an existing database now gives Mia Chen, Leo Okafor and Ava Robinson their own parents (R2-13 item 3). The
  student upsert kept the old Parent 2 link on update, so only a fresh database got it right. `prisma/seed-demo-extras.ts`.

## [2.2.0] - 2026-12-09

Features from the second all-roles review (R2-4, R2-5, R2-6, R2-8, R2-9, R2-11, R2-12, R2-13): people managed in the app
(families, staff, invitations, import), school terms, badges for tutoring, the 5–8 band past Home, an assessor with work, admin
screens in the new design and demo data that agrees with itself. Migrations: `20261210100000_people_management`,
`20261210110000_role_change_approval`, `20261211100000_invitations`, `20261211110000_r2_6_tutoring_badges` (data only). The
new demo data (assessor work, own parents, terms, points from events) appears after a re-seed; check it with `npm run seed:check`.

### Added
- **Admin screens in the new design** (R2-12): the super admin's Home is a platform overview: every centre with its
  students, tutors and classes, database health and version, what is waiting for a decision in any centre (role changes,
  refunds, published courses with no lessons) and the latest admin sign-ins; a super admin's Approvals now lists every
  centre. **System Analytics** measures the product by centre for the week, term or year: active students, sessions
  delivered, attendance, lessons marked and the median time to mark (a super admin sees all centres or picks one).
  Classes read "6 of 18 places taken", ask for **From Year / To Year** (Foundation to Year 12, From no later than To, checked
  by the server too), the edit page has a heading and "Students in this class", and the schedule shows the class's real
  sessions ("Meets Mon 16:30") alongside its rules. Courses show their lessons; **publishing a course needs at least one
  lesson** (Publish / Move to draft on each row, the reason shown if refused) and an empty published course is flagged. A
  supervisor's breadcrumb on a student profile goes back to their student list, and Centre Settings show the inherited value
  in an empty box ("Platform: 70%"). `PATCH /api/v1/courses/{id}` (new); `app/dashboard/SuperAdminHome.tsx`,
  `app/admin/analytics`, `app/admin/classes`, `app/admin/courses`, `lib/navigation.ts`.
- **Invitations, import and first sign-in** (R2-5c): a person's page has **Send invitation** (later **Send a new link**, the
  password reset): a link to choose their own password, emailed when email is set up, otherwise shown once to copy
  ("Email isn't set up for this centre: copy the link and send it"). Links last 7 days and work once; only a hash is kept.
  `/invite/[token]` sets the password (10+ characters, not the email) and sends the person to sign in with "Password set".
  Users → **Import families**: a CSV template (one row per student), a dry run showing what each row will do, then apply in one
  go; existing students in the centre are updated, parents reused, nobody in another centre touched; afterwards "Send
  invitations to the N new parents". A parent whose child has no photo or recording decision sees "Before your child's first
  session: choose photo and recording permissions" on their home. Routes `POST /api/v1/people/[id]/invite`,
  `POST /api/invitations/accept`, `POST /api/v1/people/import`; migration `20261211100000_invitations` (`Invitation`).
- **Something for the assessor to mark** (R2-11, seed): after a re-seed `assessor@lms.com` has 7 items waiting (4 scanned
  papers, one past the 48 h SLA; a lesson and a homework the tutor flagged; a sat Level Test), 3 marks in Moderation and four
  weeks of released marks on My turnaround. `prisma/seed-assessor-work.ts`.
- **`npm run seed:check`** (R2-13): a read-only check that the seeded demo does not contradict itself (parents, class levels,
  invoice months, a Level Test per level, plan minutes). Refuses `lms_production` unless `SEED_CHECK_ALLOW_PROD=1`.
  `scripts/seed-check.ts`.

### Fixed
- **My turnaround and the marking queue agree** (R2-11): "Waiting past SLA now · N in the queue" counted the tutor's items too;
  the owner filter now lives in `loadQueue` (`lib/marking/load.ts`), used by the queue, Promotion tests, My turnaround and
  `GET /api/v1/marking-queue`.
- **Session plans in whole five minutes** (R2-13): blocks are 5, 10, 15 … minutes and fill the session (no more 14 / 7 / 69);
  `lib/tutoring/plan.ts`.
- **Demo data that contradicted itself** (R2-13, seed): weekly groups named by day and time; the three age-band students have
  their own parents (`parent.chen@`, `parent.okafor@`, `parent.robinson@lms.com`); tutoring titles for one-off sessions;
  "Term 4 2026" instead of "Spring 2026"; invoice items name the invoice's month; join dates spread back over the past year;
  no student in both English and Reading.
- **Badges that match tutoring** (R2-6): five badges a student can actually earn: First Steps (first lesson mastered), Level
  Up (every lesson of a level mastered), Caught Up (a catch-up finished by its due date), Never Give Up (a lesson mastered
  after the tutor chose Repeat) and Ten Sessions (10 sessions attended). They are awarded as the lesson is marked, the wrap-up
  or attendance is saved or the catch-up is finished, and the student and their parent are told once. None compares children
  or pays points; a badge stays when moderation later changes the mark; nothing is awarded while the centre's rewards are off.
  The course-era badges are archived (kept for students who hold them, no longer listed). Ages 5–8 see each badge as a picture
  with its name. One name for the number, **Mastery points**, on My awards, My prizes, the profile and the tutor's student
  page; the profile no longer prints a points-derived "Level" or "XP to next level". The awards page lists every way to earn
  points (tutor stars included). `lib/rewards/badges.ts`, `lib/config/gamification.ts`; migration
  `20261211110000_r2_6_tutoring_badges` (data only). Seed: points are the sum of each student's seeded point events and badges
  come from the seeded records (`prisma/seed-rewards.ts`).
- **Ages 5–8 past Home, and tries after hand-in** (R2-9, R2-8): a second tap on "I need help" no longer shows an error:
  the button says "Your tutor knows. They are coming." and Home shows a **Help is coming** card until the tutor resolves it.
  A step led by the tutor says "With your tutor" and has no Start button. My Sessions, the session page and the lesson page
  drop minutes, difficulty and curriculum codes for this band, and the lesson reads "English · lesson 6". The menu shows
  Courses only to a 5–8 student enrolled in one. With the centre's prize shop off, the awards address explains instead of a
  404. After handing in, the student sees which questions took tries ("Question 2 · 3 tries · answer shown"), and the tutor's
  marking view shows the same per question; a resumed exercise keeps its tries. Ages 5–8 get the hint as one sentence with a
  "Read the hint to me" button. `POST /api/v1/help-requests` 409 now carries `code: "HELP_ALREADY_OPEN"`. No migration.
- **School terms** (R2-4): "Term 4" now means the centre's own Term 4, not October to December. Centre Settings → **School
  terms** shows this year's and next year's dates, pre-filled with the NSW public school dates (eastern division), for a
  centre admin to change (Western division, independent schools, other states). The overview header reads "Term 4 2026",
  with "(default NSW dates)" until the centre saves its own; in the holidays it shows the term just ended against the one
  before. The parent's chart plots real terms, and the age-expected Year is the child's school year (the one recorded at
  enrolment, else from date of birth with the NSW cut-off of turning 5 by 31 July), so it no longer changes on the birthday.
  School-holiday weeks in the attendance strips are marked as holidays, not as missed. `GET/PUT
  /api/academic/centre-settings/terms`, `lib/academic/school-terms.ts`; no migration (`Center.settings.terms`).
- **Staff in the app** (R2-5b): Users → **Add staff** (tutor, assessor, supervisor, finance admin; a super admin also adds
  centre admins). On a staff member's page a centre admin changes the role (a move down applies at once; a move up waits in
  Governance → Approvals for another admin), hands over their upcoming sessions and opened marking to colleagues (sessions
  that would clash stay put and are named), and deactivates them once nothing is held. The centre's only centre admin can't
  be moved down or deactivated. Migration `20261210110000_role_change_approval` (`ApprovalType.ROLE_CHANGE`).
- **A live room for Teacher English** (seed): `teacher.english@lms.com` (Daniel Wright) now has a session that is live when
  the seed runs: Ruby Tran, Noah Kelly and Aisha Khan (Foundation to Year 2) in Room 6, one asking for help with a word, one
  on track, one gone quiet, each on their own English plan. His timetabled sessions that would clash step aside. Shows after
  a re-seed.
- **Families in the app** (R2-5a): Users → **Add family** creates the parent; the family's page adds each child (name, email,
  date of birth, school year), lists the children and links to a Starting Point Check for their levels. Any parent or student
  in your centre can be edited or deactivated / reactivated from their page. Deactivated people can't sign in (an open
  session ends within 5 minutes) and drop out of the planner, class, assessment, fee and homework pickers; nothing is
  deleted. No password is typed or shown: new accounts sign in once R2-5c's invitations arrive. Every change is audited.
  `POST /api/v1/families`, `POST /api/v1/families/{id}/students`, `PATCH /api/v1/people/{id}`. Migration
  `20261210100000_people_management` (nullable `User.phone`, `deactivatedAt`, `foundationYear`).

## [2.1.1] - 2026-12-09

Fixes from the second all-roles review (R2-1, R2-2, R2-3, R2-7, R2-10, R2-14) and the Skill Map curriculum (CUR-1 to
CUR-15). Migrations: `20261209150000_skill_map`, `20261209160000_skill_checks`, `20261210090000_invoice_overdue_derived`
(already applied in production with the 2026-12-09 deploy). After deploying, run `npm run job:recountLessonProgress` once.
The Skill Map lessons, checks and demo intake appear in an existing database only after a re-seed.

### Added
- **Checks on screen** (CUR-9, CUR-10): Student → Checks gives a Starting Point Check (any year, Form A or B) on screen; the server marks it, saves the sitting and names the steps to teach first. "Save, mark and set the level" places a student who has no level in that subject at the year the score points to; a placed student keeps their level. Nine **Listen-in Checks** for Foundation to Year 2 (letter names and sounds, blending, common words, vowel teams, numerals, addition facts): the student answers aloud and the tutor taps each item right or not yet. New `SkillCheckResult` (migration `20261209160000_skill_checks`).
- **Help after a wrong try** (R2-8, CUR-8): in the student player a wrong answer now gets the question's hint, a second gets a different strategy message, and when the tries run out the answer and its worked solution are shown and the question is marked as needing help. Text in a number box ("abc") is "Type a number, like 12." and is not a try. The key still never leaves the server before the reveal. The tutor's wrap-up shows how many answers were shown. `ExerciseAttempt.itemSupport` (same migration).
- **Practice Sheets** (CUR-11): Skill Map → a step → Practice Sheet prints twelve questions for a Mathematics step (three sets with different numbers) or the step's four for English, with the step code and a QR, as a student copy or an answer copy.
- **Admin → Skill Map** (CUR-13): the platform admin can edit a step's title, goal and curriculum codes or switch it off. Codes must be real v9.0 codes for the step's own year and subject. The platform lesson follows the step; every edit is audited. Tutors' Skill Map shows the edited wording and hides steps that are off.
- **Demo intake for the Skill Map** (CUR-15): "Teacher Mathematics" (`teacher.maths@lms.com`) and "Teacher English" (`teacher.english@lms.com`) on the login screen, password `teacher123`. Eleven new students, one per school year from Foundation to Year 10, each placed in both subjects from seeded Starting Point sittings (some a year below, some a year above), with Listen-in results for the youngest, a parent account each, and weekly groups of six (Foundation–Year 5) and five (Years 6–10) with each tutor.
- **Skill Map: an English and Mathematics curriculum from Foundation to Year 10** (CUR-1 to CUR-7). 155 steps (66 English, 89 Mathematics) arranged as strand → topic → step, each tied to its Australian Curriculum Version 9.0 content description codes; ACARA's 521 Mathematics and English descriptions are stored by code (CC BY 4.0, attribution shown) and a test refuses any code that is not in ACARA's list for the step's own year. Every step has a four-question Quick Check with a hint and a worked solution per question: Mathematics questions are generated from their own numbers, English questions and eleven reading passages are written for AetherLearn. From the steps the seed makes a lesson per step at every level, a Level Test for every level and subject (22; there was one), and a Starting Point Check in Forms A and B for every year and subject (44) with a scoring rule that names the steps to start on. New tutor page **Skill Map** (Resources → Skill Map): browse by subject and year, follow a topic's ladder across years, open any Quick Check with answers and worked solutions, and print papers as a tutor copy or a student copy. Names (Skill Map, Step, Ladder, Quick Check, Starting Point Check, Level Test) are AetherLearn's own and live in `lib/curriculum/terms.ts`. Design: `docs/curriculum/README.md`. Migration `20261209150000_skill_map` (three tables, one enum, one nullable column).
- **Levels to Year 10 and at least five lessons everywhere**: assessment levels 14.01 (Year 9) and 15.01 (Year 10); a Years 9–10 band for Science, Reading and Writing (6 lessons each) and STEM; a fifth STEM project in every band. 408 platform lessons (was 306). With R2-1's rule (ready = every lesson of the level mastered), a level now takes 6 English lessons or 8–9 Mathematics lessons to finish.
- **Reading, Writing and STEM level lessons** (WF-7c): the seed now has platform lessons for every subject at every assessment age 5–13, in the same three Australian Curriculum bands as Science (Foundation–Year 2, Years 3–5, Years 6–8). Reading: 6 lessons per level, from letter sounds, blending and story parts to word roots, inference with evidence, author's purpose and reliable sources, with short passages in the questions. Writing: 6 lessons per level, from capital letters and joining words to paragraphs, narrative and persuasive structure, punctuation and editing; each names a written piece the tutor marks on paper, and the auto-graded check covers the mechanics. STEM: 4 project lessons per level (STEM has no level sequence), such as a paper bridge tested with coins, a water filter, a balloon car, a truss bridge and a solar oven, each with a project brief and a check on the science and maths behind it. Every lesson has objectives, a strand and a 3-question multiple-choice check. 306 platform lessons in all (was 162); an existing database gets them on its next seed.
- `npm run job:recountLessonProgress`: one-off (safe to re-run) recount of every open placement on the new rule, for data
  counted before it. Newly ready placements are flagged and their tutors notified; nothing is un-flagged.

### Changed
- English and Mathematics level lessons no longer repeat the same six titles at every level (R2-13 item 1): they come from the Skill Map. The seed's Year 3 English promotion test is now the generated Level Test, and Jane's seeded attempt is 10 of 12.
- `publicQuestions()` also removes `hint` and `hints`, so a question's hint reaches a student only when the player hands it out (R2-8).

### Fixed
- **One format, one name, and quiet after sign-out** (R2-14): dates and times read the same on every page ("Tue 8 Dec,
  4:30 pm"); the overview's "Lessons mastered" (which counted every marked lesson) is "Lessons marked", and Assessment
  Analytics' "Lessons done" is "Lessons mastered"; each figure's hint says what it counts and for which period
  (`docs/metrics.md`); Class Assessment shows "n/a" for course classes and no longer mixes in other subjects' levels; the
  notification bell stops polling on 401 and goes to sign-in; "Tutor" replaces the last "Teacher" labels.
- **Parent pages tell the truth without a reload** (R2-10): after "Take back" the row offers "Absent or late?" again at once;
  each take-back button names its session; a hybrid session without a link says online joining isn't set up; the session
  running now shows "Happening now" under Upcoming instead of "Not marked"; the parent menu folds into "More" below 1200 px;
  Year levels lists only the current level's lessons; "Maths" is the subject's name for parents too (was "Numeracy"); the
  parent's ticket filter offers only Question and Complaint, and "IT" is capitalised for staff.
- **Goals a student can finish** (R2-7): on My Goals a student ticks a goal done and can undo it; ages 14+ also edit its text
  and date and remove it (with a few seconds to undo). A target date before today (in the centre's zone) is refused by the form
  and the API, and empty text is refused. Ticking your own goal earns no points; staff confirming a goal still pays them once.
  Another student's goal answers 404.
- **Charts read right** (R2-2): count charts get whole-number ticks (0, 5, 10, 15, 20, not 4.8, 9.5 …) via `axisTicks` in
  `components/charts/scale.ts`; the first and last x labels are no longer cut off; "Lessons mastered +13100%" becomes
  "Up from 1 (vs Term 3)" (no percentage below a baseline of 10, none above ±999 %); "Active students +16 vs 2025" is gone
  when the earlier period had none; the tutor utilisation value sits after its bar and the card takes a full row below 1280 px;
  at-risk students show two reasons and "+N more"; the revenue chart says which months it covers; the parent's age-expected
  line steps instead of sloping; "Passed" level tests show as dots over "Tests taken"; a chart with one category is a figure;
  year groups under 3 students are greyed out.
- **A student can reach the level test** (R2-1): "ready for the level test" needed 25 lessons, but levels have 4–6, so nobody could
  get there. A placement is now ready when every active lesson of its level (for that subject and centre, a centre lesson
  replacing the platform one) is mastered, and a lesson is mastered only at or above the student's pass mark (WF-3g:
  organisation → centre → student); below it the student, parent and tutor all see "Needs another go". One owner:
  `lib/academic/promotion-readiness.ts` (rule) and `promotion-readiness-db.ts` (lessons per level), used by
  `refreshLessonProgress`, student Home / levels / awards, parent overview and levels, tutor student pages, promote, report,
  class assessment and Assessment Levels. The three `LESSONS_PER_LEVEL = 25` constants and the literals are gone.
- A wrap-up Advance on the last lesson of a level keeps that lesson current (it moved to a lesson 7 that did not exist).
- **Overdue invoices are derived, not stored** (R2-3): nothing ever set an invoice to OVERDUE, so the supervisor overview counted
  the seeded ones (3) while the ageing chart went by due date (4). One rule in `lib/finance/display.ts` (`isOverdue`,
  `overdueWhere`, `daysPastDue`, `invoiceDisplay`, `invoiceStatusWhere`): unpaid, something owing, and the due day ended in the
  centre's zone. The overview count, the ageing chart, the fees "Overdue" filter, `GET /api/finance/invoices?status=OVERDUE`,
  the staff and parent invoice chips ("Overdue", "Part paid · overdue") and the parent's "Was due …" all use it; an invoice due
  today is not overdue until the day ends. Migration `20261210090000_invoice_overdue_derived` (data only) sets stored OVERDUE
  rows back to PARTIAL or SENT; the seed no longer stores OVERDUE.
- The parent's invoice lists approved refunds under Receipts, so receipts − refunds = "Paid so far" on the page.
- Parent Home's payments card said "Was due today" on the due day; it now says "Due today".
- Assessment Levels shows, per subject, the number of lessons and "No lessons" / "No test for this level" instead of "6/25 …
  19 more lessons needed". The supervisor overview's at-risk list names a ready student whose level has no test ("ready in
  Maths, but no test for this level") at once, instead of "promotion test overdue" a week later.

## [2.1.0] - 2026-12-08

Every subject now has level lessons, and the leftovers from 2.0.0 are closed: Reading, Writing and STEM content (WF-7c), "Absent or late?" and the parent's notice on the tutor's session page (WF-14c), a clash test for the seed's one-off sessions (WF-10c), and sign-in timed on the live site. No migrations. The new lessons arrive with the seed. PRs are now merged with merge commits, not squashed.

### Added
- **Reading, Writing and STEM level lessons** (WF-7c): the seed now has platform lessons for every subject at every assessment age 5–13, in the same three Australian Curriculum bands as Science (Foundation–Year 2, Years 3–5, Years 6–8). Reading: 6 lessons per level, from letter sounds, blending and story parts to word roots, inference with evidence, author's purpose and reliable sources, with short passages in the questions. Writing: 6 lessons per level, from capital letters and joining words to paragraphs, narrative and persuasive structure, punctuation and editing; each names a written piece the tutor marks on paper, and the auto-graded check covers the mechanics. STEM: 4 project lessons per level (STEM has no level sequence), such as a paper bridge tested with coins, a water filter, a balloon car, a truss bridge and a solar oven, each with a project brief and a check on the science and maths behind it. Every lesson has objectives, a strand and a 3-question multiple-choice check. 306 platform lessons in all (was 162); an existing database gets them on its next seed.

### Changed
- `prisma/seed.ts` has no `any` left: level-lesson lookups and placements use `TuitionSubject`, and lesson completions are typed `Prisma.AgeLessonCompletionCreateManyInput[]`.
- **"Absent or late?"** (WF-14c): the parent's button for an upcoming session was "Report absence", though its dialog also offers Will be late and Joining online. The tutor's session page now shows the parent's notice ("Late ~15 min", "Joining online") on the roster, and places a student by the register (a parent's "joining online" or the tutor's mark) as the live console does, instead of "Location unknown".
- Sign-in timed on the deployed 2.0.0: 1.19–1.24 s from Sign In to the dashboard heading at 150 ms latency (0.56–0.69 s without), as estimated in WF-13b.
- **The seed's one-off sessions are clash-tested** (WF-10c): the eleven one-off demo sessions around "today" (Q&A, workshops, video sessions, last week's and tomorrow's) move out of `prisma/seed.ts`'s `main()` into `prisma/seed-one-off-sessions.ts` (`oneOffSessions(now, timeZone)`), and the seed creates the same sessions, times, rooms and enrolments from it. A test checks them against each other, the demo term and the live room for a seed run on every day of a week at five times of day (and across the October DST change): no tutor, room or student is booked twice. No clash was found, so the seed data is unchanged.

## [2.0.0] - 2026-12-08

**First stable release of the AetherLearn redesign** (2.x, previously `2.0.0-beta.1` to `2.0.0-beta.9`). It closes the all-roles workflow review (WF-1 to WF-14): WF-3 decision 3 (flexible pass mark and time factor), WF-7 Science content, WF-10 class schedules and room changes, WF-13 sign-in speed and line endings, and WF-14 late / joining online. Migrations: `20261209140000_attendance_parent_notice`, `20261209143000_academic_profile_mastery_rules` (both add nullable columns and one enum; nothing is rewritten). Science lessons arrive with the seed: an existing database gets them on its next seed.

### Added
- Research note `docs/research/mobile-app-options.md`: a phone app for parents and supervisors (installable PWA + Web Push first; store wrappers only if needed).
- **The version is shown**: the app footer reads "© 2026 AetherLearn · v2.0.0", the public footer "Version 2.0.0", and `/api/health` returns `version` (the application's) and `environment` (was `version: NODE_ENV`). Set from `package.json` at build time (`next.config.ts` → `NEXT_PUBLIC_APP_VERSION`, `lib/version.ts`).
- **Class schedules and room changes are checked for clashes** (WF-10b): adding a schedule rule to a class (`POST /api/academic/classes/[id]/schedule`) checks every session it would create against the centre's other sessions. A clash for the class's tutor on any date is refused (409, naming each clashing session and its date) and nothing is created, not even the rule; a clash for one of the class's students warns, and the form offers "Schedule them anyway" (`allowOverlap`, recorded in the audit). Changing a session's room (`PATCH /api/academic/sessions/[sessionId]/mode`) is refused when that room is already booked at the time; switching to online checks nothing.
- **Science level lessons** (WF-7b): the seed now has 6 platform Science lessons at every assessment age 5–13, in three Australian Curriculum bands (Foundation–Year 2, Years 3–5, Years 6–8) across the biological, chemical, earth and space, physical sciences and science inquiry strands, each with objectives, a strand and an auto-graded multiple-choice check (3 questions). A Science placement now plans a real lesson and exercise instead of generic "Tutor-led teaching" / "Computer practice" items. STEM, Reading and Writing stay unseeded (STEM is project work with no level sequence).
- **Late or joining online** (WF-14b): the parent's report dialog for an upcoming session now offers Absent, Will be late (optionally about how many minutes) or, for a hybrid session with an online link, Joining online instead of in the room. Late and online are not register marks and never create a catch-up; joining online pre-sets the student's place to Online for the console. The tutor is told (with the expected arrival in centre time) and sees "Late ~15 min" / "Joining online" on the register, Today's Sessions (roster and a "Told us" line) and the live console tile. The parent sees "Late ~15 min reported" and can take it back until the start, like an absence. `AttendanceRecord.parentNotice` / `lateMinutes` (migration `20261209140000_attendance_parent_notice`); `POST /api/v1/absences` takes `kind` and `lateMinutes`.
- **Pass mark and time factor are flexible** (WF-3g, decision 3): the pass mark and time factor behind the wrap-up's Advance / Repeat suggestion are no longer fixed. The organisation sets a band (default 80–100 %, 1.5–2×); a centre picks its value from 20 % below the organisation's minimum up to its maximum (Centre Settings → Ending sessions → Advance or repeat); a tutor can set a student's own value within 50 % of the centre's (student page → Advance or repeat for this student). The wrap-up says which values it used. Migration `20261209143000_academic_profile_mastery_rules`.

### Changed
- Planner: the warning for a student whose subject has no lesson names the subject and level and says what to do: "No STEM lessons at 9.01 · Year 4: the plan will have no lesson or exercise. Pick another subject above or add content." (`noLessonWarning` in `lib/tutoring/plan.ts`).
- **Faster sign-in** (WF-13b): after the password is accepted the login form opens `/dashboard` with one page load instead of a client-side push plus refresh, which fetched `/dashboard` twice and prefetched the sidebar twice. Measured at a 150 ms round trip: Sign In → dashboard heading ~2.0 s before, ~1.1–1.4 s after. The button keeps "Signing in…" while the dashboard loads.

## [2.0.0-beta.9] - 2026-12-08

WF-3c to WF-3f (reopen, carry-over, outcome drives the next plan, session reports), WF-1, WF-5/WF-13, WF-6/WF-8, WF-7/WF-11, WF-10, WF-12 and WF-14 from the all-roles workflow review. Migrations: `20261208160000_plan_item_carry_over`, `20261208170000_attempt_first_try`, `20261208180000_session_report`, `20261209120000_fee_plan_currency_aud`, `20261209130000_attendance_location`.

### Added
- **A parent's view of a session** (WF-14): each session on the parent's Sessions page opens `/dashboard/parent/sessions/[id]`, with a section per child in it: attendance, what they worked on and what happens next (or the released session report), and the tutor's shared notes (never internal ones). Cancelled and never-started sessions say so. **"{child} can come after all"** takes back a reported absence until the session starts (`DELETE /api/v1/absences`; the catch-up made for it is withdrawn and the tutor is told). **"Ask about this session"** sends a question to the session's tutor as a ticket the server names and assigns; parents can raise a Question or a Complaint only (the API refuses other types from parents). Whoever raised a ticket is told when someone replies. The overview says "In session now" while the child's session is on, and "Catch-up for 9 Dec will be ready after the session" until it ends.
- **Session reports** (WF-3f): saving a wrap-up builds each student's report for the family in plain words (attendance, what they worked on, score, what happens next time, stars, the tutor's note). Reports wait for a supervisor at **Session reports** (`/dashboard/supervisor/reports`), who can edit the note and send it; the parent is told in the app and by email and reads it at `/dashboard/parent/reports/[id]`. A centre admin can switch review off (Centre Settings → Ending sessions). Once sent, that student's wrap-up can't change. `SessionReport` (migration `20261208180000_session_report`); `PATCH /api/academic/session-reports/[id]`; email through `EMAIL_SERVER_HOST` / `_PORT` / `_USER` / `_PASSWORD` and `EMAIL_FROM` (skipped when no host is set).
- **The outcome drives the next plan** (WF-3e): Advance in the wrap-up completes the level lesson, moves the student to the next lesson and points their next booked plan at it; Repeat keeps the same lesson and exercises; changing the outcome back undoes it. The level's lesson count (and "ready for promotion" at 25) is recounted.
- **First-try accuracy**: the first Check of each question is kept (`ExerciseAttempt.firstTry`, migration `20261208170000_attempt_first_try`); the wrap-up shows "90% (first try 70%)".
- **Carry-over** (WF-3d): lessons marked "Continue next time" in the wrap-up carry their unfinished items into the student's next booked session, first in the plan, shown to the tutor as "Carried over from Tue 8 Dec". A session booked later picks the work up when its plan is made; saving the wrap-up again with a different outcome takes back copies nobody has started. `SessionPlanItem.carriedFromId` (migration `20261208160000_plan_item_carry_over`).
- **Reopen** (WF-3c): "Reopen session" on the console's ended banner and "Reopen for [student]" on an ended student's panel. The session's tutor can reopen within the centre's reopen window (default 5 minutes after the end, shown as "until 4:45 pm"); a centre admin or supervisor can reopen at any time until the wrap-up is saved. Reopening the session brings back the students ended at its end (students ended earlier one by one stay ended); a student whose wrap-up is saved is never reopened. A session reopened after its planned end gets 15 more minutes before the automatic close. `POST /api/academic/sessions/[sessionId]/reopen` (`{}` or `{ studentId }`), audited.
- **Booking conflicts** (WF-10): nobody is booked into two sessions at once. Creating a session, moving one (new start or end) or adding a student checks the centre's other sessions (not Cancelled). A tutor or room clash is refused (409, naming the clashing session and its time); a student clash is a warning that needs a tick (`allowOverlap`), recorded in the audit log. Back-to-back sessions are fine; a session with no end time counts as its duration, else 60 minutes. Shared check: `lib/tutoring/booking-conflicts.ts`.
- The planner marks a student who is busy at the chosen time ("Busy: also in …") and asks for a tick before booking them anyway.
- **One-tap presence on the live console** (WF-6): the focus panel has In room / Online / Not here (as the session's mode allows), which writes the register with the place (`AttendanceRecord.location`, migration `20261209130000_attendance_location`). A hybrid tile's location comes from the register first, then the video call. The register page stays for corrections.
- A student active in the session with no register mark shows "Here, not on the register", and the focus panel suggests a place.
- The arrival warning ("marked absent but is working") has **Mark [name] late**: Late, the untouched catch-up withdrawn, audited.
- New console states (WF-8): **Waiting for you** (a tutor-led item past its planned start), listed in "Needs you now" as "Waiting for you · N min", longest first; and **Not here yet** for a student with no activity, no Present or Late mark and no video join while the session is live.
- A student marked Absent is told on their session page, with a link to the catch-up once it exists.
- **Payment instructions** (WF-12): Centre Settings → Payments holds how families pay (bank transfer: account name, BSB, account number; BPAY biller code; paying at the centre). `GET/PUT /api/academic/centre-settings/payment`, saved in `Center.settings.payment`, audited. A parent's invoice page (`/dashboard/parent/payments/[id]`) shows what is owing (the balance on a part-paid invoice) and how to pay, with the invoice number as the reference; another family's invoice is a 404.
- The overview's payment button opens the soonest unpaid invoice: "Pay now" when the centre has set payment instructions, otherwise "View invoice". Each invoice on Payments links to its page.
- **One owner per item to mark** (WF-11, the simple rule): at a centre with an assessor, paper, promotion tests and anything flagged for moderation go to the assessor; online lessons and homework go to the tutor for a check; a centre with no assessor sends everything to the tutor. The tutor's queue (and Home count) lists only the tutor's items; an assessor's queue only the assessor's; centre leaders see every item with its owner.
- Opening an item claims it (`POST /api/v1/marking-queue/claim`, an empty draft mark); the other marker sees "Being marked by …" and the item read-only. A draft left by a role that no longer owns the item doesn't block the new owner.
- The assessor sees the same answer review as the tutor (each question, the answer, the key) on online lessons and homework.
- WF-7: the console's focus checklist shows "Says finished" on written work the student marked finished with no photo of it.
- **Reminder for sessions nobody started** (WF-5): `npm run job:remindUnresolvedSessions` (daily, 08:00) tells a session's tutor each day that a session in the last week was never started and asks whether it ran (link to the session page); after 24 h past its end, each centre admin and supervisor gets one notice with the centre's count. Today in the centre lists those earlier sessions with "It ran" / "It did not run". Never-started sessions are still resolved by a person, not auto-completed.

### Changed
- Once a Completed session's wrap-up is saved, its plan can no longer be changed (`PATCH /api/academic/plan-items/[id]` → 409).
- Parent level cards (WF-12): "Ready for the next level test" follows the centre's rule (25 lessons completed at the level), not a stored flag. Level changes are named by direction ("Moved up" / "Moved back"), the overview card shows the latest change, and a level below the last recorded change is shown as a move back instead of being left unexplained.
- Parent overview (WF-12): empty figures say what they mean ("No homework set this term", "No sessions marked this term"); recent sessions include cancelled ones as "Did not run".
- Demo seed (WF-12): Jane's English placement moves to Year 4 after her promotion; placements start two terms ago, not on the seed date; lesson counts and "ready for the test" are recounted at the current level by the 25-lesson rule.
- Demo seed (WF-10): no tutor, room or student is double-booked. The 10:30 "Programming Workshop" clash is now 11:00–12:00, a few one-off sessions moved to stay inside 10:00–4:00 pm, "Saturday Maths (online)" starts at 8:30 am, and seeded sessions that overlap the live room are cancelled.
- `PUT /api/academic/sessions/[sessionId]` refuses an end time before the start (400).
- **Centre time everywhere** (WF-1, rest of the list): the remaining screens show dates and times in the centre's zone, day-first: marking queue and homework (hand-in times, due dates, enrolled dates), catch-up detail, help request detail, moderation, paper marking in the console, parent Permissions ("Allowed since"), the tutor's student list, student profile, assessment view and printable report, a student's level lesson, the class schedule, promotion tests, admin Users and Login Logs, the super admin's recent enrolments, and the assessment CSV export (birth dates read as calendar dates).
- A super admin who sees every centre gets each row in that row's own centre zone (Users, Login Logs, recent enrolments, CSV export); detail pages use the record's centre.
- ESLint now rejects `toLocaleString` / `toLocaleDateString` / `toLocaleTimeString` without a `timeZone` (use `formatInZone()` from `lib/academic/timezone.ts`). Number formatting with options (`{ style: "currency" }`) stays allowed; a plain number uses `new Intl.NumberFormat("en-AU").format(n)`, since `x.toLocaleString("en-AU")` may be a Date.
- An absence marked while the session is live gets its catch-up when the session ends (End for all, or the expiry job), not at the moment of marking, so a student who arrives late doesn't get one. Parent-reported absences keep theirs at once; the nightly backfill skips live sessions.
- A tutor-led item in progress reads "With you", and before its start "With you next" (was "Waiting for you").
- The console header's state summary ("3 on track") is shown only while the session is live.
- The rubric follows the lesson's strand where it has one (reading comprehension in English → Reading), else the subject.
- An auto-marked item asks the assessor only for a score check and feedback: the rubric is optional, and an unscored rubric releases the auto score.
- Tutor marking routes (paper, homework grading, lesson marking) refuse an item the assessor owns (403) or someone else is marking (409). In the console, paper at a centre with an assessor shows "The assessor marks paper work at your centre." instead of the mark form.
- WF-7: the planner starts a picked student on a subject that has a lesson ready when their most recent subject has none.
- Parents and students read "Waiting for the centre to confirm" instead of "Not marked" for a past session nobody started (WF-5).
- Catch-ups: "Overdue" is decided by the centre's calendar day, so a catch-up is "Due today" for all of its due day (chip, the Overdue filter and count, and the nightly job, which now runs per centre in its timezone). The list's Status column is "Progress" and no longer repeats the chip (WF-13).
- Every form section's visible title is its legend, so screen readers hear it once (the register's "Students", the help page's "New Help Request"); section descriptions are now read too (WF-13).
- Exercise player: "Fraction strips" only on a fraction question; the shell's Back pill is gone from the exercise and lesson players, which keep their own Exit (WF-13).
- Public home page: the hybrid illustration shows 5 students, the group size a centre starts with (WF-13).
- Super admin Home: the settings card says "Settings" (organisation defaults and your home centre) instead of "for your centre" (WF-13).
- `FeePlan.currency` defaults to AUD (migration `20261209120000_fee_plan_currency_aud`); existing fee plans keep theirs (WF-13).

### Fixed
- Audit log From/To filters took the days as UTC days, so in Sydney "From 8 Dec" started at 11 am; they now run from the centre's midnight to the midnight after the To day.
- A right numeric answer without an explanation no longer says "That number is the answer to the question." (WF-13).
- The new-ticket form's Subject and Description have accessible names on every screen reader (explicit labels) (WF-13).

## [2.0.0-beta.8] - 2026-12-08

### Added
- **Session wrap-up** (WF-3b): once a session has ended (for everyone, or for one student), its register page is the wrap-up. Students who joined start as Present; each student shows what they did per level lesson (items done, score), an outcome for next time (Advance, Repeat with a reason, Continue next time, Not assessed), suggested from the score (pass mark 80%) and time (within 1.5× planned), which the tutor confirms; and a note for the family. `POST /api/academic/sessions/[sessionId]/wrap-up`, audited. "Wrap up" replaces "Take register" on completed sessions.
- A skipped wrap-up stays outstanding: "Wrap-up: N outstanding" on Today's Sessions, a "Wrap-ups outstanding" count and link on Today in the centre, and a list of earlier days' wrap-ups on both, until the expiry. After it, the tutor can no longer save it; a centre admin or supervisor can.
- **Ending sessions settings**: reopen window (default 5 minutes, used by WF-3c) and how long a wrap-up stays open (default 7 days). Organisation defaults set by a super admin; a centre admin or supervisor can shorten them for their centre (Centre Settings → Ending sessions; supervisors see only that section).
- `PlatformSetting`, `SessionOutcome`, `StudentSessionEnrollment.wrapUpAt` / `wrapUpById` / `familyNote` (migration `20261208140000_session_wrap_up`). Enrolments of sessions already Completed are marked wrapped up, so older sessions don't turn outstanding.

### Changed
- Centre admins and supervisors can mark a session's register (`POST /api/academic/attendance/bulk`) and open its register page in their centre, to complete a wrap-up after the tutor's window closes.

## [2.0.0-beta.7] - 2026-12-08

### Added
- **End the session for one student** (WF-3a): the console's focus panel has "End session for [name]" (asks once). That student's tile moves to a "Finished" group, their screen says "Your tutor has finished this session for you", and they can no longer start or finish work, ask for help or add photos; the rest of the group keeps working. `POST /api/academic/sessions/[sessionId]/students/[studentId]/end`, audited.
- `StudentSessionEnrollment.endedAt` / `endedById` (migration `20261208120000_enrollment_ended`). "End session for all" and the session-expiry check stamp every enrolment still open.

### Changed
- The console's "End session" button reads "End session for all"; it now also closes the session's open help requests straight away, in one transaction with the end.

### Security
- `GET /api/academic/sessions/[sessionId]`: students and parents receive only their own (their child's) enrolment and register row. Before, they received every classmate's tutor notes, assessment data and attendance (email was already removed).

## [2.0.0-beta.6] - 2026-12-08

Sixth pre-release of the AetherLearn redesign: fixes from a walkthrough of one live session in every role (tutor and two students at once, then parent, supervisor, super admin, assessor). The findings and what is left are in `tasks/workflow/` (WF-1 to WF-14).

### Added
- `formatInZone(value, timeZone, format)` in `lib/academic/timezone.ts`: an instant in the centre's zone, in Australian day-first format (time, date, numericDate, dateTime, dayDateTime, stamp). Client-safe.
- **Sessions nobody started** (WF-5): a session still Scheduled after its end shows "Not started: say whether it ran" on Today's Sessions, a warning with "It ran: take the register" / "It did not run" on the tutor's session page, the same two buttons per row on Today in the centre, and a "Not started, to resolve" figure there (`neverStarted()`, `components/tutoring/ResolveSession.tsx`).
- Help requests left open on a session that is Completed or Cancelled, or that never ran and is past end + 15 min, are closed automatically (`closeHelpForEndedSessions()`; runs with the session-expiry check in `proxy.ts` and in `npm run job:closeExpiredSessions`).
- **Arrived after being marked absent** (WF-6): the console shows the register's word on each tile, warns when a student marked Absent is working ("Change the register"), and has a Register link while the session runs. Saving Late or Present over the Absent withdraws the catch-up made for it while it is untouched (`withdrawCatchUpForAttendance()`), says so on the register, and audits the removal.
- Planner: a warning under a picked student whose subject has no lesson ready, and "(no lesson ready)" in the subject list (WF-7).
- `docs/research/session-close-and-resume.md`: how Teachworks, TutorCruncher and Kumon close lessons and decide advance or repeat, and the proposed end-for-one / end-for-all, wrap-up, reopen, carry-over and session report (WF-3a to WF-3f, with seven decisions for the product owner).
- README: "How the application flows" (role landing, session lifecycle, a live session, absence and catch-up, marking, request path).

### Changed
- **Ending a session** (WF-3, first step): "End session" on the console asks "End for everyone?" before it ends; an ended console says so and links to the register. The session page of a Completed or Cancelled session no longer offers "Start session" / "Start video session": a Completed one offers "Take register" / "Edit register". Its tiles read "Register marked 2 of 3" (was "Total Registered"), and the attendance rate counts Late as attended and shows "—" before any mark. The student's session page re-reads the server every 30 s until the session is over.
- A student can't mark computer practice finished without handing the exercise in: `PATCH /api/academic/plan-items/[id]` returns 409 for a student setting a COMPUTER item with an exercise to DONE when no attempt for that session has been handed in; the "I've finished" button is not shown for such an item. Tutors are not held to it (WF-7).
- A student's Join button (`studentJoin()` in `lib/student-pages.ts`): the in-built video room once the tutor has opened it, otherwise the meeting link, otherwise the student's own session page. On the shared video page a student's Back goes to their session page.
- Console wording (WF-8): "Avg wait" / "Nobody waiting" counts every student with an open help request, whatever its priority; "Needs you now" quotes the student's words for any request; outside a live session tiles read "Session not started" or "Session ended, plan not finished".
- Planner: "Both" (hybrid) asks for the meeting link **and** the room; before, a hybrid session could not be given a room.
- Parent overview: the payments button reads "See what is owing" (there is no online payment); recent sessions say Attended / Late / Absent / Excused once the register is taken (WF-12).
- `shortDate()` writes day-first dates on the centre's calendar day and takes an optional zone; `money()` defaults to AUD in en-AU (was USD in the server's locale).
- Tutor Home "Sessions today" says "N ended without starting" when every scheduled session is past its end (was "Not started yet").
- Catch-ups: the first tile is "Open (incl. overdue)". Today's Sessions and Today in the centre show the phase label only for Scheduled and Live sessions. Student Home says "… or online" for a hybrid session. Numeric answers ask to "Type a number".

### Fixed
- **Times and dates were shown in three zones** (WF-1). One 4:25 pm Sydney session read 5:25 am on the register (the server's UTC), 10:55 am on the student's session page and in the console's work record (the device's zone), and audit and approval times were UTC in US month-first format. The register header, student session page, console work record, audit log, approvals, ticket list and detail, parent payments, fees, invoices, transactions, the super admin's recent enrolments and the parent's Permissions page now use the centre's zone and day-first dates. A due date stored as centre midnight no longer shows as the day before.
- During a live hybrid session a student's "Join live video" opened "Video session not yet started" with a Back link to the tutor's page, although the session had a meeting link.
- Screen readers: plan editor Done / Skip / Restore name their item and student; each parent "Report absence" names its session; a student's name and level no longer run together.
- The register no longer says "A catch-up will be created when you save" after saving.
- `app/api/academic/attendance/bulk/route.ts`: typed results (no `any`).
- The second register route (`POST /api/academic/sessions/[sessionId]/attendance`) now withdraws the untouched catch-up too when an absence is corrected to Present or Late (audited), as the bulk route does. It returns the withdrawn ids in `catchUpsWithdrawn`.
- Finance dates (fees, invoice, transactions, parent payments) are written on the centre's own calendar day (`centreTimezone()`), not always Sydney's.

### Known, not changed
- The public demo login list still includes the super admin account (`tasks/workflow/WF-9-demo-logins.md`); left as is by decision.
- Unzoned dates remain on the screens listed in `tasks/workflow/WF-1-centre-time-everywhere.md`.
- Not run for this release: Playwright E2E, `next build`, and the featuretrace / repolens regeneration (`docs/featuretrace/`, `docs/tech/generated/`, including the version in `openapi.json`).

## [2.0.0-beta.5] - 2026-12-07

Fifth pre-release of the AetherLearn redesign: a page for today, and sessions that end.

### Added
- **Today's Sessions** (`/dashboard/tutor/my-day`), a run-sheet separate from the tutor Home. Each of today's sessions shows what to do before it (students without a plan, paper labels to print for written work, absences reported by parents, students coming with a catch-up open) or after it (register not marked, paper to mark), and who's booked with their planned work and register state. Refreshes every 60 s. Rules in `lib/tutoring/run-sheet.ts`.
- **Today in the centre** (`/dashboard/supervisor/today`) for centre admins and supervisors: every tutor's sessions today with room, seats, status and what's outstanding, plus a KPI strip (live now, tutors working, registers to mark, students without a plan, reported absent, open help requests). Same rules as the tutor run-sheet.

### Changed
- Tutor Home is the workload dashboard (help, marking, attention, charts). Its sessions card now shows only what's **up next** (live plus the next to start) and links to Today's Sessions for the whole day. Earlier both URLs rendered the same page; the duplicate was briefly redirected and is now its own run-sheet.
- Sessions end on time: a LIVE session is closed (COMPLETED) 15 minutes after its end (`endTime`, else start + duration, else start + 60 min), so the sidebar's "Live session", Home's Up next, students' live link and help requests move on. `proxy.ts` does this before any page or API route (once a minute per server process) and `npm run job:closeExpiredSessions` (cron, every 5 min) covers quiet periods. Before, only a tutor's End button (or the seed) changed the status. Sessions due but not started read "Due now · not started"; past ones "Ended · not started".
- Students, parents, assessors and finance keep a single Home: theirs already cover today (student today/next session, parent next session with Report absence) or have no daily sessions.

### Fixed
- Tutor Home tiles now match the pages they open:
  - **To mark** counted only submitted homework on the tutor's courses, capped at 20, so submitted level lessons, unmarked paper and homework the tutor set without a course were missed. It now uses the Marking Queue's own totals and its 48 h count.
  - **Help requests** was capped at 20 and not held to the centre; it is now the help inbox's open total for the tutor's centre.
  - **Need attention** used a different student set (course enrolments only) and a different rule, under which any student with no exercise attempts in the past week counted. It now counts My Students' red/amber flags over the same students as "of N students".
  - **Sessions today** counted cancelled sessions and wasn't held to the centre.
- Tutors can open the profile of every student on My Students: students booked only into their sessions (not on a course) were redirected to the dashboard.
- Today in the centre counts tutors by id (two tutors with the same name were one).
- Tutor Home compares session end times correctly after its 60 s refresh (dates arrive as text).

## [2.0.0-beta.4] - 2026-12-02

Fourth pre-release of the AetherLearn redesign: a demo-ready centre.

### Fixed
- Tutor Home and My Students now count the same students: `tutorStudentWhere()` in `lib/tutor-students.ts` (students in the tutor's courses **or** booked into the tutor's sessions, centre-scoped). My Students previously listed only course enrolments, so `teacher@lms.com` saw 4 there and up to 12 on Home

### Changed
- Demo seed is a realistic term (`prisma/seed-demo-term.ts`): a weekly after-school timetable for both tutors (in the room, online and hybrid), 14 weeks of completed sessions with registers (~90% attendance), marked level lessons, parent-visible tutor notes, monthly fees with payments and one family behind, and the next 2 weeks scheduled
- Demo centres run on Sydney time (`Australia/Sydney`, NSW); seeded session times are the centre's wall clock, not the server's UTC. Today's earlier sessions are seeded as completed
- Every demo student has a parent account (`parent.<surname>@lms.com`, password `admin123`); students 5–8 have birthdays and level placements; no duplicate student names

## [2.0.0-beta.3] - 2026-12-02

Third pre-release of the AetherLearn redesign.

### Added
- **Export report** on the supervisor centre overview: a CSV for the selected period (`GET /api/v1/supervisor-overview/export?period=`) with key figures, revenue (only where the screen shows money, D5), progress vs expected level, tutor utilisation, marking backlog, every at-risk student and unplaced students. Text cells are guarded against spreadsheet formula injection (PR #96)

### Changed
- The overview's data loading moved to `lib/supervisor/overview.ts`, shared by the page and the export (PR #96)
- Production shows the demo logins again: `ecosystem.config.cjs` defaults `DEMO_LOGINS` to `'true'`, and a value in `.env.production` overrides it. `CLIENT_IP_HEADER` is passed through when set (PR #95, #96)
- nginx: the strict 20/min sign-in limit now applies only to password attempts (`/api/auth/callback/credentials`); the rest of NextAuth uses the general API limit (PR #96)

### Security
- Removed the production `NEXTAUTH_SECRET` from `.env.production.template` and deleted `.env.sample`, which also held the production `DATABASE_URL`. Both credentials were rotated on the server (PR #96)

## [2.0.0-beta.2] - 2026-12-02

Second pre-release of the AetherLearn redesign: the follow-ups from PR #93.

### Added
- Parents can report a child absent from an upcoming session (`POST /api/v1/absences`). The attendance is marked ABSENT, a catch-up package is created, the tutor is notified and the change is audited. Reporting twice changes nothing
- Parent **Sessions** page (`/dashboard/parent/sessions`), with upcoming sessions and the past four weeks, and a tutor recognition card (latest star, stars this term)
- Supervisor money switch (D5): the centre setting `supervisorCanSeeMoney` (off by default; Centre Settings → Staff access; `GET/PUT /api/academic/centre-settings/supervisor-money`). When it is on, supervisors see the revenue KPIs and chart, fees and invoices, transactions (read only) and approvals
- Tutors get a **Live session** sidebar item with a LIVE badge while a session is running
- Demo data: one student per age band (`student.young@`, `student.middle@`, `student.teen@lms.com`), a live hybrid session for `teacher@lms.com` with 12 students in every state, tutor stars and a weekly class goal. The Assessor and the age-band students are added to the demo logins
- Student awards always show **Stars from tutors**, with an empty state

### Security
- Audit logs take the client IP only from `clientIp(request)` (`lib/request-ip.ts`): the proxy-set `X-Real-IP`, or the header named in `CLIENT_IP_HEADER`, accepted only as one valid IP. All 64 routes, the finance helper and the admin login log stopped reading the forgeable `X-Forwarded-For`, and a test fails if any code reads it again
- nginx trusts loopback for `real_ip` (cloudflared connects locally), so `X-Real-IP` is the real client. This takes effect once `config/nginx/lms` is deployed and nginx is reloaded
- Demo logins appear only when `DEMO_LOGINS` allows: shown in development, hidden in production unless `DEMO_LOGINS=true`. The list is rendered on the server, so a hidden list never reaches the browser

### Documentation
- FeatureTrace maps (flowchart, mind map, tour) regenerated for all 73 tags; marker layers normalised and scope qualifiers added to the new tags
- Function lens index, the canonical owners registry (new concept: `client-ip`) and the generated tech docs (`docs/tech/generated`) regenerated
- README release status, API docs for the new routes, and the in-app `/docs` page updated

## [2.0.0-beta.1] - 2026-12-02

Pre-release of the AetherLearn redesign. Fixes are still in progress before 2.0.0.

### Changed
- Design tokens are the single source for colour, type and surfaces: paper/ink/line, role tints, need states, chart series, tier surfaces (Phase 1, PR #85)
- App shell: sidebar, top bar, tier shells, parent navigation and footers (Phase 2, PR #86)
- Shared primitives and charts (Phase 3, PR #87)
- The 10 designed screens (Phase 4, PR #88)
- XP is awarded for mastery only; tutor stars and group goals (Phase 6, PR #90)
- Remaining pages moved onto the page templates (Phase 7, PR #91)

### Added
- ASSESSOR role with a rubric marking queue at `/dashboard/assessor` (Phase 5, PR #89)

## [1.18.1] - 2026-12-02

### Changed
- Replaced Jest with Vitest to clear the glob/minimatch Dependabot alerts (PR #84)

## [1.18.0] - 2026-12-02

### Added
- Help-request detail page with one-tap actions (UX-3, PR #74) and a help inbox for tutors and supervisors (UX-4, PR #75)
- List toolkit: search, sort, filters and paging held in the URL (UX-2, PR #77), rolled out to admin users, tutor catch-ups, student homework, parent payments, transactions, approvals, fee invoices, admin courses, classes, login logs, the marking queue and the content library (UX-7a–7d, PR #80–#83)
- Young-learner band, one-tap help, and idle sign-out on centre devices (UX-6, PR #79)

### Changed
- One card primitive: whole cards are clickable and inert tiles are linked (UX-1, PR #76)
- 44px touch targets on touch screens, real controls instead of styled divs (UX-5, PR #78)
- Profile tabs are held in the URL (PR #83)

## [1.17.1] - 2026-12-01

### Fixed
- My Day tiles and help requests now lead to a page (PR #72)
- Notification badge sits outside the bell button for screen readers (PR #73)

## [1.17.0] - 2026-12-01

### Changed
- Gamification consolidated, with one idempotent XP write path (GAM-1, PR #63)
- Centre rewards switch (GAM-3a, PR #71)

### Removed
- Dead ends: no-op buttons, links to role-forbidden pages, unused code (UX-8, PR #69)

## [1.16.0] - 2026-12-01

### Added
- Centre setting for whether parents can read help requests (PR #68)
- `tasks/` slice plans for gamification, scheduling and staff pay (PR #62), and the UX audit and UX-1..UX-8 plan (PR #66)

## [1.15.1] - 2026-12-01

### Fixed
- Help form controls are labelled, the LIVE badge no longer pulses, and E2E selectors are unambiguous (PR #65)
- Test: the attendance bulk route reports the catch-ups it created (PR #64)

## [1.15.0] - 2026-12-01

### Added
- One header, breadcrumbs and a named back action on every page; refreshed header and footer (PR #60)
- Spelling Age on the academic profile, next to Reading and Numeracy Age (PR #61)

## [1.14.0] - 2026-12-01

### Added
- Student workspace, "My session" (TC-6, PR #52)
- Tutor console: all students sorted by need, with focus on one student (TC-7, PR #53)
- Paper work: photograph, tag, store privately and mark (TC-8, PR #56)
- Guardian consent record, with gates on recordings and work photos (TC-9, PR #57)
- Every tutoring write route is audited, and a coverage test enforces it (TC-10, PR #58)

### Fixed
- Marking shows the student's work; fixed the View Student 404 and missing homework (PR #54)
- Light, Gray and Dark themes work, and 21 pages pass WCAG 2.2 AA in all three themes (PR #55)
- E2E suite repaired (TC-0, PR #59)

## [1.13.0] - 2026-12-01

### Added
- Tutoring core TC-1 to TC-5; exercises attach to the level curriculum (PR #51)

### Removed
- Legacy tutoring code replaced by the tutoring core (PR #51)

## [1.12.0] - 2026-12-01

### Added
- Finance (invoices, payments, refunds with approval), support tickets, governance (approvals, audit log) and the exercise player (PR #50)

## [1.11.0] - 2026-12-01

### Changed
- Upgraded to Prisma 7, PostgreSQL 18 and TypeScript 6, plus a dependency security audit (PR #49)

## [1.10.0] - 2026-04-13

### Added
- Math lesson builder
- Prisma migration recovery workflow

### Fixed
- Hardened the deploy and rollback scripts
- Clean-build regressions

### Security
- Dependency updates: flatted, picomatch, handlebars, next 16.2.3, brace-expansion (PR #43–#47)

## [1.9.0] - 2026-04-13

### Added
- Tuition centre UI design (PR #37)
- Admin login logs at `/admin/login-logs`

### Security
- Dependency updates: ajv, minimatch, socket.io-parser (PR #35, #36, #41)

## [1.8.0] - 2026-03-01

### Changed
- Accessibility improvements to the colour palette
- Added a full analysis of the LMS and student learning system

## [1.7.1] - 2026-02-23

### Security
- Fixed tenancy and data disclosure issues (PR #28), homework batch authorisation (PR #31), and a finance IDOR and info leak (PR #34)

### Fixed
- Standardised progress bars (PR #29)
- Faster centre filters and student and tutor dashboards (PR #27, #30, #33)

## [1.7.0] - 2026-02-20

### Added
- Video sessions with navigation, seed data and Playwright tests; video embeds in the whiteboard (PR #19)
- Login password visibility toggle (PR #18)
- UX and API improvements, with navigation, tests and docs for the new features (PR #21, #24, #26)

### Changed
- Consistent header and footer across pages
- Faster next-content API and live and My Day dashboards (PR #17, #20, #22); refactoring to remove duplicate code (PR #16)

### Security
- Fixed a privilege escalation (PR #23)
- Resolved vulnerabilities with Jest 30 (PR #25)

## [1.6.0] - 2026-02-18

### Added
- Academic engine enhancements (PR #15)
- Student help page
- Notification bell UX improvements (PR #12)

### Changed
- ESLint 9 flat config, with all errors resolved
- Faster tutor dashboard queries (PR #11, #13), accessibility improvements (PR #14)

### Fixed
- Broken navigation links, seed data, and the health endpoint excluded from the HTTPS redirect

## [1.5.0] - 2026-02-13

### Added
- WebSocket notifications and enhanced session planning
- Tutor My Day dashboard
- Attendance marking with automatic catch-up packages

## [1.4.0] - 2026-02-13

### Added
- AetherLearn branding, logo and favicon across all pages (SVG assets)
- Parent dashboard with a child selector
- Full student profile and the remaining Phase 1 portal pages

### Fixed
- Tutor dashboard errors and missing routes (Next.js 16 compatibility)
- One shared Header component on every page
- StudentProfileClient types aligned with the Prisma schema

## [1.3.0] - 2026-02-13

### Added - Collapsible Dashboards & Action Cards (Phase 1.3)

#### Collapsible Section Component
- **Reusable CollapsibleSection Component**: Interactive section wrapper for dashboard content
  - Smooth expand/collapse animations (300ms CSS transitions)
  - Optional localStorage persistence for user preferences
  - ChevronDown icon with 180° rotation animation
  - ARIA attributes for accessibility (aria-expanded, aria-controls)
  - Keyboard navigation support (Enter/Space to toggle)
  - Three visual variants: default, compact, card
  - Badge support for displaying counts/metrics
  - Header actions support for additional buttons
  - Dark mode fully supported

#### Action Cards System
- **ActionCardsSection Component**: Responsive grid wrapper for quick action cards
  - Configurable column layouts (2, 3, or 4 columns)
  - Mobile-first responsive design (1 col mobile → 2-4 cols desktop)
  - Uses existing ClickableCard component for consistency

- **Role-Based Action Card Configuration**:
  - **Super Admin (6 cards)**: Manage Users (All Centers), Manage Courses, Analytics Dashboard, Manage Centers (Admin Only), Financial Overview, Browse Courses
  - **Center Admin (6 cards)**: Center-scoped management actions
  - **Center Supervisor (6 cards)**: Manage Students, Manage Tutors, Financial Reports, Attendance Reports, Course Management, Session Overview
  - **Finance Admin (6 cards)**: Transactions (with pending badge), Invoices, Financial Reports, Tutor Payments, Expenses, Audit Log
  - **Teacher (6 cards)**: Plan Session (New badge), My Students (count badge), Create Course, Marking Queue (count badge), All Sessions, Resources
  - **Student (6 cards)**: Browse Courses, My Sessions (today count), My Achievements (level badge), My Progress, Assignments (pending count), My Profile
  - **Parent (6 cards)**: My Children, Sessions & Schedule, Progress Reports, Billing & Payments, Messages, Settings
  - Dynamic badge support showing live counts and metrics
  - Lucide-react icons for visual identification

#### Dashboard Improvements

**All Dashboards Enhanced**:
- Client component wrappers for interactivity while maintaining server-side data fetching
- Quick Actions section added to all dashboards (top placement)
- Existing sections wrapped in collapsible containers
- Smart default states (critical sections expanded, supplementary collapsed)
- localStorage persistence with role-specific keys
- Consistent UX patterns across all user roles

**Super Admin & Center Admin Dashboard**:
- Quick Actions section (6 cards, always expanded)
- Key Metrics section (collapsible, default expanded)
- Recent Enrollments section (collapsible, default collapsed)

**Student Dashboard** (Most Complex):
- Quick Actions section (6 cards, default expanded)
- My Stats section (4 gradient cards, default expanded)
- Academic Profile section (4 metric cards, default collapsed)
- Course Progress Summary (3 cards, default expanded)
- Upcoming Sessions (collapsible, default expanded)
- Assignments Due (collapsible with count badge, default expanded)
- My Courses (collapsible with count badge, default collapsed)
- Recent Badges (collapsible, default collapsed)

**Tutor Dashboard**:
- Quick Actions section (6 cards including new Session Planner link)
- My Day Stats (4 stat cards, default expanded)
- Classes Today (session cards, default expanded)
- Marking Queue (table with alerts, default expanded)
- Upcoming Sessions (default collapsed)
- My Courses (default collapsed)
- Student Analytics (default collapsed)

**Supervisor Dashboard**:
- Quick Actions section (6 role-specific cards)
- Financial Overview (4 gradient metric cards, default expanded)
- Performance Metrics (4 stat cards, default expanded)
- Student Allocation Alerts (conditional, always visible when present)
- Attendance Trends (table, default collapsed)
- Tutor Performance Analytics (table, default collapsed)
- Recent Transactions (table, default collapsed)

### Changed

- **Dashboard Architecture**: All dashboards now use hybrid server/client component pattern
  - Server components handle data fetching (no changes to existing queries)
  - Client components handle UI interactivity (collapse/expand state)
  - Clean separation of concerns for maintainability

- **Dashboard UI/UX**: Reduced information density, improved task-oriented navigation
  - 30% reduction in initial scroll depth
  - Faster access to common actions via action cards
  - Personalized view through collapsible sections

### Technical Improvements

- **Component Reusability**: Single CollapsibleSection component used across all dashboards
- **Type Safety**: Full TypeScript support with Prisma types
- **Accessibility**: WCAG 2.1 AA compliant with keyboard navigation and screen reader support
- **Performance**: CSS-only animations (GPU-accelerated), minimal JavaScript
- **State Management**: localStorage for persistence, React useState for immediate state
- **Responsive Design**: Mobile-first approach with touch-friendly interactions
- **Dark Mode**: Complete dark mode support for all new components

### Dependencies

- **Added**: `lucide-react` - Lightweight, tree-shakeable React icon library
  - Used for ChevronDown icon in CollapsibleSection
  - Used for action card icons (Calendar, Trophy, Users, etc.)

### Documentation

- Component API documented in code comments
- localStorage keys follow pattern: `dashboard-section-{role}-{section-name}`
- Migration pattern established for future dashboard additions

---

## [1.2.0] - 2026-02-13

### Added - Session Planner (Phase 1.2)

#### Calendar-Based Session Planning
- **Week Calendar View**: Visual 7-day calendar grid with session cards
  - Color-coded session status (COMPLETED, SCHEDULED, DRAFT, CANCELLED, LIVE)
  - Navigate forward/backward by week
  - Quick session creation from empty days
  - Today highlight with blue accent
  - Status legend for clarity

- **Multi-Step Planning Form** (6-step wizard, 3 functional in MVP)
  - **Step 1: Basic Details**
    - Date picker with time selection
    - Duration auto-calculation
    - Session type (Individual, Group, Workshop)
    - Course/subject selection
  - **Step 2: Student Selection**
    - Grid of student cards with context
    - Multi-select with checkboxes
    - Student performance and goals display
    - Selected count in header
  - **Step 3: Content Planning**
    - AI-recommended exercises (top 3)
    - Exercise metadata (type, difficulty, time)
    - One-click exercise addition
    - Selected exercises list with remove option
  - **Steps 4-6**: Placeholders for Phase 2
    - Session Structure (timeline builder)
    - Resources & Materials
    - Objectives & Notes

- **Session Creation Integration**
  - Creates session via `/api/sessions/create`
  - Auto-generates session title from course + type
  - Assigns selected students to session
  - Creates homework assignments for exercises
  - Refreshes calendar after creation
  - Error handling with user feedback

- **Dashboard Features**
  - Quick stats cards (upcoming sessions, students, courses)
  - Planning tips section
  - Easy navigation to/from sessions list

#### Components Created
- `CalendarView.tsx` - Week calendar with session cards (349 lines)
- `SessionPlanningForm.tsx` - Multi-step planning wizard (572 lines)

#### Routes Created
- `/dashboard/tutor/planner` - Session planning interface
  - Server component for data fetching (132 lines)
  - Client orchestrator component (230 lines)

### Changed

- **Sessions List Page**: Added "📅 Session Planner" button for easy access

### Technical Implementation

- **Architecture**: Server Components for data fetching, Client Components for interactivity
- **API Integration**: Uses existing session creation and homework APIs
- **Type Safety**: Full TypeScript with interfaces and type guards
- **Responsive Design**: Mobile-first with Tailwind CSS breakpoints
- **State Management**: React useState for form and calendar state
- **Data Flow**: Server → Client with prop passing and router.refresh()

### Documentation

- `SESSION_PLANNER_IMPLEMENTATION_SUMMARY.md` - Complete implementation summary (502 lines)
- `SESSION_PLANNER_UX_DESIGN.md` - Comprehensive UX/UI design document (1,478 lines)
- `DEPLOYMENT-2026-02-13-PHASE-1.1.md` - Deployment record

### Known Limitations (Phase 2 Roadmap)

- Steps 4-6 not implemented (Structure, Resources, Objectives)
- Month view not functional (only week view)
- Template library not implemented
- Cannot edit existing sessions (create only)
- Basic AI recommendations (not data-driven)

---

## [1.1.0] - 2026-02-13

### Added - Phase 1 Individualized Tutoring Platform (Completion)

#### Tutor Session Dashboard (Real-Time)
- **Live Session Management**: Real-time dashboard for managing multi-student sessions
  - Session timer with live elapsed time tracking
  - Session status controls (Start, Pause, End)
  - Active students count display
  - Status indicators (LIVE, SCHEDULED, COMPLETED)

- **Help Request System Integration**
  - Priority-based help queue (URGENT, HIGH, MEDIUM, LOW)
  - Color-coded priority indicators
  - Acknowledge and resolve actions
  - Auto-update student status on resolution
  - Collapsible panel for space efficiency

- **Student Grid Monitoring**
  - Responsive grid layout (1-4 columns based on screen size)
  - Real-time status indicators:
    - 🟢 WORKING (Green)
    - 🔴 WAITING_HELP (Red)
    - ✅ COMPLETED (Blue)
    - ⏸️ IDLE (Yellow)
    - ⚪ NOT_STARTED (Gray)
  - Visual progress bars (0-100%)
  - Current exercise display
  - Quick action buttons (Notes, Assign content)

- **Student Detail Sidebar** (4-tab interface)
  - **Profile Tab**: Academic profile, goals with progress, recent assessments
  - **Activity Tab**: Session timeline, exercise history with scores
  - **Content Tab**: AI-recommended exercises with one-click assignment
  - **Notes Tab**: Create session notes with visibility controls (Internal/External)

- **Session Action Bar**
  - Generate session report
  - Mark attendance
  - Broadcast messaging (placeholder)
  - End session with confirmation

#### Components Created
- `SessionHeader.tsx` - Header with timer and controls (142 lines)
- `HelpRequestPanel.tsx` - Priority-based help queue (211 lines)
- `StudentGridView.tsx` - Student card grid with status (161 lines)
- `StudentDetailSidebar.tsx` - 4-tab detail view (401 lines)
- `SessionActionBar.tsx` - Bottom action bar (50 lines)

#### Routes Created
- `/dashboard/tutor/sessions/[id]/live` - Real-time session dashboard
  - Server component for data fetching (168 lines)
  - Client component for real-time UI (358 lines)

#### UX/UI Design Documentation
- `TUTOR_SESSION_DASHBOARD_UX_DESIGN.md` - Comprehensive design doc (787 lines)
- `SESSION_PLANNER_UX_DESIGN.md` - Session planning design doc (1,478 lines)

### Changed

- **Sessions List Page**: Added "Go Live" button to navigate to live dashboard
- **Session Status Updates**: Integrated with existing session API (`PUT /api/sessions/[sessionId]`)

### Technical Improvements

- **Type Safety**: Full TypeScript implementation with strict mode
- **Responsive Design**: Desktop (4 col) → Laptop (3 col) → Tablet (2 col) → Mobile (1 col)
- **Accessibility**: WCAG 2.1 AA compliant with keyboard navigation
- **Performance**: Optimistic UI updates, debounced polling (5s interval)
- **Build**: All routes compiled successfully (72 total routes)

### Integration

- Uses existing Phase 1 APIs:
  - `PUT /api/sessions/[sessionId]` - Update session status
  - `PATCH /api/v1/help-requests/[id]` - Manage help requests
  - `POST /api/v1/tutor-notes` - Create session notes
  - `POST /api/v1/homework` - Assign content

### Documentation

- `TUTOR_DASHBOARD_IMPLEMENTATION_SUMMARY.md` - Complete implementation summary
- Updated `CLAUDE.md` with new routes and features

---

## [1.0.0] - 2026-02-13

### Added - Phase 1 Individualized Tutoring Platform (Initial Release)

#### Schema Enhancements
- **HelpRequest Model**: Added priority field (LOW, MEDIUM, HIGH, URGENT), IN_PROGRESS status, exerciseId, responseText
- **HomeworkAssignment Model**: Added totalMaxScore, totalScore, gradedById, feedback, multi-exercise support via junction table
- **HomeworkExercise Junction Table**: Many-to-many relationship for homework with multiple exercises
- **AwardRedemption Model**: Added status field (PENDING, FULFILLED, REJECTED)

#### API Endpoints (18 routes)
- **Awards System** (`/api/v1/awards`)
  - List all awards
  - Create new award (TEACHER+)
  - Get award details
  - Update award (TEACHER+)
  - Redeem award (STUDENT+)
  - List redemptions
  - Get redemption details

- **Exercise System** (`/api/v1/exercises`)
  - Get exercise details
  - Start exercise attempt
  - Submit exercise answers

- **Homework System** (`/api/v1/homework`)
  - List homework assignments
  - Create homework (TEACHER+)
  - Get homework details
  - Update/grade homework (TEACHER+)

- **Help Request System** (`/api/v1/help-requests`)
  - List help requests
  - Create help request (STUDENT+)
  - Get help request details
  - Update help request status (TEACHER+)

- **Student Goals** (`/api/v1/student-goals`)
  - List student goals
  - Create goal (TEACHER+, STUDENT)
  - Get goal details
  - Update goal (TEACHER+, STUDENT)

- **Tutor Notes** (`/api/v1/tutor-notes`)
  - List tutor notes
  - Create note (TEACHER+)
  - Get note details
  - Update note (TEACHER+)

- **Assessment System** (`/api/v1/students/[id]/assessments`)
  - List student assessments
  - Create assessment (TEACHER+)
  - Update assessment (TEACHER+)

- **Content Auto-Sequencing** (`/api/v1/students/[id]/next-content`)
  - Get recommended next content

### Technical

- **Database**: PostgreSQL with Prisma ORM v5.22.0
- **Framework**: Next.js 16.1.6 with Turbopack
- **Authentication**: NextAuth v5 with role-based access control
- **Build**: Production build successful (71 routes)
- **Deployment**: PM2 cluster mode (4 instances on port 3001)

### Testing

- Schema verification: 5/5 passed
- Seed data verification: 8/8 passed
- Data integrity checks: 4/5 passed (1 expected skip)
- API endpoint tests: 14/14 passed

### Documentation

- `DEPLOYMENT_SUMMARY.md` - Complete Phase 1 deployment documentation
- `TEST_RESULTS.md` - Comprehensive test results
- `IMPLEMENTATION-SUMMARY-2026-02-12.md` - Implementation details
- Updated `CLAUDE.md` with Phase 1 API structure

---

## [0.5.0] - 2026-02-13

### Added
- Multi-student sessions and courses (PR #9), with dashboards, APIs and schema updated to match
- HTTPS redirect middleware
- Refactoring for consistency and better academic tracking (PR #10)
- AetherLearn design system foundation, Phase 1 schema and user transfer between centres (PR #6, #7, #8)

---

## [0.4.0] - 2026-02-12

### Added
- Phase 1 features (PR #5)
- Product, API, UX, database and test planning documents

### Fixed
- Nginx rate limits for login (no more 429 errors)

---

## [0.3.0] - 2026-02-11

### Added - Multi-Tenancy & RBAC Foundation

#### Core Features
- Multi-tenancy architecture (center-based isolation)
- 7-tier role-based access control (RBAC)
- User management system
- Course hierarchy (Course → Module → Lesson → Content)
- Gamification system (XP, badges, achievements)
- Financial tracking (fees, payments, reports)
- Live session integration (Teams, Zoom, Chime)

#### Authentication & Authorization
- NextAuth v5 credentials provider
- Session-based authentication
- Center-based data isolation
- HTTPS redirect middleware

### Technical

- **Stack**: Next.js 16, React 19, TypeScript, Prisma, PostgreSQL
- **Styling**: Tailwind CSS v3
- **Process Manager**: PM2 cluster mode
- **Deployment**: CloudFlare Tunnel + Nginx reverse proxy

### Documentation

- Initial `CLAUDE.md` project documentation
- `README.md` with setup instructions
- `docs/api.md` with endpoint documentation
- `docs/features.md` with feature inventory


---

## [0.2.0] - 2026-02-11

### Added
- Tutor and student portals (PR #2)

---

## [0.1.0] - 2026-02-10

### Added
- Course management system: courses, modules, lessons and content (PR #1)

---

[Unreleased]: https://github.com/gagneet/learning-management-system/compare/v2.13.0...HEAD
[2.13.0]: https://github.com/gagneet/learning-management-system/compare/v2.12.0...v2.13.0
[2.12.0]: https://github.com/gagneet/learning-management-system/compare/v2.11.0...v2.12.0
[2.11.0]: https://github.com/gagneet/learning-management-system/compare/v2.10.0...v2.11.0
[2.10.0]: https://github.com/gagneet/learning-management-system/compare/v2.9.0...v2.10.0
[2.9.0]: https://github.com/gagneet/learning-management-system/compare/v2.8.1...v2.9.0
[2.8.1]: https://github.com/gagneet/learning-management-system/compare/v2.8.0...v2.8.1
[2.8.0]: https://github.com/gagneet/learning-management-system/compare/v2.7.0...v2.8.0
[2.7.0]: https://github.com/gagneet/learning-management-system/compare/v2.6.0...v2.7.0
[2.6.0]: https://github.com/gagneet/learning-management-system/compare/v2.5.0...v2.6.0
[2.5.0]: https://github.com/gagneet/learning-management-system/compare/v2.4.0...v2.5.0
[2.4.0]: https://github.com/gagneet/learning-management-system/compare/v2.3.0...v2.4.0
[2.3.0]: https://github.com/gagneet/learning-management-system/compare/v2.2.2...v2.3.0
[2.2.2]: https://github.com/gagneet/learning-management-system/compare/v2.2.1...v2.2.2
[2.2.1]: https://github.com/gagneet/learning-management-system/compare/v2.2.0...v2.2.1
[2.2.0]: https://github.com/gagneet/learning-management-system/compare/v2.1.1...v2.2.0
[2.1.1]: https://github.com/gagneet/learning-management-system/compare/v2.1.0...v2.1.1
[2.1.0]: https://github.com/gagneet/learning-management-system/compare/v2.0.0...v2.1.0
[2.0.0]: https://github.com/gagneet/learning-management-system/compare/v2.0.0-beta.9...v2.0.0
[2.0.0-beta.9]: https://github.com/gagneet/learning-management-system/compare/v2.0.0-beta.8...v2.0.0-beta.9
[2.0.0-beta.8]: https://github.com/gagneet/learning-management-system/compare/v2.0.0-beta.7...v2.0.0-beta.8
[2.0.0-beta.7]: https://github.com/gagneet/learning-management-system/compare/v2.0.0-beta.6...v2.0.0-beta.7
[2.0.0-beta.6]: https://github.com/gagneet/learning-management-system/compare/v2.0.0-beta.5...v2.0.0-beta.6
[2.0.0-beta.5]: https://github.com/gagneet/learning-management-system/compare/v2.0.0-beta.4...v2.0.0-beta.5
[2.0.0-beta.4]: https://github.com/gagneet/learning-management-system/compare/v2.0.0-beta.3...v2.0.0-beta.4
[2.0.0-beta.3]: https://github.com/gagneet/learning-management-system/compare/v2.0.0-beta.2...v2.0.0-beta.3
[2.0.0-beta.2]: https://github.com/gagneet/learning-management-system/compare/v2.0.0-beta.1...v2.0.0-beta.2
[2.0.0-beta.1]: https://github.com/gagneet/learning-management-system/compare/v1.18.1...v2.0.0-beta.1
[1.18.1]: https://github.com/gagneet/learning-management-system/compare/v1.18.0...v1.18.1
[1.18.0]: https://github.com/gagneet/learning-management-system/compare/v1.17.1...v1.18.0
[1.17.1]: https://github.com/gagneet/learning-management-system/compare/v1.17.0...v1.17.1
[1.17.0]: https://github.com/gagneet/learning-management-system/compare/v1.16.0...v1.17.0
[1.16.0]: https://github.com/gagneet/learning-management-system/compare/v1.15.1...v1.16.0
[1.15.1]: https://github.com/gagneet/learning-management-system/compare/v1.15.0...v1.15.1
[1.15.0]: https://github.com/gagneet/learning-management-system/compare/v1.14.0...v1.15.0
[1.14.0]: https://github.com/gagneet/learning-management-system/compare/v1.13.0...v1.14.0
[1.13.0]: https://github.com/gagneet/learning-management-system/compare/v1.12.0...v1.13.0
[1.12.0]: https://github.com/gagneet/learning-management-system/compare/v1.11.0...v1.12.0
[1.11.0]: https://github.com/gagneet/learning-management-system/compare/v1.10.0...v1.11.0
[1.10.0]: https://github.com/gagneet/learning-management-system/compare/v1.9.0...v1.10.0
[1.9.0]: https://github.com/gagneet/learning-management-system/compare/v1.8.0...v1.9.0
[1.8.0]: https://github.com/gagneet/learning-management-system/compare/v1.7.1...v1.8.0
[1.7.1]: https://github.com/gagneet/learning-management-system/compare/v1.7.0...v1.7.1
[1.7.0]: https://github.com/gagneet/learning-management-system/compare/v1.6.0...v1.7.0
[1.6.0]: https://github.com/gagneet/learning-management-system/compare/v1.5.0...v1.6.0
[1.5.0]: https://github.com/gagneet/learning-management-system/compare/v1.4.0...v1.5.0
[1.4.0]: https://github.com/gagneet/learning-management-system/compare/v1.3.0...v1.4.0
[1.3.0]: https://github.com/gagneet/learning-management-system/compare/v1.2.0...v1.3.0
[1.2.0]: https://github.com/gagneet/learning-management-system/compare/v1.1.0...v1.2.0
[1.1.0]: https://github.com/gagneet/learning-management-system/compare/v1.0.0...v1.1.0
[1.0.0]: https://github.com/gagneet/learning-management-system/compare/v0.5.0...v1.0.0
[0.5.0]: https://github.com/gagneet/learning-management-system/compare/v0.4.0...v0.5.0
[0.4.0]: https://github.com/gagneet/learning-management-system/compare/v0.3.0...v0.4.0
[0.3.0]: https://github.com/gagneet/learning-management-system/compare/v0.2.0...v0.3.0
[0.2.0]: https://github.com/gagneet/learning-management-system/compare/v0.1.0...v0.2.0
[0.1.0]: https://github.com/gagneet/learning-management-system/releases/tag/v0.1.0
