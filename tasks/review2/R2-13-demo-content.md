# R2-13: Demo content that contradicts itself (todo, P3, seed only)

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
