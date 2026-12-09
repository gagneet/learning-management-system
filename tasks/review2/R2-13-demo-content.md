# R2-13: Demo content that contradicts itself (done in PR with R2-11, except item 8 → R2-6; P3, seed only)

A demo is read as the product. These are all seed data, none is a code defect.

| # | Seen | Fix in the seed |
|---|---|---|
| 1 | The same six lesson titles at every level: a 15-year-old's "Year 8 English" is "Phonics & Decoding Foundations" and "Sight Words" | Titles per level band (at least three sets: F–2, 3–6, 7–10) |
| 2 | Class "Years 5–7" contains a Year 2 student | Enrol by level, or name classes by time ("Tue 4 pm English") |
| 3 | Mia Chen and Ava Robinson: "Parent: Lisa Thompson" | `seed-demo-extras.ts` gives the band students `ctx.parentId`; create `parent.chen@` / `parent.robinson@` as the term seed does |
| 4 | Session titled "Introduction to Programming" with an English plan; class names with "Spring 2026" | Tutoring session titles; southern-hemisphere terms ("Term 4 2026") |
| 5 | "Member since 8 December 2026" for everyone; no 2025 history, so year comparisons are empty | Join dates spread over the seeded term |
| 6 | Invoice item "February 2026" on a November invoice; $250 receipt on $150 paid | Item month = invoice month; add the refund row (R2-3) |
| 7 | Plan durations 14 / 7 / 69 minutes | Multiples of five that sum to the session length |
| 8 | Mastery points 300 / 1,400 / 2,900 unrelated to lessons | Compute from seeded events (R2-6) |
| 9 | One promotion test in the whole curriculum | One per level and subject (R2-1) |
| 10 | "Reading" and "English" both appear as subjects | One list |

**Acceptance**: a seed check script (`npm run seed:check`, read-only) asserts: every student has their own parent; every class
member's level is inside the class's range; invoice items match the invoice month; points equal events; every level has a test.

**Tests**: the check script itself, run in CI against the test database after seeding. Never against `.env`.

**Built** (branch `r2-11-13-demo-data`, one PR with R2-11)

| # | Status | What changed |
|---|---|---|
| 1 | done earlier | The Skill Map work (`prisma/seed-curriculum.ts` `skillLessons`) seeds each level's own steps ("Year 8 — …"); the old six titles are gone from the seed. |
| 2 | done | Weekly groups are named by day and time, not year range: `TIMETABLE` (`seed-demo-term.ts`, e.g. "Wed 4 pm Maths & English (hybrid)") and `SKILL_TIMETABLE` (`seed-skill-tutors.ts`, e.g. "Tue 3:45 pm English (juniors)"; placements sit a year either side of the school year). Teacher English's live room keeps "Foundation to Year 2": all three are inside it. |
| 3 | done | `seedAgeStudents` no longer gives the band students `parent2`; `seedParents` (already run after it) creates `parent.chen@`, `parent.okafor@`, `parent.robinson@lms.com` (admin123). Parent 2 is back to one child (Alex). |
| 4 | done | One-off sessions have tutoring titles ("Maths & English catch-up", "English small group" …, `seed-one-off-sessions.ts`); class cohorts and the term fee name the Australian term (`termName()`, e.g. "Term 4 2026"). |
| 5 | done | `spreadJoinDates()` (`seed-demo-term.ts`, after the term): students placed before the term joined 190–450 days back (some in the previous year); the Skill Map intake joined two days before their first placement; parents with their first child. Monthly fees now start in the month of the first placement (the intake was billed for five months before it joined). |
| 6 | done | Invoice items name the invoice's own month (`monthName()`), in `seed.ts` and on the term's monthly invoices. The $250 receipt on $150 paid / refund row is R2-3's. |
| 7 | done | Root cause in the generator: `tutorSlotMinutes` gave 7-minute slots (90 min / 12 students) and the halves were split to the minute. Now slots are whole five minutes (under five is kept, so tutor blocks never overlap; the plan already warns) and the halves round to five (`lib/tutoring/plan.ts`, tests in `tests/api/tutoring-plan.test.ts`). The seed also plans one-off sessions for their real length (90-minute sessions were planned as 60). |
| 8 | not here | Points from seeded events: R2-6's PR. The check script does not test it. |
| 9 | done earlier | `levelTestRows` seeds a Level Test for every level of English and Maths (Skill Map, R2-1). |
| 10 | done | Alex's Reading placement is now Science, so no student is placed in both English and Reading (English covers reading). Reading and Writing stay as add-on curriculum subjects. |

**`npm run seed:check`** (`scripts/seed-check.ts`, read-only, `findMany` only): every student has a parent account in their
centre; a class or session name with a year range ("Years 5–7", "Foundation to Year 2") holds only students with a placement
in it (names by time pass); invoice items that name a month name the invoice's month (centre zone); every English and Maths
level with lessons has an active Level Test; plan items are multiples of five summing to the session length. Refuses to run
when `DATABASE_URL` names `lms_production` unless `SEED_CHECK_ALLOW_PROD=1`. Pure checks tested on fixtures in
`tests/api/seed-check.test.ts`; it has not been run against any database (no test database here). "Own parent" means a parent
account in the same centre, not a matching surname: Parent 1's two documented children (Jane Student, Sophia Patel) differ.

