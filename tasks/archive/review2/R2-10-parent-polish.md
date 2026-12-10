# R2-10: Parent: small things that mislead (done in 2.1.1, P3)

| # | Seen (Robert Johnson, child Jane) | Cause / change |
|---|---|---|
| 1 | After "Take back", the row still says "Running late reported" and has no button until the page is reloaded | `ReportAbsenceButton` keeps local state; refresh the row (`router.refresh()`) or lift the state |
| 2 | "Take back" does not say which session (two on the page) | Accessible name "Take back the late notice for Wed 9 Dec, 4:00 pm" |
| 3 | No "joining online" choice for the hybrid 4:00 pm session | By design it needs a meeting link (`canJoinOnline`); say "Online joining isn't set up for this session" instead of silently leaving it out |
| 4 | The session that is running now is under "Past four weeks" as "Not marked" | A "Happening now" row; "Not marked" only after the end |
| 5 | Top menu cut off at 1140 px ("Permi…", sideways scroll) | Collapse to "More" below ~1200 px |
| 6 | Levels: "5 / 25 lessons" beside "11 lessons at this level", some from Year 3 and dated before the promotion | Count and list by the placement's level and start date (goes with R2-1) |
| 7 | "Numeracy" here, "Maths" for the student | One subject label list (a new shared file; none exists today) |
| 8 | Ticket type filter offers "It", "Inventory", "Maintenance" | Parent sees only the types a parent can raise; "IT" capitalised |
| 9 | Session "Introduction to Programming" whose plan is English lessons | Seed (R2-13) |
| 10 | Invoice that does not add up; chart labels clipped | R2-3, R2-2 |

**Checked against master (2.1.0 + R2-1, R2-2, R2-3, R2-7, CUR) and built**
- #1 Cause: `ReportAbsenceButton` copied `reported` / `notice` into `useState` once, so the refreshed props after "Take back"
  were ignored. It now renders from props only; after a report it shows "Saving…" while `router.refresh()` runs (`useTransition`).
- #2 The take-back button's name is its visible words plus the session ("Take back "Late ~10 min": Thu 10 Dec · 4:00 PM · Maths"),
  so the visible label stays in the name (WCAG 2.5.3).
- #3 `SessionRow.onlineNote`: a hybrid session without a link says "Online joining isn't set up for this session" in the dialog.
- #4 A session between its start and end is "Happening now" and listed under Upcoming (`SessionInput.endTime`; the page's
  queries split on the end time); after its end it is "Not marked" until the register is taken.
- #5 `ParentNav`: four tabs always; the rest fold into a native `<details>` "More" below 1200 px.
- #6 The count was fixed by R2-1. The lesson list now shows only the current level's lessons (`completionsAtLevel`).
- #7 New `lib/subjects.ts` (`SUBJECT_LABEL`, `subjectLabel`): "Maths" everywhere; parent overview, student home, tutor
  screens, planner and the supervisor's risk reasons read it (`my-day` re-exports it). "Numeracy age" (a measure) is unchanged.
- #8 `ticketTypeOptions(parent)`: a parent's filter offers Question and Complaint only; "IT" is capitalised.
- #9 is R2-13 (seed); #10 was R2-3 and R2-2.
- Not unit-tested: the client-side refresh in #1 (no DOM test environment in the repo; the fix removes the state that went stale).

**Enhancements worth a slice each later**: a weekly summary email; "message the tutor" outside a session; a calendar feed
(.ics) of the child's sessions; absence for a date range (holiday) in one go.

**Acceptance**: each row above; nothing on the parent pages needs a reload to be true.

**Tests**
- Negative: take back after the session has started is refused with the reason
- Positive: report late → take back → row shows "Report absence or late" again without reload
- Edge: two children in the same session; notice reported by the other parent
