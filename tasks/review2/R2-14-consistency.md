# R2-14: One format, one name, and quiet after sign-out (todo, P3)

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
