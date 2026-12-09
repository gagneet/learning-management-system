# R2-14: One format, one name, and quiet after sign-out (done in 2.1.1, P3)

| # | Seen | Change |
|---|---|---|
| 1 | Times: "8:19 AM" and "8:55 am"; dates "Tue, 8 Dec, 4:30 pm", "9 Dec 2026" and "15/12/2026" on one role's pages | Everything through `formatInZone()` presets (time, day, day+time, numeric only in tables and exports) |
| 2 | Supervisor: "Lessons mastered 132" (overview), "141" (analytics), "Lessons done 135", "Lessons marked 14" | A glossary (`docs/metrics.md`) and one function per figure; each tile's tooltip says what it counts and for which period |
| 3 | "Active students 15" (week) and "16" (term) with no explanation | Tooltip: "attended at least one session in the period" |
| 4 | Class Assessment lists course classes ("Computer science") with English/Maths level gaps | Only classes with levelled students, or an "n/a" row |
| 5 | After sign-out the open tab keeps calling `/api/notifications` and gets 401 every poll | Stop polling on 401 and on sign-out (`NotificationProvider`); go to `/login` |
| 6 | "Maths" / "Numeracy", "English" / "Reading", "Tutor" / "Teacher", "centre" / "center" in visible text | One term each in a shared copy file (new) and a lint test over visible strings |

**Acceptance**: a grep test fails on a new `toLocaleString(`/`toLocaleTimeString(` outside `lib/academic/timezone.ts`; the same figure has
the same name and value on every page for the same period; no request is made after sign-out.

**Tests**
- Negative: 401 from the notifications poll stops the timer (fake timers)
- Positive: `formatInZone` presets snapshot for a Sydney and a Perth centre
- Edge: daylight-saving change day; a user whose browser zone differs from the centre's

**Built (checked against master after R2-10)**
- #1 `formatInZone` is the one formatter: no comma after the weekday ("Tue 8 Dec, 4:30 pm"), lower-case am/pm (the en-AU form
  most screens already used). New presets `dayMonth`, `monthYear`, `longDate`, `longDateTime`. `clock()` (Tutor Home) and
  `whenLabel()` (parent pages) printed "PM" and now use it; 21 `toLocale*String` calls in pages moved to it. The scan in
  `tests/api/consistency.test.ts` fails on a new `toLocaleDateString(`/`toLocaleTimeString(` or a zoned `toLocaleString(`
  outside `lib/academic/timezone.ts` (number formatting with `toLocaleString` stays allowed).
- #2 Cause: the overview's "Lessons mastered" counted every marked level lesson in the period, at any score. It is now
  "Lessons marked"; Assessment Analytics' "Lessons done" (mastered at current levels, R2-1) is "Lessons mastered".
  Glossary: `docs/metrics.md`; hints: `METRIC_HINT` (proposal named "one function per figure": the counts stay where they
  are, the names and hints are shared).
- #3 "Active students" counts students *booked* into a session in the period (the slice guessed "attended"); the hint says
  what it really counts. Week and term differ because the periods differ.
- #4 `classSubjectGap`: a class in a levelled subject reads that subject only (no fallback to another subject); a course
  class shows "n/a"; a class without a subject averages every placement.
- #5 `pollNotifications` (`lib/notification-poll.ts`): a 401 stops the timer and the provider goes to `/login`; with no
  user there is no poll.
- #6 Subjects: `lib/subjects.ts` (R2-10). Copy: a scan over visible JSX text fails on "Teacher", "Center" or "Numeracy"
  (not "Numeracy age", a measure); the three "Teacher" labels left are now "Tutor". The proposed shared copy file was not
  needed beyond `lib/subjects.ts`.
- Not tested: a browser whose zone differs from the centre's: every format passes the centre zone explicitly, so the device
  zone is never read.
