# WF-13: Counts, labels and names (polish list; minor items done in 2.0.0-beta.6, the rest in the WF-13/WF-5 PR)

Checked line by line on 2026-12-08; several of the first list were wrong or by design and are marked so.

**Done in 2.0.0-beta.6**
- Catch-ups: the first tile reads "Open (incl. overdue)" (it always counted overdue ones); the filter says "Open"
- Run-sheet and Today in the centre: the phase label is shown only for Scheduled and Live, so "Completed Completed" is gone
- Exercise player: numeric placeholder is "Type a number" (was "e.g. 0.75 or 3/4" for a Year 2 skip-counting question)
- Student Home says "… or online" for a hybrid session (9–13 and 14+)
- Accessible names: plan editor Done / Skip / Restore name the item and the student; each parent "Report absence" names its session
- `money()` defaults to AUD and en-AU

**Not a defect** (my first reading was wrong)
- Register buttons: each row is already a named group ("Attendance for Jane Student")
- Assessor "Send to moderation" checkbox: it is inside its label
- "My reading path": the heading follows the subject of the path shown
- Student My Sessions lesson titles come from each session's own plan; the demo seed plans the same lesson every week
- Tutor "Class Assessment" under a supervisor URL: one shared page, both roles allowed

**Done in the WF-13/WF-5 PR** (unreleased)
- Catch-up "Overdue" is by the centre's calendar day: `catchupSla(cp, now, timeZone)` says "Due today" all of the due day and
  "Overdue 1 day" from midnight; the tutor list's Overdue filter and count use midnight today in the centre's zone; the nightly
  `job:updateOverdueCatchups` marks OVERDUE per centre from that centre's midnight (it compared instants, so at 03:00 UTC = 2 pm
  Sydney it marked packages due that morning)
- Catch-ups list: the Status column is now "Progress" (Not started / In progress), blank for Completed and Overdue, which the chip says
- Group size: the public illustration shows 5 students ("1 tutor · 5 students"), the size every centre starts with
  (`DEFAULT_TUTORING_SETTINGS.defaultGroupSize`). The smaller change: moving the platform default to 6 would change every centre's
  planner and the capacity tests, while the "6 or fewer" line is the research threshold and stays
- `FormSection` (every form fieldset, incl. the register's "Students" and the student help page's "New Help Request"): the visible
  title is the legend itself (floated into the card), so the name is in the page once; the description is no longer `aria-hidden` and
  is tied to the fieldset with `aria-describedby`
- Exercise player: "Fraction strips" only while a question about fractions is on screen (`isFractionQuestion`); a right number with no
  explanation reads "That's the right number. Your working got you there."
- One way out of the exercise and level-lesson players: the shell's Back pill is not shown there (`backFor`), the player's Exit stays
- Ticket form: Subject and Description are labelled with `for`/`id`
- Super admin Home: the card reads "Settings: organisation defaults for all centres, and your home centre's settings"; the page says whose
  settings it shows. The old-design Home itself is unchanged (a redesign is out of scope)
- `FeePlan.currency` defaults to "AUD" (migration `20261209120000_fee_plan_currency_aud`); the create route and the seed too. Existing
  rows keep their currency (the UI never offered one, but an API caller could have set USD on purpose)

**Not done here**
- Sign-in takes 4–6 s on the demo server: measured and fixed in WF-13b (`WF-13b-signin-and-line-endings.md`): the server answers in
  under 0.3 s per request; the client made ~8 round trips in series (incl. a duplicate `/dashboard` from `router.refresh()`).
  Now one page load after sign-in: ~2.0 s → ~1.1–1.4 s at 150 ms RTT
- The level-lesson page still offers fraction strips on every maths lesson (it has no single question on screen)

**Repository** (done in WF-13b, own commit: `.gitattributes` with `* text=auto eol=lf` and `binary` types)
- The index is LF and this Windows working folder is CRLF (`core.autocrlf`). A git client without that setting sees every file as
  modified; with `-c core.autocrlf=true` only real changes show. A `.gitattributes` (`* text=auto eol=lf`) would make every machine,
  CI and code agent agree
