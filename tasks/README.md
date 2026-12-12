# Tasks

One folder per feature. Each slice file is one PR: goal, scope, acceptance criteria, and a test list
(negative / positive / edge) written before the code. Research behind each feature lives in `docs/research/`.
Finished slices move to [archive/](archive/README.md).

## Active

Only open slices are listed; finished slice files are in [archive/](archive/README.md). Statuses checked against the code on 2026-12-12 (2.13.0).

| Folder | Feature | Open | Research |
|---|---|---|---|
| [website](website/README.md) | Public site | WEB-10 (screenshots, with GD-4), WEB-11 (example session report). WEB-1 to WEB-9 done; the site speaks for our own centres, other centres at `/for-centres` (2.13.0) | |
| [site](site/for-centres-agreement-outline.md) | Agreement for other centres | Topics outline for the owner's lawyer; nothing published | |
| [lessons](lessons/README.md) | Lesson plans, online lessons and paper packs | LP-12 (STEM, Science), LP-13, LP-16 (English check papers) | `docs/curriculum/README.md` |
| [guides](guides/README.md) | Role guides, help, tour, videos | GD-4 (screenshots, with WEB-10) | |
| [notifications](notifications/README.md) | One pattern for notifications and messages | NOT-7 (email through `notify()`), after OPS-4 | |
| [ops](ops/README.md) | Operations | OPS-2 built (owner installs the timers); OPS-4 (email), OPS-14 part 2, OPS-20 and AUD-security-8 at the move to production; OPS-5 (review 3 leftovers) | |
| [curriculum](curriculum/README.md) | Skill Map and tutor instruments | CUR-13b (centre-authored steps) | `docs/curriculum/README.md` |
| [gamification](gamification/README.md) | Rewards | GAM-3, GAM-4, GAM-5 partly done; GAM-6 todo | `docs/research/gamification-young-learners.md` |
| [scheduling](scheduling/) | SCH-1 to SCH-6: staff availability, templates, session generation | Not started | `docs/research/staff-scheduling-and-pay.md` |
| [staff-pay](staff-pay/) | PAY-1 to PAY-7: positions, rate cards, pay lines, approval and export, cost dashboard | Not started | `docs/research/staff-scheduling-and-pay.md` |

Small leftovers from done slices: a student-login check sitting (CUR-9), QR scan to file a paper upload (CUR-11),
mobile path (`docs/research/mobile-app-options.md`).

## Open operational items

See [ops/](ops/README.md) (OPS-2 is the scheduled jobs, `sudo scripts/jobs.sh install`; OPS-4 the email account).

## Archived (done)

| Folder | Feature | PRs |
|---|---|---|
| [archive/tutoring-core](archive/tutoring-core/TASKS.md) | Tutoring core TC-0 to TC-10 | #51, #53, #55–#59 |
| [archive/ux](archive/ux/README.md) | UX-1 to UX-8: cards, lists, help requests, touch, young band, dead ends | #69, #74–#81 |
| [archive/today](archive/today/README.md) | TODAY-1 to TODAY-3: Home tiles, Today's Sessions / Today in the centre, session expiry | #99, #100 |
| [archive/gamification](archive/gamification/) | GAM-1 (done), GAM-2 (superseded by mastery-only XP), the old next-session prompt | #63, #90 |
| [archive/workflow](archive/workflow/README.md) | WF-1 to WF-14: the all-roles live-session walkthrough of 2026-12-08 (WF-9 left as is by decision) | 2.0.0-beta.6 to 2.1.0 |
| [archive/review2](archive/review2/README.md) | R2-1 to R2-14: the second all-roles review of 2026-12-09 | #129–#144 (2.1.1, 2.2.0) |
| [archive/review3](archive/review3/mobile.md) | Review 3: parent and student screens on phones and tablets | #206–#208 (2.7.0) |
| [archive/audit](archive/audit/README.md) | Audit of 2.8.0: every slice done except AUD-security-8 (at go-live, listed under ops) | #218–#273, #276 (2.8.1 to 2.13.0) |
| [archive/DECISIONS-2026-12-10](archive/DECISIONS-2026-12-10.md) | Decisions settled on 2026-12-10 | Built in 2.6.0 and 2.7.0 (OPS-14 part 2 at production) |
| Finished slices of active features | [website](archive/website/) WEB-1 to WEB-9, [lessons](archive/lessons/) LP-1 to LP-11, LP-14, LP-15, [guides](archive/guides/) GD-2, GD-3, GD-5, [notifications](archive/notifications/) all but NOT-7, [ops](archive/ops/) OPS-1, OPS-3, OPS-7 to OPS-13, OPS-15 to OPS-19, [curriculum](archive/curriculum/) CUR-12 | archived 2026-12-12 |
