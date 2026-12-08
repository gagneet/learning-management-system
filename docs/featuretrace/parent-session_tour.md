# FeatureTrace Tour: `parent-session`

> **Auto-generated** by `repolens featuretrace map` from `@featuretrace:parent-session` markers.
> Edit the markers in source files; re-run to refresh this tour.

---

## Quick Reference

| Aspect | Detail |
|--------|--------|
| Test files | `tests/api/parent-session-page.test.ts`, `tests/api/parent-session-ticket.test.ts`, `tests/api/parent-session-ticket.test.ts, tests/api/parent-session.test.ts (render)`, `tests/api/parent-session.test.ts`, `tests/api/parent-session.test.ts, tests/api/parent-absence-withdraw.test.ts, tests/api/parent-session-ticket.test.ts` |
| Files in chain | 9 |

---

## Step-by-Step Walkthrough

### 🖥 Frontend Layer

**Step 1** — `app/dashboard/parent/sessions/[id]/page.tsx`

> WF-14: /dashboard/parent/sessions/[id]. One session, for each of this parent's children in it:

**Data flow:** auth() (PARENT) → Session with only this parent's children's enrolments, attendance, EXTERNAL notes, report

**Related files:**
- `lib/parent-session.ts`
- `components/parent/ParentSessionDetail.tsx`
- `app/dashboard/parent/sessions/ParentSessionsView.tsx (rows link here)`

---

**Step 2** — `components/parent/AskAboutSession.tsx`

> WF-14: "Ask about this session": a short question to the session's tutor, as a ticket the server

**Data flow:** ParentSessionDetail → POST /api/tickets {sessionId, studentId, type, priority, description} → the ticket page (centre-scoped)

**Related files:**
- `app/api/tickets/route.ts`
- `components/tickets/ticketUi.ts (PARENT_TICKET_TYPES)`

---

**Step 3** — `components/parent/ParentSessionDetail.tsx`

> WF-14: one session as a parent sees it, one section per child of theirs in it: attendance, the

**Data flow:** app/dashboard/parent/sessions/[id]/page.tsx → childDetail (lib/parent-session.ts) → this view (centre-scoped by the page)

**Related files:**
- `lib/parent-session.ts`
- `components/tutoring/SessionReportView.tsx`
- `components/parent/WithdrawAbsenceButton.tsx, components/parent/AskAboutSession.tsx, components/parent/ReportAbsenceButton.tsx`

---

### 🔌 Router Layer

**Step 4** — `app/api/tickets/[id]/comments/route.ts`

> WF-14: a reply on a ticket tells whoever raised it (not for their own comment or an internal note).

**Data flow:** POST /api/tickets/[id]/comments → TicketComment → Notification TICKET_REPLY to the creator (centre-scoped)

**Related files:**
- `app/api/tickets/route.ts, lib/notifications.ts`

---

**Step 5** — `app/api/tickets/route.ts`

> WF-14: POST with {sessionId, studentId} from a parent = "Ask about this session": own child only,

**Data flow:** AskAboutSession / TicketCreateForm → POST /api/tickets → Ticket (centre from the session) → Notification TICKET_ASKED → audit (centre-scoped)

**Related files:**
- `lib/parent-session.ts, components/parent/AskAboutSession.tsx, components/tickets/ticketUi.ts`

---

### 🏛 Domain Layer

**Step 6** — `lib/parent-session.ts`

> WF-14: what a parent sees and may do about one session, in plain words (no database).

**Data flow:** app/dashboard/parent/sessions/[id]/page.tsx (own children's enrolments) → parentPhase / childDetail → ParentSessionDetail;

**Related files:**
- `components/parent/ParentSessionDetail.tsx`
- `app/api/v1/absences/route.ts`
- `app/api/tickets/route.ts`
- `lib/tutoring/session-report.ts (NEXT_TIME, the released report)`

---

### 🧪 Test Layer

**Step 7** — `tests/api/parent-session-page.test.ts`

> WF-14: the parent session page loads only this parent's children's rows and EXTERNAL notes,

**Data flow:** tests → app/dashboard/parent/sessions/[id]/page.tsx (mocked auth + Prisma) → rendered HTML (centre-scoped)

**Related files:**
- `app/dashboard/parent/sessions/[id]/page.tsx`
- `lib/parent-session.ts`

---

**Step 8** — `tests/api/parent-session-ticket.test.ts`

> WF-14: "Ask about this session". A parent's ticket names the child, session and tutor and is

**Data flow:** POST /api/tickets {sessionId, studentId} · POST /api/tickets/[id]/comments (mocked Prisma) → Ticket, Notification (centre-scoped)

**Related files:**
- `app/api/tickets/route.ts`
- `app/api/tickets/[id]/comments/route.ts`
- `components/tickets/ticketUi.ts (PARENT_TICKET_TYPES)`

---

**Step 9** — `tests/api/parent-session.test.ts`

> WF-14: what a parent sees about one session: phase, attendance, the work, shared notes,

**Data flow:** tests → lib/parent-session.ts, components/parent/ParentSessionDetail.tsx (renderToStaticMarkup) (centre-scoped)

**Related files:**
- `lib/parent-session.ts`
- `components/parent/ParentSessionDetail.tsx`

---
