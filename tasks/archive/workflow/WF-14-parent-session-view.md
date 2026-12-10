# WF-14: What a parent can see and do about a session (done; late / join online in WF-14b)

**Built (WF-14 PR):** `/dashboard/parent/sessions/[id]` (one section per child: attendance, work and next step or the released
report, EXTERNAL tutor notes); session rows link to it; "{child} can come after all" (`DELETE /api/v1/absences`, until the start);
"Ask about this session" (ticket to the session's tutor; parents may send a Question or a Complaint only); reply notifications on
tickets; "In session now" on the overview; catch-up wording "will be ready after the session". Late / join-online options:
built in WF-14b (`WF-14b-late-online.md`: `AttendanceRecord.parentNotice` / `lateMinutes`). No supervisor CC on tickets: supervisors already see every
ticket in their centre.

**Checked on 2026-12-08** as Robert Johnson (parent of Jane, who was in the walkthrough session and marked Present).

| A parent wants to… | Today | Gap |
|---|---|---|
| See whether their child attended | Sessions page: "Attended" beside the session. Overview "Recent sessions" had no word (fixed in beta.6: "· Attended") | — |
| See what the child did and how it went | Nothing. A session row is not a link. Jane had 0 of 3 plan items done and no tutor time; the parent cannot know | Session detail + report (WF-3f) |
| Be told | Notifications panel: "No notifications yet" after a session attended, an absence reported and a ticket raised | Notify: session report ready, absence recorded, catch-up ready, reply to a ticket |
| Report an absence | Works for upcoming sessions (dialog, optional reason; tutor's run-sheet shows it). The overview then says "Catch-up for 9 Dec is ready" **before** the session has happened | Word it "will be ready after the session"; create the package when the session ends |
| Undo an absence report | Not possible: the button becomes "Absence reported" | "Jane can come after all" until the session starts (withdraws the catch-up, as WF-6 does for a late arrival) |
| Say the child will be late, or will join online instead of in the room | Not possible | Small options in the same dialog for hybrid sessions (done, WF-14b) |
| Ask the tutor about a session | Support Tickets only: a general form (types General, "It", Inventory, Maintenance, Complaint), not linked to the child, the session or the tutor; the ticket is Unassigned. The Subject and Description boxes have no accessible name | "Ask about this session" on the session row: a ticket (or message) pre-filled with child, session and tutor, routed to the tutor with the supervisor copied; parent-facing types only (Question, Absence, Fees, Complaint) |
| Follow a live session | Nothing while it is live (by design: no surveillance view) | Keep; show "In session now" on the overview |

**Scope**: `app/dashboard/parent/sessions`, a new `sessions/[id]` page, `lib/parent-sessions.ts`, `components/tickets/TicketCreateForm.tsx`,
`lib/notifications.ts`, `app/api/v1/absences/route.ts`, `lib/catchups.ts`.

**Acceptance**
- Each past session a child attended opens a page with attendance, what was worked on, the tutor's shared note and (after WF-3f) the report
- A parent can withdraw an absence report until the session starts; the tutor's run-sheet updates
- "Ask about this session" creates a ticket that names the child, session and tutor and is assigned to that tutor; the parent is notified of the reply
- The ticket form's fields are labelled; a parent is offered only parent-facing types
- A parent never sees another family's session, internal notes, or other students' names

**Tests**
- Negative: another child's session → 404; INTERNAL notes never rendered; withdraw after the start → 409; staff-only ticket types rejected for parents
- Positive: withdraw before start removes the ABSENT record and its untouched catch-up; ticket assigned to the session's tutor
- Edge: two children in the same session; a cancelled session; a session that did not run (WF-5)

**Data left by the check**: ticket `TICK-2026-YNJBKI-0009` "Question for John Teacher about today's 4:25 pm session (UX walkthrough test)".
