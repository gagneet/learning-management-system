# WF-13: Counts, labels and names (polish list; minor items done in 2.0.0-beta.6)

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

**Still to do**
- A catch-up reads "Overdue" during its due day (the due date is an instant: session start + 7 days): compare by the centre's calendar day
- Catch-ups status column repeats the chip's word for Completed and Overdue
- Planner group size 5 (centre setting) while the public site says 6: align the demo centre or the copy
- Screen readers hear "Students" twice on the register and "New Help Request" twice on the student help page (hidden legend plus a visible heading)
- Exercise player: "Fraction strips" offered on every numeric question; feedback "That number is the answer to the question."
- Exercise page has "Back" (to Homework) and "Exit" (to the session) side by side
- Parent ticket form: Subject and Description have no accessible name (WF-14)
- Super admin Home is still the old design and offers "Centre Settings… for your centre"
- `FeePlan.currency` defaults to "USD" in the schema (needs a migration)
- Sign-in takes 4–6 s from Sign In to the dashboard on the demo server: measure

**Repository**
- The index is LF and this Windows working folder is CRLF (`core.autocrlf`). A git client without that setting sees every file as
  modified; with `-c core.autocrlf=true` only real changes show. A `.gitattributes` (`* text=auto eol=lf`) would make every machine,
  CI and code agent agree
