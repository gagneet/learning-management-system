# FeatureTrace Tour: `session-report`

> **Auto-generated** by `repolens featuretrace map` from `@featuretrace:session-report` markers.
> Edit the markers in source files; re-run to refresh this tour.

---

## Quick Reference

| Aspect | Detail |
|--------|--------|
| Tables | `Center`, `SessionOutcome`, `SessionReport`, `StudentSessionEnrollment` |
| Test files | `tests/api/session-report.test.ts`, `tests/api/session-report.test.ts, tests/api/email.test.ts`, `tests/api/session-wrap-up.test.ts` |
| Files in chain | 13 |

---

## Step-by-Step Walkthrough

### 🖥 Frontend Layer

**Step 1** — `app/dashboard/parent/reports/[id]/page.tsx`

> WF-3f: a parent reads their child's released session report (linked from the notification and email).

**Data flow:** auth() (PARENT) → SessionReport (RELEASED, own child only) → SessionReportView (centre-scoped by the child)

**Related files:**
- `components/tutoring/SessionReportView.tsx`
- `lib/tutoring/session-report-db.ts`

---

**Step 2** — `app/dashboard/supervisor/reports/page.tsx`

> WF-3f: reports waiting for review (edit the note, send to the family), and the ones sent lately.

**Data flow:** auth() (centre leaders) → SessionReport (AWAITING_REVIEW, RELEASED) + enrolment, student, session → SessionReportView + ReportReview (centre-scoped)

**Related files:**
- `components/tutoring/SessionReportView.tsx`
- `components/tutoring/ReportReview.tsx`
- `app/api/academic/session-reports/[id]/route.ts`

---

**Step 3** — `components/tutoring/ReportReview.tsx`

> WF-3f: the reviewer edits the family note and releases the report.

**Data flow:** supervisor reports page → PATCH /api/academic/session-reports/[id] → router.refresh (centre-scoped)

**Related files:**
- `app/api/academic/session-reports/[id]/route.ts`
- `app/dashboard/supervisor/reports/page.tsx`

---

**Step 4** — `components/tutoring/ReviewReportsForm.tsx`

> WF-3f: Centre Settings switch "review session reports before families see them".

**Data flow:** admin settings page → PUT /api/academic/centre-settings/session-reports (centre-scoped)

**Related files:**
- `app/api/academic/centre-settings/session-reports/route.ts`
- `app/admin/settings/page.tsx`

---

**Step 5** — `components/tutoring/SessionReportView.tsx`

> WF-3f: one session report as the family reads it (also the reviewer's preview).

**Data flow:** SessionReport.body (readReportBody) + familyNote → this view (centre-scoped by the page)

**Related files:**
- `lib/tutoring/session-report.ts`
- `app/dashboard/parent/reports/[id]/page.tsx`
- `app/dashboard/supervisor/reports/page.tsx`

---

### 🔌 Router Layer

**Step 6** — `app/api/academic/centre-settings/session-reports/route.ts`

> WF-3f: the centre switch "review session reports before families see them" (default on).

**Data flow:** admin settings page → PUT /api/academic/centre-settings/session-reports → Center.settings.reviewSessionReports (centre-scoped)

**Related files:**
- `lib/tutoring/session-report.ts`
- `components/tutoring/ReviewReportsForm.tsx`

**Tables:** `Center`

---

**Step 7** — `app/api/academic/session-reports/[id]/route.ts`

> WF-3f: a centre leader edits a held report's family note and releases it to the family.

**Data flow:** supervisor reports page → PATCH /api/academic/session-reports/[id] {familyNote?, release?} → SessionReport;

**Related files:**
- `lib/tutoring/session-report-db.ts`
- `app/dashboard/supervisor/reports/page.tsx`
- `components/tutoring/ReportReview.tsx`

---

**Step 8** — `app/api/academic/sessions/[sessionId]/wrap-up/route.ts`

> WF-3f: saving the wrap-up builds each family's report (held for review by default).

**Data flow:** wrap-up page → POST /api/academic/sessions/[sessionId]/wrap-up → SessionOutcome (replaced) + StudentSessionEnrollment.wrapUpAt/familyNote (centre-scoped)

**Related files:**
- `lib/tutoring/wrap-up.ts`
- `lib/tutoring/wrap-up-load.ts`
- `lib/tutoring/carry-over.ts`
- `lib/tutoring/outcome-progress.ts`
- `lib/tutoring/session-report-db.ts`
- `lib/tutoring/close-settings.ts (wrapUpDays)`
- `app/dashboard/tutor/attendance/[sessionId]/AttendanceMarkingClient.tsx`

**Tables:** `SessionOutcome`, `StudentSessionEnrollment`

---

### ⚙️ Service Layer

**Step 9** — `lib/email.ts`

> Outgoing email (WF-3f: a released session report); sends only when EMAIL_SERVER_HOST is set.

**Data flow:** lib/tutoring/session-report-db.ts notifyReleased → sendEmail → SMTP (global)

**Related files:**
- `lib/tutoring/session-report-db.ts`

---

**Step 10** — `lib/tutoring/session-report-db.ts`

> WF-3f: session reports in the database: saved with the wrap-up, released by a reviewer

**Data flow:** wrap-up save → saveReports → SessionReport; release → notifyReleased → Notification + sendEmail to the parent (centre-scoped)

**Related files:**
- `lib/tutoring/session-report.ts`
- `app/api/academic/sessions/[sessionId]/wrap-up/route.ts`
- `app/api/academic/session-reports/[id]/route.ts`
- `lib/email.ts`

**Tables:** `SessionReport`

---

### 🏛 Domain Layer

**Step 11** — `lib/tutoring/session-report.ts`

> WF-3f: what a family is told about one session, in plain words, built from the wrap-up.

**Data flow:** wrap-up (register, lessons, outcomes, stars, family note) → ReportBody (client-safe; no database)

**Related files:**
- `lib/tutoring/session-report-db.ts`
- `app/api/academic/sessions/[sessionId]/wrap-up/route.ts`
- `components/tutoring/SessionReportView.tsx`

---

### 🧪 Test Layer

**Step 12** — `tests/api/email.test.ts`

> sendEmail builds the SMTP transport from the environment and refuses header injection.

**Data flow:** tests → lib/email.ts sendEmail → mocked nodemailer.createTransport (global)

**Related files:**
- `lib/email.ts`

---

**Step 13** — `tests/api/session-report.test.ts`

> WF-3f: session reports: built from the wrap-up, held for review, released to the family.

**Data flow:** tests → lib/tutoring/session-report.ts, session-report-db.ts, PATCH /api/academic/session-reports/[id],

**Related files:**
- `lib/tutoring/session-report.ts`
- `lib/tutoring/session-report-db.ts`
- `app/api/academic/session-reports/[id]/route.ts`

---
