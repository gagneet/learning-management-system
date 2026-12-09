# R2-9: 5–8 band: the pages behind Home (built, branch `r2-8-9-student-band`, with R2-8; item 5 is R2-13's)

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

**Built (branch `r2-8-9-student-band`, one PR with R2-8)** — band = `studentTier()` (`lib/student-band.ts`, tier1 = 5–8)
1. `POST /api/v1/help-requests` 409 now carries `code: HELP_ALREADY_OPEN` (`lib/help-requests.ts`). The help page starts in
   that state when a request is open in the live session (`helpOpen`), and a second tap sets it: the button is disabled and
   reads `helpOpenText(tier)` ("Your tutor knows. They are coming." for 5–8). The session page treats the code as no error
   (its refresh shows the open request, worded the same for 5–8).
2. `loadOpenHelp()` in `lib/student-home-data.ts` → `StudentHomeView.openHelp`; `YoungHome` shows a "Help is coming" card
   linked to the request. Open = `OPEN_HELP_STATUSES`, so it clears once resolved or cancelled (next page load).
3. `youngSteps()`: a tutor-led step is always look "tutor" ("With your tutor"), even when current, so it never gets Start.
4. 5–8 band: My Sessions (no minutes, bigger names, shorter description), the session page (`StudentWorkspace young`: no
   minutes, band help wording) and the lesson page (`LessonDetailClient young`: "English · lesson 6" eyebrow, 40–48 px title,
   no difficulty, time, strand, curriculum code or description, the optional minutes field hidden). Sizes come from the same
   page templates (`audience="young"`) and tokens as Home. Decision: the lesson description is hidden for this band because
   it is written for adults (the seeded "Lesson 6 of the … curriculum" text); title, objectives and Read aloud stay.
5. **Not in this PR**: plan durations are slice R2-13's (another agent).
6. `ShellUser.courses` (set by `AppShell` for tier1 only: enrolled in a course or not) and `showsNavItem` hide `/courses`; the
   young rail has a Courses tile shown only when enrolled (`youngTiles()`). Older students are unchanged.
7. `/dashboard/student/awards` with the prize shop off renders "Your centre doesn't have a prize shop" and a link Home
   instead of `notFound()`. The other links were already gated (`AwardsView` by `prizeShop`, the shell by rewards); the
   `AWARD_FULFILLED` notification is never sent while the shop is off, and an old one now lands on the explanation.
- Band timing (edge): the tier is computed from the date of birth on every server render (layout, shell, pages), so it
  changes on the first page load on or after the 9th birthday, not at the next sign-in; a page already open keeps its
  layout until it reloads. Test: `tests/api/student-young-band.test.ts`.
