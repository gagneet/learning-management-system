# R2-10: Parent: small things that mislead (todo, P3)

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

**Enhancements worth a slice each later**: a weekly summary email; "message the tutor" outside a session; a calendar feed
(.ics) of the child's sessions; absence for a date range (holiday) in one go.

**Acceptance**: each row above; nothing on the parent pages needs a reload to be true.

**Tests**
- Negative: take back after the session has started is refused with the reason
- Positive: report late → take back → row shows "Report absence or late" again without reload
- Edge: two children in the same session; notice reported by the other parent
