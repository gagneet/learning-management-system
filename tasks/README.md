# Tasks

One folder per feature. Each slice file is one PR: goal, scope, acceptance criteria, and a test list
(negative / positive / edge) written before the code. Research behind each feature lives in `docs/research/`.
Finished slices move to [archive/](archive/README.md). Statuses checked against the code on 2026-12-10.

## Active

| Folder | Feature | Status | Research |
|---|---|---|---|
| [audit](audit/README.md) | Audit of 2.8.0: security, performance, WCAG 2.2 AA, simplification; slices in priority order | C-H1 fixed (2.8.1); all P0 and 7 P1 slices done (2.9.0); the rest todo | `audit/reports/` |
| [DECISIONS-2026-12-10](DECISIONS-2026-12-10.md) | The open decisions settled from research and the code | Settled; built in 2.6.0 and 2.7.0 except OPS-14 part 2 | |
| [website](website/README.md) | WEB-1 to WEB-11: public site for parents and children, Book a demo form stored as enquiries, try a question, explainer videos, SEO; signed-in visitors, screenshots, example report | WEB-1 to WEB-8 done (2.4.0), WEB-9 done (2.8.0); WEB-10, WEB-11 todo | |
| [lessons](lessons/README.md) | LP-1 to LP-16: lesson plans, online lessons and paper packs for Years 1–6 (English, Mathematics, then STEM, Science, Reading, Writing); centres copy and edit | LP-1 to LP-11, LP-14, LP-15 done (2.3.0 to 2.8.0); LP-12, LP-13, LP-16 todo; decisions settled | `docs/curriculum/README.md` |
| [guides](guides/README.md) | GD-1 to GD-5: role guides, help in the app, guided tour for parents and students, screenshots, explainer videos | GD-1, GD-2, GD-3, GD-5 done (2.2.1 to 2.4.0); GD-4 (screenshots) todo, with OPS-3 and WEB-10 | |
| [notifications](notifications/README.md) | NOT-1 to NOT-11: one pattern for notifications, alerts, inline messages, confirmations, error pages and email | NOT-1 to NOT-6 and NOT-8 to NOT-10 done (2.5.0 to 2.8.0; NOT-9 = LP-15); NOT-7 waits for email (OPS-4) | |
| [ops](ops/README.md) | OPS-1 to OPS-20: nodemailer, cron, E2E, email, review 3, guide-gap fixes, forgot password, super-admin scope, refunds, demo data apart | OPS-1, OPS-3, OPS-6 to OPS-13, OPS-14 part 1 and OPS-15 to OPS-19 done; OPS-2 built (owner installs the timers); OPS-4, OPS-14 part 2 and OPS-20 at the move to production; OPS-5 todo | |
| [curriculum](curriculum/README.md) | CUR-1 to CUR-15: Skill Map and tutor instruments | Done except CUR-13b (centre-authored steps); CUR-12 done (2.4.0); CUR-14 moved to lessons | `docs/curriculum/README.md` |
| [gamification](gamification/README.md) | GAM-3 to GAM-6 | GAM-3, GAM-4, GAM-5 partly done; GAM-6 todo | `docs/research/gamification-young-learners.md` |
| [scheduling](scheduling/) | SCH-1 to SCH-6: staff availability (online/physical), templates, session generation | Todo (not started) | `docs/research/staff-scheduling-and-pay.md` |
| [staff-pay](staff-pay/) | PAY-1 to PAY-7: staff positions, rate cards, pay lines, approval/export, cost metrics dashboard | Todo (not started) | `docs/research/staff-scheduling-and-pay.md` |

Gaps found while writing the role guides are listed in [OPS-5](ops/OPS-5-review-3.md).

Suggested order: OPS-1 (2.2.2) → OPS-2 → LP-1, LP-2, LP-6 → OPS-3 → GD-2, GD-3 → the rest of lessons → GD-4, GD-5 → OPS-5.
Small leftovers from done slices: a student-login check sitting (CUR-9), QR
scan to file a paper upload (CUR-11), mobile path (`docs/research/mobile-app-options.md`).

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
