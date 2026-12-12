# AetherLearn

AetherLearn is the software our small-group tutoring centres (AetherLearn centres) run on: English and Maths from Foundation to Year 10 on the Skill Map, live sessions with a per-student workspace, marking and an assessor role, session reports for families, rewards, fees and governance. It is multi-centre and role-based (seven roles), and other tutoring centres can use it by arrangement (`/for-centres`). Built with Next.js 16, React 19, TypeScript 6, Prisma 7 and PostgreSQL 18.

## Release status

**Current version: `2.13.0`** (released 2026-12-12). The version also shows in the app footer and at `/api/health`. See the [CHANGELOG](CHANGELOG.md) and [GitHub releases](https://github.com/gagneet/learning-management-system/releases).

| Line | Tags | What it is |
|------|------|------------|
| 2.x | `v2.0.0`, `v2.1.0`, `v2.1.1`, `v2.2.0`, `v2.2.1`, `v2.2.2`, `v2.3.0`, `v2.4.0`, `v2.5.0`, `v2.6.0`, `v2.7.0`, `v2.8.0`, `v2.8.1`, `v2.9.0`, `v2.10.0`, `v2.11.0`, `v2.12.0`, `v2.13.0` (pre-releases `v2.0.0-beta.1` – `v2.0.0-beta.9`) | The AetherLearn redesign: design tokens, app shell, the designed screens, the Assessor role, mastery-only XP, and follow-ups (parent absence reporting, supervisor money switch, client-IP hardening, demo data, supervisor report export, a realistic demo term, Today's Sessions and session expiry, the all-roles workflow review: ending, wrapping up, reopening and reporting a session, carry-over, flexible pass marks, booking clashes, centre time, parent session view, audit fixes, role checks per dashboard area, the public site for our own centres) |
| 1.x | `v1.0.0` – `v1.18.1` | The original build: Phase 1 tutoring platform, tutoring core (TC-0–TC-10), finance, tickets, governance, gamification, UX-1–UX-8 |
| 0.x | `v0.1.0` – `v0.5.0` | Early development (Feb 2026) |

Fixes to 2.0 ship as `2.0.N`, new features as `2.N.0`.

### New in 2.13.0
- **Website for our own centres**: the public site now speaks for **AetherLearn centres** ("Tutoring that your child looks forward to"); a new **For tutoring centres** page offers the software to other centres by arrangement. Privacy and Terms no longer mention centre transfers or the old "LMS" name.
- **Loading screen back, safely**: each dashboard area checks sign-in and role first, so a wrong role gets a real redirect; the loading screen is announced to screen readers.
- **Accessibility checks on every public page** (WCAG 2.2 AA, three themes, three widths).
- **Level Test everywhere**: staff screens, the assessor's queue, notifications, risk flags and the role guides now say Level Test, the name families already saw (the API paths keep `promotion-tests`).
- **Tasks tidied**: finished slices moved to [tasks/archive/](tasks/archive/README.md); [tasks/README.md](tasks/README.md) lists only what is open.

### New in 2.12.0
- **Audit fixes**: marking claims an item only when opened; a paper-marked Level Test now decides and promotes; **Add Level Test** works; one path decides a refund; a session or help request changed by two people at once answers "changed by someone else"; students can't undo marking or keep working after their session ended.
- **Supervisors**: an **All Courses** card. **All Courses** notes that English and Maths F–10 live in the Skill Map.
- **Accessibility**: a skip link on every page, 320 px reflow, better contrast, video transcript, status announcements.
- **Faster and smaller**: lighter fonts and images, cached assets, fewer queries on Tutor Home and the supervisor overview; about 26,000 lines of unused code and routes removed, one help queue, one owner for ages and dates, one check for who may read a student, one guard stack for API routes.

### New in 2.11.0
- **Prize catalogue** (centre admins, supervisors): add, edit, archive and put back the prizes students spend Mastery points on.
- **Edit or delete a tutor note**: on a student's **Notes** tab; only the author edits, leaders may delete.
- **Edit a Level Test**: leaders and the super admin edit a test's settings and questions; a leader's edit of a platform test saves the centre's own copy; recorded attempts never change.
- **Group goals**: a tutor sets one shared weekly target for a class on the session page; students see the group's progress. Weeks run Monday to Sunday in the centre's time.

### New in 2.10.0
- **Who sees which students**: a centre switch, Centre Settings → Staff access → **Tutors see only their own students** (centre admins and supervisors). Off by default: tutors open any student in the centre. On: a tutor sees only the students they teach; leaders and the assessor always see the whole centre.
- **Parents told about homework**: **Homework set**, one notice per child, with the due day.
- **Tutors hand out prizes**: **Rewards to hand out** for tutors; the student's own tutors are told when a prize is chosen.

### New in 2.9.0
- **Assign homework** (tutors): pick students or a whole group, up to 10 exercises in order, a due day in the centre's time; students are told. **Rewards to hand out** (centre admins, supervisors): hand out or turn down the prizes students chose; students and parents are told.
- **Safer accounts**: a set-password link for someone who already has a password goes only to their own email; staff can't change that person's email; the super admin can issue a reset link.
- **Sessions and Level Tests**: a finished session keeps its students and their work; only staff submit a Level Test, families don't see per-question marking, one attempt at a time and a day between tries.
- **Keyboard and speed**: a clear focus ring in every theme, focus never hidden under the top bar, the phone menu as a proper dialog; the live screens download a third of what they did, and background tabs stop polling.

### New in 2.8.1
- **Security fix**: lesson plans (practice answers, tutor notes) no longer reach students or parents through the general lesson routes.

### New in 2.8.0
- **Notifications follow the data** (NOT-10): a help request, lesson suggestion or session reminder someone has dealt with shows **Done** in the bell; opening one already dealt with says who dealt with it and when, and a removed item opens its list with a note instead of a "not found" page.
- **Lesson suggestions** (LP-15): leaders are told when a tutor suggests a change, the tutor is told the decision, and tutors have **My suggestions**.
- **Signed in on the public site** (WEB-9): **Go to dashboard** on phones, no flash of **Sign In**, and `/login` says you are already signed in.
- **Tested end to end** (OPS-3): the Playwright browser suite runs green against the demo (527 tests); **scheduled jobs** run as systemd timers (OPS-2, `sudo scripts/jobs.sh install`).

### New in 2.7.0
- **Centres edit lessons** (LP-5): supervisors and centre admins copy a platform lesson, edit its plan, write new lessons or go back to the platform version; tutors suggest changes through Approvals.
- **English practice bank** (LP-14): every English step, Foundation to Year 10, has practice questions apart from its Quick Check, used by the lesson pack and the Practice Sheet.
- **Phones and tablets** (review 3): parent and student screens fit a 390 px phone and an 820 px tablet; progress bars read properly in dark theme.
- **Confirmations, errors and empty lists** (NOT-4, NOT-5, NOT-8): "Are you sure?" in the page, error and not-found pages in the house style.

### New in 2.6.0
- **Centre admins decide refunds** (never their own request), and the **super admin sees every centre** on Fees & Invoices, Transactions, Support Tickets and the Audit Log, with a centre picker on Centre Settings and Today in the centre.
- **Forgot password** (switched on once email is set up) and a **News** card for students aged 5–13.
- **Safer seeding**: the demo seed refuses to run on a database with a real organisation. **Privacy**: Australian access and correction rights on `/privacy`; `/gdpr` removed.

### New in 2.5.0
- **Year 3 lesson plans** (LP-8): every year from 1 to 6 now has English and Mathematics plans.
- **Notifications and alerts, one pattern** (NOT-1 to NOT-3): every notification goes through one server path with an in-app link; the bell uses the house style, says "Urgent" in words and works from the keyboard; inline errors and confirmations share one look and are announced to screen readers.

### New in 2.4.0
- **More lesson plans** (LP-7, LP-9, LP-10, LP-11): Years 2, 4, 5 and 6 join Year 1; Year 3 is next.
- **The student's online lesson** (LP-3): Learn, See it, Try one, then the Quick Check, shaped for each age band; **Lesson pack to print** (LP-4) for tutors.
- **Science, Reading, Writing and STEM in the Skill Map** (CUR-12), with Australian Curriculum v9.0 codes.
- **A new public website** (WEB-1 to WEB-8): a home page for parents and children with Pip, the explainer videos, Try a question, How a session works, FAQ, and **Book a demo**; enquiries listed for the super admin.

### New in 2.3.0
- **Lesson plans for tutors** (LP-1, LP-2, LP-6): a lesson plan per Skill Map step (objective, timings, warm-up, worked examples, practice, fast finisher, support), on the Skill Map, in the planner and in the live console; every Year 1 English and Mathematics step has one.
- **Help and a first-visit tour** (GD-2, GD-3): **Help** in the account menu opens your role's guide; parents and students get a short tour on their first visit to Home (simpler for ages 5–8, with **Read to me**).
- **Fixes from the role guides** (OPS-7 to OPS-10): Skill Map and All Courses in the menu, refunds can be rejected, Level Test named the same everywhere, a second assessor can moderate, tutors can ask an assessor for a second opinion.

### New in 2.2.2
- **Security:** nodemailer 10 clears every open Dependabot alert; emails with a line break in the recipient or subject are refused.

### New in 2.2.1
- **User guides for every role** in [docs/user-guides/roles/](docs/user-guides/roles/README.md), with guided tours for parents and students.
- **Plans for what comes next**: lesson plans and paper/online lessons for Years 1–6 ([tasks/lessons/](tasks/lessons/README.md)), help and tours in the app ([tasks/guides/](tasks/guides/README.md)), operations ([tasks/ops/](tasks/ops/README.md)); a [product mind map](docs/architecture/product-mindmap.md).

### New in 2.2.0
- **Admin screens in the new design** (R2-12): a platform overview Home for the super admin, System Analytics that measure sessions, attendance and marking by centre, From Year / To Year on classes, and a course can't be published without a lesson.
- **Invitations and import** (R2-5c): people set their own password from an invitation link (7 days, single-use; a new link is the reset); Users → Import families from a CSV with a dry run first; parents are asked for photo and recording permissions on their home at first sign-in.
- **Assessor demo and consistent demo data** (R2-11, R2-13): the assessor has work, moderation and turnaround charts after a seed; the turnaround tile and the queue agree; plans in whole five minutes; `npm run seed:check`.
- **Badges that match tutoring** (R2-6): First Steps, Level Up, Caught Up, Never Give Up and Ten Sessions, awarded as the work happens (student and parent told once); one name, Mastery points, on every page; no points-derived level.
- **Ages 5–8 past Home** (R2-9): "Your tutor knows. They are coming." on a second help tap and a Help is coming card on Home; tutor-led steps without Start; sessions and lessons in the band's words (no minutes, difficulty or codes); Courses only when enrolled; a prize-shop-off page instead of a 404.
- **Tries after hand-in** (R2-8): "3 tries · answer shown" on the student's result and in the tutor's marking view; resumed exercises keep their tries; ages 5–8 can have the hint read aloud.
- **School terms** (R2-4): terms are the centre's school terms (Centre Settings → School terms, NSW dates by default); the expected Year follows the school year, not the birthday; holiday weeks show as holidays.
- **Staff in the app** (R2-5b): Users → Add staff; role changes (upward ones approved by another admin); hand over sessions and marking, then deactivate.
- **Families in the app** (R2-5a): Users → Add family (the parent), then add each child on the family's page (date of birth, school year); edit details; deactivate or reactivate anyone in a family. Deactivated people can't sign in and leave the pickers; nothing is deleted.

### New in 2.1.1
- **Skill Map:** an English and Mathematics curriculum from Foundation to Year 10, Quick Checks, Starting Point Checks on screen and help after a wrong try
- **Fixes from the second all-roles review:** students can reach the level test, overdue invoices agree everywhere, charts read right, goals can be finished, parent pages update without a reload, one date and time style and one name per figure

### New in 2.1.0
- **Every subject has level lessons:** Reading (letter sounds to inference and reliable sources), Writing (sentences to persuasive essays; the written piece is marked by the tutor, the online check covers the mechanics) and STEM projects (cup towers to a smart garden sensor), alongside English, Maths and Science: 306 lessons across ages 5–13
- **"Absent or late?":** the parent's button says what it covers; the tutor's session page shows "Late ~15 min" / "Joining online" and puts the student in the right group
- The seed's one-off demo sessions are tested never to clash; sign-in measured on the live site at about 1.2 s (150 ms latency)

### New in 2.0.0
The redesign is signed off. Since 2.0.0-beta.6, from the all-roles workflow review (`tasks/archive/workflow/`):
- **Ending a session, properly:** end it for one student or everyone; a **wrap-up** per student (what they did, Advance / Repeat / Continue suggested from score and time, a note for the family); the tutor can **reopen** within a few minutes; unfinished work **carries over** to the next booked session; Advance moves the student on and re-points the next plan
- **Session reports for families:** built from the wrap-up, reviewed by a supervisor (a centre setting), then sent in the app and by email
- **Flexible pass mark and time factor:** the organisation sets a band, a centre picks its value (down to 20 % below the organisation's standard), and a tutor can adjust it for one student (±50 %), e.g. extra time as an adjustment
- **No double bookings:** tutors and rooms can't be booked twice (single sessions, class schedules, room changes); a student clash warns
- **Parents:** a page per session, take back a reported absence, say a child will be **late or join online**, "Ask about this session", how to pay an invoice
- **Science, Reading and Writing** level lessons at every age 5–13, plus STEM projects per band; the planner says when a subject has no lessons yet
- **Marking:** one owner per item (tutor or assessor), the right rubric; first-try accuracy alongside the score
- **Faster sign-in** (one page load), centre time everywhere, and the version in the footer

### New in 2.0.0-beta.6
From a walkthrough of one live session in every role (`tasks/archive/workflow/`):
- **One time everywhere:** dates and times are the centre's, day-first, on the register, the student's session page, the console, audit log, approvals, tickets and payments (`formatInZone()`); before, the same 4:25 pm session also read 5:25 am and 10:55 am
- **Ending a session:** "End session" asks first; a finished session leads to its register and can't be started again; the student's page notices within 30 s
- **Sessions nobody started** get resolved: "It ran: take the register" or "It did not run", for the tutor and on Today in the centre; help requests left on ended sessions close themselves
- **Register and console agree:** tiles show the register's word; a student marked absent who turns up raises a warning, and changing them to Late or Present withdraws the untouched catch-up
- **"Done" means done:** a student can't finish computer practice without handing the exercise in; the planner warns when a student's subject has no lesson ready
- **Joining:** a student's Join button goes to the open video room, else the meeting link, else their own session page; never to a dead end
- Smaller fixes for tutors, parents and screen-reader users, and a [flow guide](#-how-the-application-flows) below

### New in 2.0.0-beta.5
- **Today's Sessions** for tutors (`/dashboard/tutor/my-day`): a run-sheet for each of today's sessions (plans, paper labels, reported absences and catch-ups before; register and paper after) with who's booked. The tutor Home stays the workload dashboard and shows only what's up next
- **Today in the centre** for centre admins and supervisors (`/dashboard/supervisor/today`): every session today with its tutor, room and what's outstanding
- **Sessions end on time:** a live session closes 15 minutes after its end, so Home, the sidebar and students move on (`npm run job:closeExpiredSessions`, every 5 min, plus a check in `proxy.ts`)
- **Tutor Home tiles match their pages:** To mark, Help requests and Need attention count what the Marking Queue, help inbox and My Students show

### New in 2.0.0-beta.4
- **My Students matches the tutor Home:** a tutor's students are those in their courses or booked into their sessions (`tutorStudentWhere()`), on both screens
- **Demo data is a real term:** a weekly after-school timetable for both tutors in Sydney time, 14 weeks of registers, marked lessons, parent notes and monthly fees, the next 2 weeks scheduled, and a parent account for every student (`parent.<surname>@lms.com` / `admin123`)

### New in 2.0.0-beta.3
- **Export report** on the supervisor centre overview: the selected period as a CSV (key figures, revenue where allowed, progress, tutor utilisation, marking backlog, every at-risk and unplaced student)
- **Demo logins** on by default for this pre-launch server (`DEMO_LOGINS` in `ecosystem.config.cjs`; `.env.production` can override it)
- **Sign-in rate limit** applies only to password attempts, so session checks and account switching no longer hit it
- **Security:** production credentials removed from the committed env templates, and rotated

### New in 2.0.0-beta.2
- **Parents** can report an absence from an upcoming session (the tutor is told and a catch-up is set), and have a **Sessions** page and a tutor recognition card
- **Supervisor money switch (D5):** centre admins choose whether supervisors see revenue, fees, invoices and transactions (Centre Settings → Staff access)
- **Security:** audit logs take the client IP only from the proxy-set `X-Real-IP` (`lib/request-ip.ts`); demo logins are hidden in production unless `DEMO_LOGINS=true`
- **Demo data:** one student per age band and a live session for `teacher@lms.com`

## 🆕 Phase 3: Promotion Workflow + Analytics + Export (Mar 2026)

**Completing the Assessment Engine with tutor workflows and supervisor oversight:**

- **Promotion Workflow UI**: Tutors can conduct Level Tests directly from the student assessment page — select a placement, choose a Level Test, enter answers/scores, and record the outcome (PROMOTED / LEVEL_SKIPPED / BORDERLINE / FAILED) in one page
- **CSV Export**: The Assessment Grid now has an "Export CSV" button to download filtered student×subject data (age levels, age gaps, bands, lesson counts, readiness)
- **Assessment Analytics** (`/dashboard/supervisor/assessment-analytics`): Centre-wide analytics for supervisors and admins showing KPI cards, age-band distribution bar chart, per-subject breakdown table, and 30-day activity feed
- **Demo Seed Data**: Phase 3 seeds 9 assessment age levels (Foundation–Year 8), 306 lessons (6 per level × English, Maths, Science, Reading and Writing, plus 4 STEM projects per level), 10 student placements across 4 students showing all 5 age bands, lesson completions, Level Test, and history

**New UI Pages (Phase 3):**
- `/dashboard/tutor/students/[id]/promote` — Promotion Assessment workflow
- `/dashboard/supervisor/assessment-analytics` — Centre assessment analytics

---

## 🆕 Phase 2: Adaptive Tuition Assessment Engine (Mar 2026)

**NEW — Age-Based Assessment System for Australian Tuition Centres:**

The system now includes a complete assessment age level tracking engine modelled after the Australian curriculum year system:

- **Assessment Age Levels**: Each student is placed at an `AssessmentAge` level (e.g. 7y6m = Year 2) per subject independently
- **6 tracked subjects**: English, Mathematics, Science, STEM, Reading, Writing
- **Lessons per level**: Structured curriculum with difficulty scoring and time estimates; a student is ready for the level test once every lesson of the level is mastered at the pass mark
- **Promotion Engine**: Automated Level Tests with PROMOTED / LEVEL_SKIPPED / FAILED / BORDERLINE outcomes; history fully audited
- **Assessment Grid**: Tutor overview of all students × all subjects with age-gap colour bands (Above / On Level / Slightly Below / Below / Significantly Below)
- **Session Integration**: Lesson completions can be linked to tutoring sessions via `sessionId`

**New API Endpoints (Phase 2):**
- `GET /api/v1/assessment-levels` — public, list all age levels
- `POST /api/v1/assessment-levels` — create level (CENTER_ADMIN only)
- `GET/PUT /api/v1/assessment-levels/:id` — manage individual level
- `GET /api/v1/assessment-levels/:id/lessons` — list lessons for a level
- `GET /api/v1/student-placements` — list placements (RBAC-scoped per role)
- `POST /api/v1/student-placements` — place student at a level
- `GET/PUT/DELETE /api/v1/student-placements/:id` — manage placement
- `GET/POST /api/v1/student-placements/:id/lesson-completions` — lesson progress
- `GET /api/v1/promotion-tests` — list Level Tests
- `POST /api/v1/promotion-tests` — create a Level Test
- `POST /api/v1/promotion-tests/:id/attempt` — record a Level Test attempt

**New UI Pages (Phase 2):**
- `/dashboard/tutor/assessment` — Assessment Grid (all students × all subjects)
- `/dashboard/tutor/students/[id]/assessment` — Per-student assessment detail
- `/dashboard/student/assessment` — Student's own assessment progress
- `/dashboard/parent/assessment` — Parent's view of all children's assessment progress

**New Schema Models (Phase 2):** `AssessmentAge`, `AgeAssessmentLesson`, `StudentAgeAssessment`, `AgeLessonCompletion` (with optional `sessionId`), `AgePromotionTest`, `AgePromotionAttempt`, `AgeAssessmentHistory`

---

## 🆕 Phase 1: Multi-Student Session Model (Feb 2026)

**MAJOR PIVOT in Session Architecture:**

The system has been fundamentally redesigned to support **adaptive, multi-level tutoring** where:

- **One tutor can teach multiple students on different courses/levels simultaneously**
  - Example: Class 3 student doing English at Class 1 level, Class 7 doing Math at Class 4 level, Class 9 doing Science at Class 7 level - all in the same session with the same tutor
- **Individual content delivery**: Each student receives personalized exercises and assessments based on their assessed level
- **Flexible session modes**: Tutors choose between video (Teams/Zoom) or physical classroom sessions
- **Enhanced supervisor role**: Supervisors can now act as tutors AND assessors
- **Assessment tracking**: Digital lesson completion with answers, or physical paper uploads by student ID

This reflects the real-world tutoring model where students are grouped by time slot, not by course or level.

**Key Technical Changes:**
- New `StudentSessionEnrollment` model tracks each student's specific content in a session
- Sessions no longer tied to a single lesson/course
- Enhanced RBAC permissions for assessment and session management
- Comprehensive session management APIs (see `docs/api-reference/session-management-api.md`)

## 🧭 How the application flows

Diagrams of the main paths, as built in `2.0.0-beta.6` (2.0.0 adds the wrap-up, reports and reopening described above). Screens and rules are named so each box can be found in the code.

### Who lands where

```mermaid
flowchart LR
  L["/login"] --> D{"role"}
  D -->|STUDENT| S["/dashboard/student<br/>Home by age band: 5–8, 9–13, 14+"]
  D -->|TEACHER| T["/dashboard/tutor<br/>Home: workload tiles, Up next"]
  D -->|ASSESSOR| A["/dashboard/assessor<br/>Marking queue"]
  D -->|PARENT| P["/dashboard/parent<br/>Overview for the selected child"]
  D -->|"CENTER_SUPERVISOR · CENTER_ADMIN · FINANCE_ADMIN"| C["/dashboard/supervisor<br/>Centre overview"]
  D -->|SUPER_ADMIN| G["/dashboard<br/>All centres"]
  T --> T1["Today's Sessions<br/>/dashboard/tutor/my-day"]
  T --> T2["Plan Session<br/>/dashboard/tutor/planner"]
  T --> T3["Marking Queue · Help Requests · My Students · Catch-ups"]
  S --> S1["My Sessions → my session page"]
  S --> S2["Ask for help · Homework · Catch-ups · My levels"]
  P --> P1["Sessions (Absent or late?) · Year levels · Payments · Tickets · Permissions"]
  C --> C1["Today in the centre<br/>/dashboard/supervisor/today"]
  C --> C2["Fees · Approvals · Audit log · Help inbox · Assessment analytics"]
```

Every role is held to its own centre; the centre comes from the sign-in, never from the request. Opening another role's URL sends you back to your own Home.

### The life of a session

```mermaid
stateDiagram-v2
  [*] --> SCHEDULED: tutor plans it (Planner) or the timetable creates it
  SCHEDULED --> LIVE: tutor presses Start session
  SCHEDULED --> CANCELLED: tutor or centre cancels
  SCHEDULED --> NeverStarted: its time passes and nobody pressed Start
  NeverStarted --> COMPLETED: "It ran: take the register"
  NeverStarted --> CANCELLED: "It did not run"
  LIVE --> COMPLETED: tutor ends it ("End for everyone?")
  LIVE --> COMPLETED: end + 15 min passes (proxy.ts, job closeExpiredSessions)
  LIVE --> CANCELLED: tutor cancels
  COMPLETED --> [*]
  CANCELLED --> [*]
  note right of NeverStarted
    Not a stored status: SCHEDULED and past its end
    (neverStarted in lib/tutoring/run-sheet.ts).
    Shown on Today's Sessions and Today in the centre.
  end note
  note right of COMPLETED
    Open help requests are closed.
    Next: register, paper to mark.
    Wrap-up, reopen and the session report are WF-3.
  end note
```

### One live session, three screens

```mermaid
sequenceDiagram
  autonumber
  actor Tutor
  participant App as AetherLearn
  actor Student
  actor Parent
  Tutor->>App: Plan Session (students, time, room and/or meeting link)
  App-->>Tutor: A plan per student: computer · with tutor · written, one-to-one times staggered
  App-->>Student: Home shows today's plan
  Parent->>App: Absent or late? (optional, before the start: absent, late or joining online)
  App-->>Tutor: Run-sheet: "reported absent", catch-up set
  Tutor->>App: Start session (SCHEDULED → LIVE)
  Student->>App: Open my session, Start practice
  App-->>Tutor: Console tile: Working · minutes on item (refresh 15 s)
  Student->>App: Ask for help ("I'm stuck")
  App-->>Tutor: Needs you now
  Tutor->>App: On my way · reply · Helped · star ("Kept trying")
  App-->>Student: "Your tutor says…" · star
  Student->>App: Hand in the exercise
  App-->>Tutor: Plan item done, work record updated
  Tutor->>App: Register (Present · Late · Absent · Excused)
  App-->>Parent: Sessions: Attended / Absent
  Tutor->>App: End session → "End for everyone?" → Yes
  App-->>Student: "This session has finished" (within 30 s)
  App-->>Tutor: Banner: take the register; marking queue
```

### Absence, register and catch-up

```mermaid
flowchart TD
  A["Parent: Absent or late? → Absent<br/>(before the session starts)"] --> R["AttendanceRecord = ABSENT"]
  B["Tutor: register, Absent"] --> R
  R --> E["ensureCatchUpForAbsence()<br/>one package per absence<br/>due = session start + 7 days"]
  E --> CU["Catch-up: PENDING"]
  CU --> ST["Student: Catch-ups → does the work"]
  ST --> DONE["COMPLETED<br/>the missed week counts again"]
  CU -->|"7 days pass"| OV["OVERDUE (job updateOverdueCatchups)"]
  R -->|"student turns up: console warns<br/>'marked absent but working'"| FIX["Tutor changes the register<br/>to Late or Present"]
  FIX --> W["withdrawCatchUpForAttendance()<br/>removed only while PENDING, audited"]
```

### Work to mark

```mermaid
flowchart LR
  X["Exercise handed in<br/>(auto-marked)"] --> Q
  PW["Paper photographed<br/>(student or tutor)"] --> Q
  HW["Homework submitted"] --> Q
  PT["Level Test"] --> Q
  Q["Marking queue<br/>tutor: /dashboard/tutor/marking<br/>assessor: /dashboard/assessor"] --> M["Mark: score, rubric by subject, feedback<br/>draft → released once (WorkMark)"]
  M -->|"needs revision"| X
  M --> F["Student and parent see the feedback"]
  M -->|"second marker"| MOD["Moderation"]
  M --> LV["Lessons mastered at the level → ready for the level test → promotion"]
```

### A request through the stack

```mermaid
flowchart LR
  U["Browser"] --> CF["CloudFlare (TLS, CDN)"] --> TN["CloudFlare Tunnel"] --> NG["Nginx<br/>rate limits: sign-in 20/min, API 100/min"]
  NG --> PX["proxy.ts<br/>HTTPS, security headers,<br/>close expired sessions + their help requests (1/min)"]
  PX --> RSC["Next.js server page or route handler<br/>auth() → role and centre from the session"]
  RSC --> LIB["lib/* rules<br/>rbac · tenancy · tutoring · marking · finance"]
  LIB --> PR["Prisma 7 (pg adapter)"] --> DB[("PostgreSQL 18")]
  LIB --> AU["Audit log<br/>(create, update, delete, approve)"]
  CR["cron: escalateTickets · generateCatchups ·<br/>updateOverdueCatchups · closeExpiredSessions"] --> LIB
```

**Times and dates**: every screen shows the centre's time (`Center.timezone`) through `formatInZone()` in `lib/academic/timezone.ts`, day-first; never the server's zone or the device's.

## 🌟 Key Features

### Multi-Tenancy Support
- Support for multiple centers or "tenants" under one instance
- Isolated data and management per center
- Cross-center administration for super admins
- Centre-scoped data isolation with security helpers

### Role-Based Access Control (RBAC)
- **7-tier role hierarchy** with granular permissions
- **Super Admin**: Full system access across all centers
- **Center Admin**: Administrative control within their center
- **Center Supervisor**: Supervisory access + **NOW** full tutor & assessor capabilities ⭐NEW
- **Finance Admin**: Financial management and billing
- **Teacher/Tutor**: Course creation, multi-student session management, and assessment
- **Parent**: View children's progress and information
- **Student**: Course enrollment and learning activities
- Permission-based authorization (75+ permissions across domains) ⭐UPDATED

### 🎨 User Dashboards ⭐NEW
- **Collapsible Sections**: Reduce information overload with expandable/collapsible dashboard sections
  - Smooth animations and transitions
  - User preferences saved via localStorage
  - Smart defaults (critical sections expanded, supplementary collapsed)
  - Keyboard navigation and accessibility support
- **Quick Action Cards**: Task-oriented navigation with role-specific action cards
  - 6 customized actions per role
  - Dynamic badges showing live counts (pending tasks, student count, etc.)
  - Visual icons for quick identification
  - Direct links to common workflows
- **Role-Specific Dashboards**:
  - **Student**: Learning progress, upcoming sessions, assignments, gamification stats
  - **Tutor**: Session planning, marking queue, student analytics, my courses
  - **Supervisor**: Financial metrics, performance analytics, attendance trends, tutor management
  - **Admin**: User management, course oversight, system analytics
- **Hybrid Architecture**: Server-side data fetching with client-side interactivity
- **Mobile Responsive**: Optimized for all screen sizes with touch-friendly interactions

### 📚 Academic Domain
- **Multi-Level Adaptive Sessions** ⭐NEW: One tutor, multiple students, different courses/levels simultaneously
- **Session Planner** ⭐NEW: Calendar-based planning interface with multi-step wizard
  - Week calendar view with visual session cards
  - Student selection with performance context
  - AI-recommended exercise assignment
  - Automated homework creation
  - Quick stats and planning tips
- **Course Management**: Hierarchical structure (Course → Module → Lesson → Content)
- **Class Cohorts**: Group-based learning with capacity management
- **Live Sessions**: Flexible video (Teams/Zoom) or physical classroom options
- **Student Session Enrollments**: Personalized content per student within shared sessions
- **Attendance Management**: Real-time tracking (PRESENT, LATE, ABSENT, EXCUSED)
- **Assessment System** ⭐NEW: Digital assessments and physical paper uploads
- **Catch-Up Packages**: Automated generation for missed sessions
- **Academic Profiles**: Reading age, numeracy age, comprehension tracking
- **Progress Tracking**: Detailed student progress and completion metrics
- **Content Types**: Documents, Videos, SCORM, xAPI, Embedded content, Quizzes

### 🎫 Operations Domain
- **Ticketing System**: IT, Inventory, Complaints, Maintenance, General
- **SLA Management**: Configurable response and resolution times
- **Priority Levels**: LOW, MEDIUM, HIGH, URGENT
- **Ticket Workflow**: OPEN → IN_PROGRESS → RESOLVED → CLOSED
- **Escalation**: Automatic escalation on SLA breach
- **Comments & Attachments**: Internal notes and public updates

### 💰 Finance Domain
- **Fee Plans**: WEEKLY, MONTHLY, TERM, ANNUAL billing
- **Student Accounts**: Balance tracking and account management
- **Invoicing**: Multi-line invoices with automatic calculations
- **Payment Processing**: CASH, CHECK, CARD, BANK_TRANSFER
- **Refund Management**: Request and approval workflow
- **Financial Reports**: Revenue, expenses, profit tracking
- **Payment Status**: PAID, PARTIAL, OVERDUE, CANCELLED

### 🔒 Governance Domain
- **Audit Logging**: Immutable audit trail for all privileged actions
- **Approval Workflows**: REFUND, FEE_WAIVER, TUTOR_OVERRIDE, PAYROLL_EXCEPTION
- **Security Helpers**: Audit, RBAC, Multi-tenancy enforcement
- **Compliance**: Complete action history for regulatory requirements
- **Access Control**: Fine-grained permission system

### 🎮 Gamification
- **XP & Levels**: Point-based progression system
- **Badges**: COMPLETION, STREAK, MASTERY, PARTICIPATION, SPECIAL
- **Achievements**: Category-based milestones
- **Activity Streaks**: Consecutive day tracking

### User Management
- Families added in the app (Users → Add family → add students), edited and deactivated by a centre admin or supervisor; every change audited
- Streamlined user onboarding
- Role assignment and permissions
- User profiles with academic metrics
- Parent-student relationship management
- Progress tracking across all activities

### Analytics & Reporting
- Course completion tracking
- Student progress monitoring
- Engagement analytics
- Financial reporting
- Center-wide reporting
- Audit trail analytics

## 🚀 Getting Started

### Prerequisites

- Node.js 18+ and npm
- PostgreSQL database
- Git

### Installation

1. Clone the repository:
```bash
git clone https://github.com/gagneet/learning-management-system.git
cd learning-management-system
```

2. Install dependencies:
```bash
npm install
```

3. Set up environment variables:
```bash
cp .env.example .env
```

Edit `.env` and configure your database connection:
```env
DATABASE_URL="postgresql://user:password@localhost:5432/lms_db?schema=public"
NEXTAUTH_URL="http://localhost:3000"
NEXTAUTH_SECRET="your-secret-key-change-this-in-production"
# Optional: DEMO_LOGINS=true|false (demo buttons on /login; default on in development, off in production)
# Optional: CLIENT_IP_HEADER=x-real-ip (the header your proxy sets with the client IP)
```

4. Generate the Prisma client and apply the migrations:
```bash
npm run db:generate
npm run db:migrate:deploy
```

5. Seed the database with sample data:
```bash
npm run db:seed
```

6. Start the development server:
```bash
npm run dev
```

7. Open [http://localhost:3000](http://localhost:3000) in your browser

### Demo Credentials

After seeding the database, you'll have **comprehensive Phase 1 test data** including:
- 3 months of historical data across all domains
- 3 active class cohorts with 8 student memberships
- 8 tickets across all types and statuses
- 8 invoices with various payment statuses
- 2 pending approval requests
- 12 audit events for compliance testing

You can log in with these credentials:

**Administrators:**
- **Super Admin**: admin@lms.com / admin123
- **Center Admin (Centre Head)**: centeradmin@lms.com / admin123
- **Supervisor**: supervisor@lms.com / admin123
- **Finance Admin**: finance@lms.com / admin123

**Teachers:**
- **Teacher 1 (Programming)**: teacher@lms.com / teacher123
- **Teacher 2 (Mathematics)**: teacher2@lms.com / teacher123

**Parents:**
- **Parent 1 (2 children)**: parent1@lms.com / admin123
- **Parent 2 (1 child)**: parent2@lms.com / admin123 (the age-band students have their own: parent.chen@, parent.okafor@, parent.robinson@lms.com / admin123)
- **Parent 3 (1 child)**: parent3@lms.com / admin123

**Students:**
- **Student 1 - Jane (High performer)**: student@lms.com / student123
- **Student 2 - Alex (Average)**: student2@lms.com / student123
- **Student 3 - Michael (Needs attention)**: student3@lms.com / student123
- **Student 4 - Sophia (New student)**: student4@lms.com / student123
- **Age bands** (birth dates relative to the seed date): student.young@lms.com (5–8), student.middle@lms.com (9–13), student.teen@lms.com (14+) / student123
- **Assessor**: assessor@lms.com / admin123
- Demo buttons on /login show only when `DEMO_LOGINS` allows (default: development yes, production no).

## 📁 Project Structure

```
learning-management-system/
├── app/                      # Next.js app directory
│   ├── api/                  # API routes
│   │   ├── auth/            # Authentication endpoints
│   │   ├── users/           # User management APIs
│   │   └── courses/         # Course management APIs
│   ├── dashboard/           # User dashboard
│   ├── login/               # Login page
│   ├── admin/               # Admin pages
│   ├── courses/             # Course pages
│   ├── layout.tsx           # Root layout
│   ├── page.tsx             # Home page
│   └── globals.css          # Global styles
├── lib/                     # Utility libraries
│   ├── prisma.ts           # Prisma client
│   └── auth.ts             # NextAuth configuration
├── prisma/                  # Database schema and migrations
│   ├── schema.prisma       # Prisma schema
│   └── seed.ts             # Database seeding script
├── types/                   # TypeScript type definitions
└── public/                  # Static files
```

## 🗄️ Database Schema

### Core Models

- **Center**: Multi-tenant organization units
- **User**: System users with 7-tier role-based permissions
- **Course**: Learning courses with hierarchical structure
- **Module**: Course modules (sections)
- **Lesson**: Individual lessons within modules
- **Content**: Learning materials (videos, documents, SCORM, etc.)
- **Enrollment**: Student course enrollments
- **Progress**: Lesson completion tracking

### Phase 1 Models

**Academic Domain (8 models)**
- **ClassCohort**: Group-based classes with capacity management
- **ClassMembership**: Student enrollment in classes
- **Session**: Live sessions (Teams/Zoom) with recordings
- **SessionAttendance**: Legacy attendance tracking
- **AttendanceRecord**: Enhanced attendance with status
- **CatchUpPackage**: Automated catch-up for missed sessions
- **AcademicProfile**: Student academic metrics
- **GamificationProfile**: XP, levels, badges, achievements

**Operations Domain (4 models)**
- **Ticket**: Support tickets with SLA tracking
- **TicketComment**: Ticket discussions (internal/public)
- **TicketAttachment**: File attachments
- **SLAConfig**: Service level agreements by type/priority

**Finance Domain (7 models)**
- **FeePlan**: Billing plans (WEEKLY, MONTHLY, TERM, ANNUAL)
- **StudentAccount**: Student financial accounts
- **Invoice**: Multi-line invoices with calculations
- **InvoiceLine**: Invoice line items
- **Payment**: Payment records (CASH, CHECK, CARD, etc.)
- **Refund**: Refund requests and approvals

**Governance Domain (2 models)**
- **AuditEvent**: Immutable audit logs for compliance
- **ApprovalRequest**: Approval workflows (REFUND, FEE_WAIVER, etc.)

**Total: 30+ models with 25+ indexes for optimal performance**

## 🔒 Security

- **Password Security**: Hashed with bcrypt (10 salt rounds)
- **Authentication**: NextAuth.js v5 with credentials provider
- **Authorization**: 72+ granular permissions across 7 roles
- **Multi-Tenancy**: Enforced data isolation per center
- **Audit Logging**: Immutable audit trail for all privileged operations
- **Security Helpers**: Three critical modules enforce governance
  - `lib/audit.ts` - Audit logging for compliance
  - `lib/rbac.ts` - Permission-based authorization
  - `lib/tenancy.ts` - Multi-tenancy enforcement
- **CRITICAL**: centreId comes from session only, never from request body
- **Client IP**: audit logs use `clientIp(request)` from `lib/request-ip.ts` (proxy-set `X-Real-IP`); `X-Forwarded-For` is never read
- **Demo logins**: shown on `/login` only when `DEMO_LOGINS` allows (hidden in production by default)

## 🛠️ Technology Stack

- **Frontend**: Next.js 16, React 19, TypeScript 6 (strict)
- **Backend**: Next.js API Routes
- **Database**: PostgreSQL 18 with Prisma 7 (`@prisma/adapter-pg` driver adapter)
- **Authentication**: NextAuth.js v5
- **Styling**: Tailwind CSS v3 with the AetherLearn design tokens (`lib/design/tokens.ts`)
- **Testing**: Vitest (unit/API) and Playwright (E2E)

## 📝 Available Scripts

- `npm run dev` - Start development server
- `npm run build` - Build for production
- `npm start` - Start production server
- `npm run lint` - Run ESLint
- `npm run db:generate` - Generate Prisma client
- `npm run db:migrate:dev` - Create a migration during development
- `npm run db:migrate:deploy` - Apply committed migrations
- `npm run db:seed` - Seed database with sample data
- `npx vitest run` - Unit and API tests
- `npm test` - Playwright E2E tests (needs a seeded database)

## 🚀 Production Deployment

The LMS application is deployed to production at **https://lms.gagneet.com**.

### Quick Deployment

For regular updates to production:

```bash
./scripts/build-and-deploy.sh
```

This automated script handles:
- Prerequisites validation
- Automated backups
- Dependency installation
- Database migrations
- Application build
- PM2 restart
- Health verification
- Automatic rollback on failure

### Deployment Scripts

- **`./scripts/database-setup.sh`** - Initial database setup
- **`./scripts/generate-env-production.sh`** - Generate production environment file
- **`./scripts/build-and-deploy.sh`** - Automated deployment
- **`./scripts/rollback.sh`** - Rollback to previous backup
- **`./scripts/health-check.sh`** - Health monitoring
- **`./scripts/configure-cloudflare-tunnel.sh`** - CloudFlare tunnel configuration

### Rollback

If a deployment fails or issues are discovered:

```bash
# List available backups
./scripts/rollback.sh

# Rollback to latest backup
./scripts/rollback.sh latest

# Rollback to specific backup
./scripts/rollback.sh backup-20260210-120000
```

### Health Check

Monitor application health:

```bash
# Quick health check
./scripts/health-check.sh

# Detailed health check with verbose output
./scripts/health-check.sh --verbose

# Check from public URL
./scripts/health-check.sh --url https://lms.gagneet.com/api/health
```

### Complete Documentation

For comprehensive production deployment documentation, including:
- Architecture overview
- Initial setup instructions
- Configuration details
- Monitoring and maintenance
- Troubleshooting guide
- Security considerations

See: **[Production Deployment Guide](docs/deployment-operations/deployment-production.md)**

## Documentation

All project documentation is organized under the `docs/` directory:

| Document | Description |
|----------|-------------|
| [API Documentation](docs/api-reference/api.md) | REST API endpoints, request/response formats |
| [Features](docs/architecture/features.md) | Complete feature inventory |
| [Deployment Guide](docs/deployment-operations/deployment.md) | Local, Vercel, and Docker deployment |
| [Production Deployment](docs/deployment-operations/deployment-production.md) | Full production setup guide |
| [Deployment Quick Start](docs/deployment-operations/deployment-quickstart.md) | Quick setup reference |
| [Deployment Status](docs/deployment-operations/deployment-status.md) | Current production status |
| [Deployment Notes](docs/deployment-operations/deployment-notes.md) | Tailwind CSS/build notes |
| [CloudFlare Tunnel Setup](docs/deployment-operations/cloudflare-tunnel-setup.md) | Tunnel configuration |
| [CloudFlare Dashboard](docs/deployment-operations/cloudflare-dashboard-setup.md) | Dashboard hostname setup |
| [Troubleshooting](docs/troubleshooting/troubleshooting.md) | Common issues and solutions |
| [Implementation Summary](docs/deployment-operations/implementation-summary.md) | Deployment implementation details |
| [Business Analysis](docs/business/business-technical-analysis.md) | Business vision and architecture |
| [Technical Implementation](docs/architecture/technical-implementation.md) | Technical specs and wireframes |
| [Quick Reference](docs/user-guides/quickstart.md) | Common operations cheat sheet |
| [Documentation Index](docs/INDEX.md) | Every document, by area |
| [FeatureTrace maps](docs/featuretrace/FEATURETRACE_INDEX.md) | Per-feature flowcharts, mind maps and tours (`repolens featuretrace`) |
| [Generated tech docs](docs/tech/generated/index.md) | OpenAPI, schema, architecture and feature-group maps (`repolens docs generate`) |
| [Repository rules](docs/repolens/README.md) | Function lens, one concept one owner, generated artefacts |
| [Changelog](CHANGELOG.md) | Release history, one entry per tag |

### Production Architecture

```
Internet → CloudFlare (SSL/CDN) → CloudFlare Tunnel → Nginx → LMS App (PM2) → PostgreSQL
```

- **Application**: Next.js on port 3001 (PM2 cluster mode)
- **Web Server**: Nginx on ports 80/443
- **Database**: PostgreSQL on port 5432
- **SSL/CDN**: CloudFlare with Origin Certificate
- **Process Manager**: PM2 with auto-restart and clustering

## 🤝 Contributing

Contributions are welcome! Please feel free to submit a Pull Request.

## 📄 License

This project is licensed under the ISC License - see the LICENSE file for details.

## 🙏 Acknowledgments

Built for comprehensive school learning management from Primary School to Senior School and beyond!
