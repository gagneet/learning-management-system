# Review 2: every role, every page, forms and charts (2026-12-09)

Source: a second walkthrough of https://lms.gagneet.com (v2.0.0, freshly seeded) on 2026-12-09 with the demo accounts, in two
browsers: Mia Chen (5–8), Leo Okafor (9–13) and Ava Robinson (14+) as students; Robert Johnson as parent; David Martinez as
supervisor; the super admin; Asha Patel as assessor. Every page each role can reach was fetched and scanned (status, heading,
"Invalid Date / NaN / undefined / null", month-first dates); the main forms were submitted; each chart's numbers were read
against its own data table and its rendering checked at a 1140 px wide window. Claims about rules were then checked in the code.
The tutor role was covered on 2026-12-08 (`tasks/workflow/`) and not repeated.

Nothing was changed in the code. Each slice below is one PR, in the usual format (goal, seen, scope, acceptance, tests).

## Confirmed working

| Area | What was done | Result |
|---|---|---|
| Sign-in, all nine demo accounts | Demo button, Sign In | Lands on the role's Home |
| Role walls | Every linked page fetched for each role; other roles' URLs tried | No 500s, no broken headings, no "Invalid Date / NaN / undefined"; other roles' pages redirect home |
| Centre time | Same sessions read as parent, student, supervisor, admin | One time everywhere; no month-first dates left |
| Student 5–8 (Mia) | Home plan → live session → 4-question exercise (wrong, non-number, right) → handed in → help request | Works; plan moved on to "with the tutor"; second help request refused with a message |
| Student 9–13 (Leo) | Home, sessions, levels, catch-ups, awards, goals, courses | All render; live plan shows 1 of 3 done |
| Student 14+ (Ava) | Home, levels, awards, profile; set a goal | Goal saved (see R2-7 for what is missing) |
| Parent | Overview, sessions, session detail, levels, invoices, permissions; "Will be late" then take back; "Ask about this session" | Late notice saved and taken back; question became a ticket assigned to the session's tutor, in centre time |
| Supervisor | Overview (week / term / year), Today in the centre, analytics, KPIs, risk, class assessment, fees, payments, approvals, audit, help inbox, reports, settings | All render; settings refuse out-of-range values |
| Admin | Users, analytics, classes (list, create, edit, schedule), courses, levels and lessons, settings, login logs | All render |
| Assessor | Queue, promotion tests, moderation, rubrics, turnaround | All render, all empty (R2-11) |

## Slices

| Slice | What | Kind | Priority | Status |
|---|---|---|---|---|
| [R2-1](R2-1-promotion-unreachable.md) | No student can reach a level test: 25 lessons required, 6 exist; "mastered" ignores the pass mark | Logic | P1 | Done (2.1.1) |
| [R2-2](R2-2-charts.md) | Charts: fractional ticks on counts, clipped labels, "+13100%", overlaps at 1140 px | Bug | P2 | Done (2.1.1) |
| [R2-3](R2-3-invoices-overdue.md) | Nothing marks an invoice Overdue; tile says 3, ageing chart says 4; receipt larger than "paid so far" | Logic | P1 | Done (2.1.1) |
| [R2-4](R2-4-school-terms.md) | "Term" is a calendar quarter; age-expected year changes on the birthday | Enhancement | P2 | Done (2.2.0) |
| [R2-5](R2-5-people-management.md) | Nobody can be added, edited or deactivated in the app | Enhancement | P1 | Done (2.2.0) |
| [R2-6](R2-6-rewards-consistency.md) | Badges are about courses and nobody has one; Level 1 with 2,900 XP; points don't match the rules shown | Logic | P2 | Done (2.2.0) |
| [R2-7](R2-7-student-goals.md) | A 14+ student can set a goal but not tick it off, edit or delete it; past dates accepted | Bug | P2 | Done (2.1.1) |
| [R2-8](R2-8-exercise-feedback.md) | Same feedback on every wrong try; a word typed into a number box is "wrong" | Enhancement | P2 | Done (2.1.1 + 2.2.0) |
| [R2-9](R2-9-young-band.md) | 5–8 band: what still reads like the older screens | Enhancement | P2 | Done (2.2.0) |
| [R2-10](R2-10-parent-polish.md) | Parent: stale row after "Take back", live session "Not marked", nav cut off | Bug | P3 | Done (2.1.1) |
| [R2-11](R2-11-assessor-demo.md) | Assessor has nothing to mark and four empty charts | Seed / logic | P2 | Done (2.2.0) |
| [R2-12](R2-12-admin-screens.md) | Admin: old-design pages, class wording, analytics that measure courses | Enhancement | P3 | Done (2.2.0) |
| [R2-13](R2-13-demo-content.md) | Demo content that contradicts itself | Seed | P3 | Done (2.2.0) |
| [R2-14](R2-14-consistency.md) | One time format, one name per figure, polling after sign-out | Polish | P3 | Done (2.1.1) |

Suggested order: R2-1 → R2-3 → R2-5 → R2-2 → R2-7 → R2-6 → R2-11 → R2-8 → R2-4 → R2-9 → the P3s.

## Not covered

Finance Admin and Centre Admin (no demo button; typing a password on the live site is outside what this review could do); the
tutor role (reviewed 2026-12-08); the in-built video call; phone and tablet widths (one desktop width, 1140 px, was used);
dark and gray themes; email delivery of session reports; Playwright E2E.

## Data left on the demo server

- Mia Chen: one exercise handed in (10/10) in the live session "Maths & English — Room 2", one help request ("I can't read the words").
- Ava Robinson: one goal "Finish Year 8 Maths lesson 6 this week (review test goal)", target 1 Dec.
- Robert Johnson: ticket TICK-2026-MQFW1Z-0009 ("Question about Jane's session on Wed 9 Dec · 10:00 AM"), assigned to John Teacher. The "running late" notice was taken back.
Re-seeding clears all of it.
