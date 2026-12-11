# FeatureTrace Tour: `help-request`

> **Auto-generated** by `repolens featuretrace map` from `@featuretrace:help-request` markers.
> Edit the markers in source files; re-run to refresh this tour.

---

## Quick Reference

| Aspect | Detail |
|--------|--------|
| Tables | `ActivityLog`, `HelpRequest`, `Notification` |
| Test files | `tests/api/help-requests.test.ts`, `tests/api/notifications-settle.test.ts, tests/api/help-requests.test.ts`, `tests/api/student-pages-views.test.ts`, `tests/api/tutor-my-day.test.ts`, `tests/api/tutoring-work-record.test.ts`, `tests/help-requests.spec.ts` |
| Files in chain | 16 |

---

## Step-by-Step Walkthrough

### 🖥 Frontend Layer

**Step 1** — `app/dashboard/student/help/StudentHelpClient.tsx`

> Student's Request Help (template F): one big button + pictures for ages 5–8, a short form with exercise context for 9+.

**Data flow:** page props → POST /api/v1/help-requests (own live enrolment; exercise only if in its plan) → list updates in place

**Related files:**
- `app/dashboard/student/help/page.tsx, components/student-pages/HelpRequestRows.tsx, lib/student-pages.ts (HELP_PICTURES)`

---

**Step 2** — `app/dashboard/student/help/[id]/page.tsx`

> Student's own help request (template C): status timeline (Waiting → On the way → Being helped → Helped) and the tutor's reply.

**Data flow:** auth() → HelpRequest (own, centre-scoped) + AuditEvent (UPDATE rows) → helpTimeline / helpActions → HelpRequestActions (Cancel)

**Related files:**
- `lib/help-requests.ts, components/help/HelpRequestActions.tsx,`
- `components/help/HelpRequestDetailPage.tsx (the staff version of this page)`

---

**Step 3** — `app/dashboard/student/help/page.tsx`

> Student's Request Help page (template F): ask during a live session; ages 5–8 get one big button and pictures.

**Data flow:** auth() → studentContext (tier) + own HelpRequests + own LIVE enrolment (current plan item) → StudentHelpClient (centre-scoped)

**Related files:**
- `app/dashboard/student/help/StudentHelpClient.tsx, lib/student-pages.ts (HELP_PICTURES), lib/tutoring/plan-item.ts (currentPlanItem)`

---

**Step 4** — `app/dashboard/supervisor/help/[id]/page.tsx`

> Supervisor route for the shared help-request detail page.

**Related files:**
- `components/help/HelpRequestDetailPage.tsx`

---

**Step 5** — `app/dashboard/tutor/_home/MyDayView.tsx`

> My Day lists open help requests, longest wait first; each row opens its detail page.

**Data flow:** MyDayClient (getTutorMyDayData + /api/v1/lesson-marking-queue, refreshed every 60 s) → MyDayView

**Related files:**
- `lib/tutoring/my-day.ts`
- `app/dashboard/tutor/_home/MyDayClient.tsx`
- `lib/academic/tutor-actions.ts`

---

**Step 6** — `components/help/HelpRequestActions.tsx`

> One-tap steps for a help request (staff: On my way / Helping now / Helped + reply; student: Cancel).

**Data flow:** buttons from helpActions() → PATCH /api/academic/help-requests/[id] → router.refresh (centre-scoped)

**Related files:**
- `lib/help-requests.ts, components/help/HelpRequestDetailPage.tsx, components/tutoring/TutorConsole.tsx`

---

**Step 7** — `components/help/HelpRequestDetailPage.tsx`

> One help request: who, where, what, its timeline, and the steps this viewer can take.

**Data flow:** auth() → HelpRequest + AuditEvent (UPDATE rows) → helpTimeline / helpActions → HelpRequestActions (centre-scoped)

**Related files:**
- `lib/help-requests.ts, lib/help-detail.ts, components/help/HelpRequestActions.tsx,`
- `app/dashboard/{tutor,supervisor}/help/[id]/page.tsx (students have their own: app/dashboard/student/help/[id]/page.tsx)`

---

**Step 8** — `components/student-pages/HelpRequestRows.tsx`

> The student's help requests as rows (open, then closed); each row's title opens the detail page.

**Data flow:** app/dashboard/student/help/StudentHelpClient.tsx → HelpRequestRows (pure, no hooks)

**Related files:**
- `lib/help-requests.ts (HELP_STATUS_LABEL, OPEN_HELP_STATUSES)`

---

**Step 9** — `components/tutoring/TutorConsole.tsx`

> Focus panel: one-tap help steps + quick reply + link to the request's detail page.

**Data flow:** console page props → POST visits, PATCH help-requests, POST tutor-notes, PUT session status, POST reopen,

**Related files:**
- `lib/tutoring/console.ts`
- `components/tutoring/ConsoleParts.tsx`
- `app/dashboard/tutor/sessions/[id]/live/page.tsx`
- `components/tutoring/PlanEditor.tsx`

---

### 🔌 Router Layer

**Step 10** — `app/api/academic/help-requests/[id]/route.ts`

> Read one help request; staff move it along / reply, the student can cancel.

**Data flow:** detail page / console → PATCH {status?, responseText?} → ALLOWED_TRANSITIONS → moveHelpRequests → HelpRequest + settled notices + AuditEvent (centre-scoped)

**Related files:**
- `lib/help-requests.ts, lib/help-requests-db.ts, components/help/HelpRequestActions.tsx`

---

**Step 11** — `app/api/academic/help-requests/route.ts`

> Creating a request notifies the session tutor with a link to its detail page.

**Data flow:** student help page → POST /api/academic/help-requests → raiseHelpRequest → HelpRequest + recordWork(HELP_REQUESTED) + notify (centre-scoped)

**Related files:**
- `lib/tutoring/work-record.ts`
- `lib/help-requests-db.ts (NOT-10: raiseHelpRequest, shared with the seed)`
- `lib/help-requests.ts (HELP_ALREADY_OPEN: the 409 code a student page words by band, R2-9)`

**Tables:** `HelpRequest`, `ActivityLog`

---

### ⚙️ Service Layer

**Step 12** — `lib/help-requests-db.ts`

> NOT-10: the one way a help request is raised or moves on, so the tutor's bell follows the request.

**Data flow:** POST /api/academic/help-requests, prisma/seed-demo-extras.ts → raiseHelpRequest → HelpRequest + recordWork + notify (tutor)

**Related files:**
- `lib/help-requests.ts (states and transitions, client-safe)`
- `lib/notifications-db.ts (notify, settleNotifications)`
- `lib/tutoring/session-end.ts, lib/tutoring/session-expiry.ts`

**Tables:** `HelpRequest`, `ActivityLog`, `Notification`

---

### 🏛 Domain Layer

**Step 13** — `lib/help-detail.ts`

> Load one help request with its audit trail (who moved it, when). Callers check the centre.

**Data flow:** id → HelpRequest (+ student, session, exercise) + AuditEvent UPDATE rows → detail page / help queue

**Related files:**
- `components/help/HelpRequestDetailPage.tsx`
- `components/help/HelpQueue.tsx`
- `lib/help-requests.ts (helpTimeline, helpActions)`

---

**Step 14** — `lib/help-requests.ts`

> One source for help-request states: allowed transitions, who may take which step, timeline.

**Data flow:** HelpRequest row + AuditEvent rows → helpActions / helpTimeline → detail page, console, PATCH route (centre-scoped)

**Related files:**
- `app/api/academic/help-requests/[id]/route.ts, components/help/HelpRequestDetailPage.tsx,`
- `components/help/HelpRequestActions.tsx, components/tutoring/TutorConsole.tsx`

---

### 🧪 Test Layer

**Step 15** — `tests/api/help-requests.test.ts`

> Help-request lifecycle: create (tutor notified), staff transitions + reply, student cancel, timeline.

**Related files:**
- `lib/help-requests.ts, app/api/academic/help-requests/route.ts, app/api/academic/help-requests/[id]/route.ts,`
- `lib/academic/tutor-actions.ts`

---

**Step 16** — `tests/help-requests.spec.ts`

> E2E: a help request opens from My Day / the student's list; staff act on it, the student sees it.

**Data flow:** tutor/student browser → /dashboard/{tutor,student}/help/[id] → PATCH /api/academic/help-requests/[id]

**Related files:**
- `components/help/HelpRequestDetailPage.tsx, components/help/HelpRequestActions.tsx`

---
