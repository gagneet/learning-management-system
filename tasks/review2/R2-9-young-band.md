# R2-9: 5–8 band: the pages behind Home (todo, P2)

Home for a 5–8 student is right for the age: big cards, pictures, one thing to do. One click further the adult screens return.

| # | Seen (Mia, 7) | Change |
|---|---|---|
| 1 | Second tap on "I need help": "You already have an active help request for this session…" | "Your tutor knows. They are coming." and the button becomes that state |
| 2 | An open help request is not shown on Home | A "Help is coming" card while one is open |
| 3 | Plan item led by the tutor has a "Start" button that opens nothing to do | "With your tutor" label, no button |
| 4 | Session page, session list and lesson page: "About 45 minutes", "Difficulty: Challenging", "Lesson 6 of the english curriculum" | Band wording and layout from the same tokens as Home; hide difficulty; "English · lesson 6" |
| 5 | Live plan "Written work · 69 min" (also 14 / 7 / 62) | Seed: durations in fives that add up to the session |
| 6 | "Courses" in the menu lists "Advanced Mathematics: Calculus" | Hide Courses for the 5–8 band unless the student is enrolled in one |
| 7 | Awards link reaches a 404 when the centre's prize shop is off (`notFound()`), from `AwardsView`, `lib/navigation.ts` and a notification | Link only when the shop is on; the page explains instead of 404 |

**Scope**: `lib/student-home.ts`, `components/student/*`, the student session pages, `lib/navigation.ts`, `lib/notifications.ts`,
help-request error mapping by band, seed. Reading level target for this band: short sentences, common words, a picture per action.

**Acceptance**
- From Home, every page a 5–8 student can reach uses the band's wording and sizes
- No button leads to nothing, a 404 or an adult error
- The menu shows only what this student can use

**Tests**
- Negative: prize shop off → no awards link anywhere for the student, direct URL explains
- Positive: open help request → Home card and disabled button, cleared when resolved
- Edge: a student who turns 9 (band changes at the next sign-in, not mid-session); a 5–8 student enrolled in a course
