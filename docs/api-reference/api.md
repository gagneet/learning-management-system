# API Documentation

## Authentication

All API endpoints require authentication via NextAuth.js session cookies, except for the authentication endpoints themselves.

## Endpoints

### Authentication

#### POST /api/auth/[...nextauth]
NextAuth.js authentication handler for login/logout.

**Login Request:**
```json
{
  "email": "user@example.com",
  "password": "password123"
}
```

**Response:** Session cookie

---

### Gamification

XP is written only through `awardXP`/`deductXP`/`refundXP` in `lib/gamification-utils.ts`; amounts live in
`lib/config/gamification.ts`. Each event pays once per `(userId, source, sourceId)`.

**Removed (AUD-simplify-2):** `POST /api/gamification/award-xp` and `POST /api/gamification/award-badge` answer 404.
Nothing in the app called them, and staff can't hand-award a badge: badges come only from `awardBadgesFor`, and staff
recognise effort with tutor stars (`POST /api/v1/tutor-stars`).

**R2-6 (2.2.0):** badges are awarded automatically, with no route of their own. After a lesson is marked or completed
(`POST /api/v1/student-placements/[id]/lesson-completions`, the assessor release via `POST /api/v1/marking-queue/marks`), a
wrap-up is saved (`POST /api/academic/sessions/[sessionId]/wrap-up`), a student is marked Present or Late
(`POST /api/academic/sessions/[sessionId]/attendance`, `POST /api/academic/attendance/bulk`) or a catch-up is completed
(`PATCH /api/catchups/[id]`), `awardBadgesFor` (`lib/rewards/badges.ts`) awards any newly earned badge of the tutoring set
(First Steps, Level Up, Caught Up, Never Give Up, Ten Sessions) and notifies the student (`ACHIEVEMENT_EARNED`) and their parent
(`CHILD_BADGE_EARNED`) once. Responses are unchanged; nothing is awarded while the centre's rewards are off, and a badge is
never taken back when a mark is moderated.

#### GET /api/v1/awards
The centre's prizes (a super admin: every centre). Students and parents get only prizes on the shelf (`isActive`), whatever
they pass (AUD-ui-3); staff may filter by `isActive`. Filters: `awardType`, `isActive`, `q` (name, case-insensitive, `%` and `_` escaped; AUD-ui-3),
`includeRedemptions=true` with `studentId` (see the scope rules under award-redemptions).

#### POST /api/v1/awards (changed, AUD-ui-3)
Add a prize to the caller's centre (screen **Prize catalogue**, `/dashboard/supervisor/rewards/catalogue`). The centre comes
from the session; a `centreId` in the body is ignored, and a super admin with no centre gets `400`.

**Authorization:** permission `REWARD_CATALOGUE_MANAGE`: CENTER_ADMIN, CENTER_SUPERVISOR, SUPER_ADMIN. Tutors no longer
(`403`).

**Request Body:** `{ "name": "≤ 80 chars", "xpCost": 1–100000, "awardType": "GIFT|STICKER|COURSE_UNLOCK|CUSTOM",
"stockQuantity": null (unlimited) | 0–100000, "description": "≤ 500, optional", "imageUrl": "https://…, optional" }`.
Whole numbers only. `400` with a plain message otherwise. Audited (create, client IP). **Response:** `201 { "success": true, "data": award }`

#### GET /api/v1/awards/[id] (changed, AUD-ui-3)
One prize in the caller's centre (`404` for another centre's). Students and parents: only while it is on the shelf (`404`
once archived). Its latest 10 redemptions are included only for `REWARD_REDEMPTION_DECIDE` holders, scoped by
`redemptionWhere`.

#### PATCH /api/v1/awards/[id] (changed, AUD-ui-3)
Change any of the fields above, or `{ "isActive": false }` to archive (off the shelf; chosen prizes can still be decided) and
`{ "isActive": true }` to put it back. Same permission and rules as POST; `404` for another centre's; `400` for a bad field or
an empty change. Audited with the old and new values.

#### DELETE /api/v1/awards/[id] (changed, AUD-ui-3)
Deletes a prize nobody has chosen (audited). Once a student has chosen it: `409`, nothing changes (archive it instead; it used to
archive it silently). Same permission; `404` for another centre's.

#### POST /api/v1/awards/[id]/redeem
Spend points on a centre prize. Takes one from stock, writes a PENDING `AwardRedemption` and deducts the points in one
transaction; audited. Tells the centre's active admins and supervisors, and the student's own tutors (a course they teach or
a session they run; AUD-ui-2b) (`REDEMPTION_WAITING`, settled for everyone told on the decision).
`404` while the centre's prize shop is closed; `400` for an archived prize, too few points or no stock.

**Authorization:** permission `REWARD_REDEEM`: STUDENT (themselves), CENTER_ADMIN (body `{ "studentId": "…" }`, same centre), SUPER_ADMIN.

#### GET /api/v1/award-redemptions
Students see their own, parents their children's, prize deciders (`REWARD_REDEMPTION_DECIDE`; other staff `403`) the students `studentReadWhere` allows (their centre; a tutor only
their own while the centre has "Tutors see only their own students" on, AUD-logic-3). A `studentId` outside that: `404`.
List filters: `studentId`, `awardId`, `fulfilled`.

#### GET /api/v1/award-redemptions/[id] (changed, AUD-logic-3)
Only `REWARD_REDEMPTION_DECIDE` holders and the student who chose it; assessors, finance admins and parents get `403` (it
carries the student's email). Read through `redemptionWhere`: another centre's, or another tutor's student's while the switch
is on, is `404`.

#### PATCH /api/v1/award-redemptions/[id]
Decide a PENDING redemption (AUD-ui-2, screen **Rewards to hand out** at `/dashboard/supervisor/rewards`, and for tutors at
`/dashboard/tutor/rewards`, AUD-ui-2b).

**Authorization:** permission `REWARD_REDEMPTION_DECIDE`: CENTER_ADMIN, CENTER_SUPERVISOR, TEACHER (any student in their
centre, or only their own while the centre has "Tutors see only their own students" on; `redemptionWhere` in
`lib/rewards/redemptions.ts`), SUPER_ADMIN.

**Request Body:** `{ "status": "FULFILLED", "notes": "optional" }` or `{ "status": "REJECTED", "notes": "reason (required, ≤ 500)" }`

One conditional write `PENDING → status` (sets `fulfilledAt` on FULFILLED). REJECTED gives back the spendable points spent
(`refundXP`, once per redemption; lifetime points were never reduced) and returns the item to stock. The desk notice settles in
the same transaction; audited (approve/reject, client IP); the student (`REDEMPTION_DECIDED`) and parent
(`CHILD_REDEMPTION_DECIDED`) are told once. `400` bad status or no reason; `403` without the permission; `404` unknown or
another centre's; `409` already decided (including a lost race).

**Response:** `{ "success": true, "data": { "id": "…", "status": "FULFILLED" } }`

#### POST /api/v1/group-goals (changed, AUD-ui-6)
Set this week's shared goal for a class (screen: the class card on the tutor's session page, `/dashboard/tutor/sessions/[id]`).
One goal per class per week; a second POST in the same week changes the title and target. Weeks run Monday to Sunday in
the centre's zone (`centreWeek` in `lib/rewards/weekly-run.ts`; `weekStart` stores that Monday's date).

**Authorization:** permission `GROUP_GOAL_SET`: CENTER_ADMIN, CENTER_SUPERVISOR (any class in their centre), TEACHER (a class
they teach, or one with a session they run that isn't cancelled), SUPER_ADMIN (the centre in their session). Centre from
the session only.

**Request Body:** `{ "classId": "…", "title": "Master 12 lessons together", "target": 12 }` (title ≤ 120, target 1 to 500)

Only the class's active members with a switched-on account count. Every one of them must be readable by the caller
(`studentReadWhere`). Audited (`CREATE` or `UPDATE` with the old title and target, client IP). On create, each student is
told once (`GROUP_GOAL_SET`, link to their Home); an edit tells nobody, and parents aren't told.

**Response:** `201` new, `200` changed: `{ "id": "…", "title": "…", "target": 12, "weekStart": "2026-12-14T00:00:00.000Z" }`.
**Errors:** `400` bad fields, `centreId` in the body, or a class with no students; `401`; `403` another role, no centre, or a
student in the class the caller may not read; `404` unknown class, another centre's, or (tutor) not their class; `409` the
class has finished or was cancelled.

---

### Live Sessions

Sessions are created with per-student plans by `POST /api/academic/sessions/manage` (see
`docs/tutoring-core/README.md`, TC-5); plan items are updated with `PATCH /api/academic/plan-items/[id]`.
Support tickets use `/api/tickets` and `/api/tickets/[id]`; invoices, payments and refunds use `/api/finance/*`.

#### GET /api/sessions/[sessionId]
Get session details.

**Authorization:**
- Users in the same center as the session

**Response:**
```json
{
  "id": "session_id",
  "title": "Introduction to Algebra",
  "provider": "TEAMS",
  "providerMeetingId": "meeting_123",
  "joinUrl": "https://teams.microsoft.com/...",
  "startTime": "2024-01-20T10:00:00.000Z",
  "endTime": "2024-01-20T11:00:00.000Z",
  "status": "LIVE",
  "recordingUrl": null,
  "transcriptUrl": null,
  "attendance": [
    {
      "id": "attendance_id",
      "userId": "user_id",
      "joinedAt": "2024-01-20T10:02:00.000Z",
      "leftAt": null,
      "attended": true,
      "user": {
        "id": "user_id",
        "name": "Student Name",
        "email": "student@example.com"
      }
    }
  ]
}
```

#### PUT /api/sessions/[sessionId]
Update session details.

**Authorization:**
- TEACHER, CENTER_SUPERVISOR, CENTER_ADMIN, SUPER_ADMIN roles

**Request Body:**
```json
{
  "title": "Updated Session Title",
  "status": "COMPLETED",
  "recordingUrl": "https://recordings.example.com/session123",
  "transcriptUrl": "https://transcripts.example.com/session123"
}
```

**Session Status:**
- `SCHEDULED`: Session is scheduled
- `LIVE`: Session is currently active
- `COMPLETED`: Session has ended
- `CANCELLED`: Session was cancelled

**Changed meanwhile (AUD-security-4):** the write applies only while the session still has the status the request was
checked against. If someone else started, ended or cancelled it in between (or the expiry check closed it), the answer is
**409** `{ "error": "This session changed meanwhile. Reload and try again." }` and nothing is changed.

---

## Data Models

### User Roles
```
- **SUPER_ADMIN**: Full system access across all centers
- **CENTER_ADMIN**: Administrative control within a specific center
- **CENTER_SUPERVISOR**: Supervisory access within a specific center
- **TEACHER**: Course creation and student management
- **STUDENT**: Course enrollment and learning activities

### Course Status

- **DRAFT**: Course is being created, not visible to students
- **PUBLISHED**: Course is live and available for enrollment
- **ARCHIVED**: Course is no longer active but still accessible

### Content Types

- **DOCUMENT**: PDF, Word documents, etc.
- **VIDEO**: MP4, WebM video files
- **SCORM**: SCORM packages for e-learning
- **XAPI**: xAPI/TinCan learning content
- **EMBED**: Embedded content (YouTube, Vimeo, etc.)
- **QUIZ**: Quizzes and assessments

---

## Error Responses

All API endpoints return appropriate HTTP status codes:

- **200 OK**: Request successful
- **201 Created**: Resource created successfully
- **400 Bad Request**: Invalid request data
- **401 Unauthorized**: Authentication required
- **403 Forbidden**: Insufficient permissions
- **404 Not Found**: Resource not found
- **500 Internal Server Error**: Server error

Error response format:
```json
{
  "error": "Error message description"
}
```

---

## Multi-Tenancy

The system supports multiple centers (tenants) under one instance:

- Each user belongs to one center
- Data is isolated per center (except for Super Admins)
- Course slugs are unique within a center, not globally
- Users can only access resources within their center (except Super Admins)

---

## Security

- All passwords are hashed using bcrypt with 10 salt rounds
- Authentication via NextAuth.js with secure session cookies
- Role-based authorization on all API endpoints
- SQL injection prevention via Prisma ORM
- CSRF protection via NextAuth.js
- Audit logs record the client IP from `clientIp(request)` (`lib/request-ip.ts`): the proxy-set `X-Real-IP` (or the header named in `CLIENT_IP_HEADER`), accepted only as one valid IP. `X-Forwarded-For` is never read, because clients can forge it

---

## Phase 1 v1 API Endpoints

### Assessments

#### POST /api/v1/assessments
Record or update a subject-level assessment for a student.

**Authorization:** TEACHER, CENTER_ADMIN, CENTER_SUPERVISOR, SUPER_ADMIN

**Request Body:**
```json
{
  "studentId": "student_id",
  "courseId": "course_id",
  "assessedGradeLevel": 4,
  "readingAge": 8.5,
  "numeracyAge": 9.0,
  "comprehensionLevel": 75.0,
  "writingLevel": 70.0,
  "notes": "Student progressing well at Grade 4 level"
}
```

**Response (201):**
```json
{
  "assessment": {
    "id": "assessment_id",
    "studentId": "student_id",
    "courseId": "course_id",
    "assessedGradeLevel": 4,
    "readingAge": 8.5,
    "lastAssessedAt": "2026-02-20T00:00:00.000Z"
  }
}
```

**Notes:**
- Upserts based on `[studentId, courseId]` unique pair
- Automatically creates an `AcademicProfileLog` entry on level changes
- Multi-tenant: validates student belongs to caller's center

---

### Tutor notes: edit and delete (AUD-ui-4)

#### PATCH /api/v1/tutor-notes/[id]
The note's author changes its text and/or who sees it. Body: `{ "content"?: string, "visibility"?: "INTERNAL" | "EXTERNAL" }`
(at least one). Text is trimmed, not empty, at most 5,000 characters (the same limit now applies to `POST /api/v1/tutor-notes`).

**Authorization:** the author only (TEACHER, CENTER_ADMIN, CENTER_SUPERVISOR or SUPER_ADMIN who wrote it). Anyone else in
the centre: 403. Student, parent, finance admin, assessor: 403. Another centre, or a student the caller may not read
(`canReadStudent`, the "own students only" switch): 404.

A shared note shows the new text to the family. A session report keeps its own copy (`SessionReport.familyNote`), so a
released report never changes. Audited (`TutorNote` UPDATE, client IP): visibility and text length before and after, and
whether the text changed; the note text is never copied into the audit trail.

**Response (200):** `{ "success": true, "data": { …note } }`. **400:** "Write the note first", "A note can be at most 5000
characters", bad visibility, or "Nothing to change".

#### DELETE /api/v1/tutor-notes/[id]
Deletes the note (the row goes; the family no longer sees it). **Authorization:** the author, or a CENTER_ADMIN,
CENTER_SUPERVISOR or SUPER_ADMIN; same 403/404 rules as PATCH. Before, only admins could delete. Audited (`TutorNote`
DELETE, client IP) with the student, author, visibility and date, not the text. **Response (200):** `{ "success": true }`.

---

### Student Traits

#### POST /api/v1/student-traits
Create a strength or weakness record for a student.

**Authorization:** TEACHER, CENTER_ADMIN, CENTER_SUPERVISOR, SUPER_ADMIN

**Request Body:**
```json
{
  "studentId": "student_id",
  "courseId": "course_id",
  "type": "STRENGTH",
  "description": "Excellent reading comprehension"
}
```

**Response (201):**
```json
{
  "trait": {
    "id": "trait_id",
    "studentId": "student_id",
    "type": "STRENGTH",
    "description": "Excellent reading comprehension",
    "createdAt": "2026-02-20T00:00:00.000Z"
  }
}
```

**Values for `type`:** `STRENGTH`, `WEAKNESS`

#### GET /api/v1/student-traits
List all student traits visible to the caller.

**Authorization:** All authenticated roles

**Query Parameters:**
- `studentId` (optional): Filter by student
- `type` (optional): Filter by `STRENGTH` or `WEAKNESS`

**Response (200):**
```json
{
  "traits": [...]
}
```

---

## v2 Endpoints (2.0.0-beta.2)

### Families and people (R2-5a)

Centre admins, supervisors and super admins (in their own session's centre) add, edit and deactivate **parents and
students**; staff are R2-5b. The centre always comes from the session: `centreId`/`centerId` in a body is 400. Nobody types
or sees a password: new accounts get one nobody knows, and the person sets their own from an invitation (R2-5c). Every
create and change is audited (`User`, before/after, client IP). Errors: 401, 403 (other roles), 400 (invalid field, with a
sentence to show), 409 (email already used).

#### POST /api/v1/families
Adds a parent. Body `{ "name": "Ann Lee", "email": "ann@example.com", "phone": "0400 000 000" }` (phone optional). 201
`{ "data": { "id", "name", "email", "phone", "role": "PARENT", "centerId" } }`.

#### POST /api/v1/families/{parentId}/students
Adds a student under the parent, in the parent's (= your) centre. Body
`{ "name": "Sam Lee", "email": "sam@example.com", "dateOfBirth": "2018-02-03", "schoolYear": 3 }`. `dateOfBirth` is
required, not in the future (centre time); `schoolYear` 0 (Foundation)–12 or null, stored as `foundationYear` (this year − school
year) so it moves up each January. The age tier follows the date of birth. 404 when the parent is not a parent in your centre;
409 when the family is deactivated.

#### PATCH /api/v1/people/{id}
Edits a parent or student in your centre: any of `name`, `email`, `phone` (parent), `dateOfBirth`, `schoolYear` (student), and
`active` (false = deactivate: sets `deactivatedAt`; true = reactivate). Any other key (including `role`) is 400; you can't
deactivate yourself (400); a staff account is 403. A new `email` for someone else who has their own password
(`ownPasswordSet`) is 409 `{ "error": "… has their own password, so only a super admin can change their email." }` for
anyone below `SUPER_ADMIN` (AUD-security-10); your own email, or someone who never signed in, is fine. A deactivated person can't sign in, an open session ends at the next token
refresh (≤ 5 min), and they leave the student/tutor pickers; their records stay.

### Staff (R2-5b)

A centre admin adds and changes staff in their own centre; a super admin also adds and changes centre admins. Supervisors
and finance admins can't. Same conventions as families: centre from the session, no passwords, every change audited.

#### POST /api/v1/staff
Body `{ "name", "email", "phone"?, "role" }`, role one of `TEACHER`, `ASSESSOR`, `FINANCE_ADMIN`, `CENTER_SUPERVISOR`,
`CENTER_ADMIN` (super admin only). 201 `{ "data": { "id", "name", "email", "role", "centerId" } }`. 400 not a staff role,
403 a role you can't give, 409 email in use.

#### PATCH /api/v1/people/{id} (staff)
As for families (name, email, phone, `active`), plus `role`, sent on its own:
- a move down, or between peers (tutor ↔ assessor, supervisor ↔ finance admin), applies at once: 200;
- a move up creates a `ROLE_CHANGE` approval (`metadata: { from, to, name }`, 7 days) and leaves the role as it is: 202
  `{ "pending": "<approval id>" }`; 409 when one is already waiting.

Refused: your own role (400), a family account (400), a role you can't give or a centre admin's role unless you are a super
admin (403), the centre's only active centre admin moved down or deactivated (409). `active: false` is 409
`{ "held": { "sessions", "marking" } }` while they still tutor upcoming or live sessions or hold opened (draft) marks.

#### POST /api/v1/people/{id}/reset
`SUPER_ADMIN` only (403 for everyone else, before the person is looked up). The super admin's password reset
(AUD-security-10): for a person in any centre who has their own password, issues a set-password link in the same
`Invitation` table as invites (sha256 only, 7 days), cancels any older unused link, and returns it once, whether or not
email is configured: 201 `{ "data": { "id", "expiresAt", "link" } }`. Audited (`Invitation`, `superAdminReset: true`,
client IP; never the token). The person gets a `PASSWORD_RESET_ISSUED` notification (link `/dashboard/profile`). 404 unknown
person; 403 a super admin's account (your own included); 409 deactivated, or never set a password (send an invitation).

#### POST /api/v1/people/{id}/handover
Body `{ "sessionsTo"?, "markingTo"? }`: an active colleague in your centre (sessions: tutor, supervisor or centre admin;
marking: also an assessor). Each upcoming session moves unless it clashes with the colleague's own sessions
(`findConflicts`, tutor only); draft marks move to the new marker. 200
`{ "moved": { "sessions", "marking" }, "skipped": [{ "id", "title", "startTime" }] }`. Audited once.

#### ROLE_CHANGE approvals
`POST /api/governance/approvals/{id}/approve` applies the move only if the person still has the old role and is active.
Decided by a centre admin (a move to centre admin: a super admin), never by the requester (403). The requester may withdraw
it with `/reject`.

### Invitations and import (R2-5c)

The only way anyone sets a password. Staff never type or see one.

#### POST /api/v1/people/{id}/invite
Who: as for editing the person (families: centre admin or supervisor; staff: centre admin; another centre admin: super
admin); own centre only (404 otherwise); a centre in the body is refused (400); a deactivated person is a 409. Creates a
fresh invitation (7 days, single-use; only the sha256 of the 256-bit token is stored) and expires that person's older unused
ones ("Send a new link"). Emails the link with `sendEmail()` when email is configured. 201
`{ "data": { "id", "expiresAt", "emailed", "link"? } }`: `link` only when it wasn't emailed and the person has never set a
password (`ownPasswordSet` in `lib/people-db.ts`), for staff to pass on. Once they have their own password (audit A-M1), the
link goes by email only: 409 `{ "error" }` while `EMAIL_SERVER_HOST` is unset (nothing is issued), 502 if the send fails (the
new link is cancelled). Audited (`Invitation`, no token; `emailed`, `passwordSet`).

#### POST /api/invitations/accept (no sign-in)
Body `{ "token", "password" }`. Password: at least 10 characters and not the email (400). Unknown, used or expired tokens and
deactivated accounts all get the same 410 `{ "error" }`. The link is marked used and the bcrypt hash set in one transaction
(`updateMany` where `usedAt` is null), so a second accept gets 410. 200 `{ "ok": true }`; the page then opens
`/login?password=set`. Audited as an update of the user (no password). Page: `/invite/{token}`.

#### POST /api/auth/forgot-password (no sign-in; OPS-11)
404 `{ "error": "Not found" }` unless `EMAIL_SERVER_HOST` and `NEXTAUTH_URL` are set. Body `{ "email" }`. Always 200
`{ "message": "If that address has an account, we've emailed a link to set a new password. It works once, for 30 minutes." }`:
the same for a known, unknown, deactivated or rate-limited address and for a malformed body. All work runs after the
response (`after()`), so timing doesn't depend on the address either: each request is stored in `PasswordResetRequest`
(user id or null, client IP from `clientIp`; no address), then, for an active account under both limits (3 an hour per
account, 10 an hour per IP, counted from those rows across processes; no lockout), older unused invitations for the person
expire, a new `Invitation` (sha256 only, `createdById` = the person, 30 minutes) is created, the link
`{NEXTAUTH_URL}/invite/{token}` is emailed and the request is audited (`Invitation` create, no token). Unknown addresses
leave no audit row. Page: `/forgot-password`. Accepting the link is `POST /api/invitations/accept`, which also sets
`User.passwordChangedAt`: sessions signed in before it end at their next refresh (within 5 minutes).

#### POST /api/v1/people/import
Centre admin, supervisor (and super admin, in their session's centre). Body `{ "csv", "mode": "dry-run" | "apply" }`. Columns:
`parent_name, parent_email, parent_phone (optional), student_name, student_email, date_of_birth (YYYY-MM-DD), school_year
(F or 0–12, optional)`, one row per student, at most 500 rows. 400 `{ "error" }` for an unknown or missing column, no rows or
too many. Otherwise each row: `{ "line", "name", "parent": "create" | "reuse", "student": "create" | "update", "error"? }`;
row errors: a field `personFields` refuses (missing, bad or future date), a bad school year, an email already in the file for
someone else, an email already used by someone of another role or centre ("The parent's email is already in use." /
"The student's email is already in use.": one message whatever the match, audit A-L8; a student in another centre is
never moved), a deactivated parent. A student already in this centre with that email is updated (name, date of birth, school year); a parent with that
email is reused. `dry-run` → 200 `{ "results" }`, saves nothing. `apply` → 422 `{ "error", "results" }` if any row has an
error, else 200 `{ "results", "newParents": [{ "id", "name" }] }`, all in one transaction, each create and update audited.
No invitations are sent; the import page offers "Send invitations to the N new parents" (the invite route, one by one).

### Absences

#### POST /api/v1/absences
A parent reports their child absent from an upcoming session. The attendance becomes `ABSENT` (note: "Reported by parent: …"), a catch-up package is created via `ensureCatchUpForAbsence`, the session's tutor is notified, and the change is audited. The centre comes from the session, never the body.

**Authorization:** `PARENT`, for their own child only (another family's child returns 404)

**Request Body:**
```json
{
  "sessionId": "session_id",
  "studentId": "child_id",
  "reason": "Sick today"
}
```
`reason` is optional, up to 300 characters. Sending `centreId`/`centerId` returns 400.

**Response (201):**
```json
{ "status": "ABSENT", "alreadyReported": false, "attendanceId": "...", "catchUpPackageId": "..." }
```
Reporting the same absence again returns 200 with `"alreadyReported": true` and changes nothing.

**Errors:** 400 invalid body, 401, 403 (not a parent), 404 (not your child or not enrolled), 409 (session started, completed or cancelled)

**Late / joining online (WF-14b):** optional `kind`: `"ABSENT"` (default), `"LATE"` (with optional `lateMinutes`, a whole number 5–120; minutes with any other kind is 400) or `"ONLINE"` (only a `HYBRID` session with a `meetingLink`, else 409). A notice is not a register mark: the record stays `PENDING` with `parentNotice` (`LATE` / `ONLINE`) and `lateMinutes`; `ONLINE` also sets `location: "ONLINE"`. No catch-up. 409 when the child is already reported absent or marked. Response 201 `{ "status": "PENDING", "notice": "LATE", "attendanceId": "...", "catchUpPackageId": null }`. The tutor is told (`ATTENDANCE_NOTICE`, with the expected arrival in centre time) and sees "Late ~15 min" / "Joining online" on the register, Today's Sessions and the live console. Reporting `ABSENT` over a notice clears it (and its place). Audited (`UPDATE AttendanceRecord`).

### Centre settings: supervisor money (D5)

#### GET /api/academic/centre-settings/supervisor-money
Whether supervisors in the caller's centre may see money (revenue KPIs, fees and invoices, transactions, approvals). Off by default.

**Authorization:** `CENTRE_SETTINGS_MANAGE` permission

**Response (200):**
```json
{ "supervisorCanSeeMoney": false }
```

#### PUT /api/academic/centre-settings/supervisor-money
Turns the switch on or off for the caller's centre (from the session). Audited.

**Authorization:** `CENTRE_SETTINGS_MANAGE` permission

**Request Body:**
```json
{ "supervisorCanSeeMoney": true }
```

**Response (200):** the saved value. **Errors:** 400 (not a boolean, or `centreId` in the body), 401, 403

### Centre settings: tutor student scope (AUD-logic-3)

#### GET /api/academic/centre-settings/tutor-student-scope
Whether tutors in the caller's centre see only their own students. Off by default: a tutor reads every student in the centre.

**Authorization:** `TUTOR_STUDENT_SCOPE_MANAGE` permission (centre admin, supervisor, super admin)

**Response (200):**
```json
{ "tutorsSeeOwnStudentsOnly": false }
```

#### PUT /api/academic/centre-settings/tutor-student-scope
Turns the switch on or off for the caller's centre (from the session; a super admin may pass `?centreId=`). Stored in
`Center.settings.tutorsSeeOwnStudentsOnly`. Audited (`UPDATE CenterSettings`, with the client IP).

**Authorization:** `TUTOR_STUDENT_SCOPE_MANAGE` permission

**Request Body:**
```json
{ "tutorsSeeOwnStudentsOnly": true }
```

**Response (200):** the saved value. **Errors:** 400 (not a boolean), 401, 403 (another role, no centre, or `centreId` in the body)

**What the switch does.** One guard, `studentReadWhere(user)` / `canReadStudent(user, studentId)` in
`lib/tutor-student-access.ts`. On: a `TEACHER` reads only their own students (`tutorStudentWhere`: in one of their courses
or booked into one of their sessions that isn't cancelled; no time window, and a cover tutor's session counts). Centre
admins, supervisors, the assessor and super admin are never narrowed. Lists return fewer rows; a single student, or a
`studentId` filter, outside the scope answers 404. Routes: `GET /api/v1/homework` (list), `/api/v1/student-goals`
(+`[id]` GET/PATCH), `/api/v1/tutor-notes` (+`[id]` GET), `/api/v1/student-traits`, `/api/v1/tutor-stars`,
`/api/v1/assessments`, `/api/v1/awards?includeRedemptions=true`,
`/api/v1/award-redemptions` (+`[id]` GET/PATCH), `/api/v1/promotion-tests/[id]/attempts`,
`/api/v1/student-placements/bulk` (per-item "Student not found"), and `GET /api/academic/sessions/[sessionId]` (another
tutor's session → 404). Pages: the student record, assessment, report and promote pages, the Assessment Grid and Rewards to
hand out. Unchanged (already the tutor's own): session routes that check the session's tutor, `PATCH /api/catchups/[id]`,
the marking queue, and the write routes that already use `isTutorsStudent` (homework assign, Starting Point checks, a
student's pass mark).

**One owner for every student read (AUD-simplify-7).** The same guard also decides students and parents: a student reads
only themselves, a parent only their own children, both in their own centre. The hand-written copies are gone, so these
answer **404** (not 403) for a student the caller may not read: `GET /api/v1/assessments`, `GET /api/v1/student-traits`,
`GET/PATCH/DELETE /api/v1/student-goals/[id]`, `GET /api/v1/tutor-notes/[id]` (families: `EXTERNAL` notes only),
`GET /api/v1/homework/[id]`, `GET /api/v1/tutor-stars`, `POST /api/v1/assessments`, `POST /api/v1/student-traits`, and the
own-child checks of `POST/DELETE /api/v1/absences`, `POST /api/v1/consents` and `POST /api/tickets` (Ask about this
session). Records that keep their own centre (`GET /api/academic/help-requests/[id]`, `GET /api/v1/student-placements/[id]`
and its `lesson-completions`) use `canReadStudentRecord`: staff of the record's centre keep reading it after the student
moves centre, a tutor needs the student to be theirs while the switch is on, families go through `canReadStudent`; else
404. With the switch on, a tutor now gets 404 for another tutor's student's homework, help request, placement and lesson
completions too.

### Centre settings: school terms (R2-4)

#### GET /api/academic/centre-settings/terms
The caller's centre's term dates for this year and next (centre time). A year the centre hasn't set comes from the built-in
NSW public school dates (eastern division) with `isDefault: true`.

**Authorization:** `CENTRE_SETTINGS_MANAGE` permission

**Response (200):**
```json
{ "years": [{ "year": 2026, "isDefault": true, "terms": [{ "term": 1, "start": "2026-02-02", "end": "2026-04-02" }, "…"] }] }
```

#### PUT /api/academic/centre-settings/terms
Saves one year's four terms into `Center.settings.terms[year]` for the caller's centre (from the session). Audited.

**Authorization:** `CENTRE_SETTINGS_MANAGE` permission

**Request Body:** `{ "year": 2027, "terms": [{ "term": 1, "start": "2027-02-10", "end": "2027-04-09" }, …4 terms] }`
(calendar days, inclusive; terms 1–4 in order, start ≤ end, no overlap, all inside the year)

**Response (200):** `{ year, terms, isDefault: false }`. **Errors:** 400 (invalid dates), 401, 403 (no permission, or `centreId` in the body)

---

## v2 Endpoints (2.0.0-beta.3)

### Supervisor overview export

#### GET /api/v1/supervisor-overview/export?period=week|term|year
The centre overview as a CSV download (`centre-overview-<period>-<date>.csv`): key figures, revenue and outstanding fees by month (only for roles that can see money, D5), progress vs expected level, tutor utilisation, marking backlog, every at-risk student and every unplaced student. Uses the same loader as `/dashboard/supervisor`, so the centre scope and money rules match the screen. Text cells that a spreadsheet could run as a formula are prefixed with `'`.

**Authorization:** `CENTER_SUPERVISOR`, `CENTER_ADMIN`, `FINANCE_ADMIN`, `SUPER_ADMIN` (own centre; SUPER_ADMIN all centres)

**Response (200):** `text/csv; charset=utf-8`. **Errors:** 401, 403, 500

### Guided tour (GD-3)

#### POST /api/users/tour
Marks the signed-in user's first-visit tour as seen (Skip, Finish or Escape). No body; it only ever writes the caller's own
`User.accessibilitySettings.tourSeenAt` (other keys are kept). Own preference, like the theme, so not audited.

**Authorization:** PARENT, STUDENT (other roles have no tour: 403)

**Response (200):** `{ "ok": true }`. **Errors:** 401, 403

---

## Lesson plans (LP-2)

#### GET /api/v1/lesson-plans/:lessonId
The lesson plan of a level lesson, as the caller's centre uses it: when the centre has its own active copy of a platform
lesson (same level, subject and lesson number), the copy and its plan are returned instead. Plans hold answers, so only
staff may read them.

**Authorization:** `TEACHER`, `ASSESSOR`, `CENTER_SUPERVISOR`, `CENTER_ADMIN`, `SUPER_ADMIN`. A centre-authored lesson of
another centre is 404 (a super admin may read any).

**Response (200):** `{ "lessonId", "title", "stepCode" | null, "plan": LessonPlan, "passage": string | null }` (`LessonPlan`
in `lib/curriculum/lesson-plan.ts`; `passage` is the reading passage the plan names). **Errors:** 401, 403, 404 (no such
lesson, another centre's lesson, or a lesson with no plan)

#### GET /api/v1/student-lessons/:lessonId (LP-3)
The online lesson for the signed-in student: the plan as `studentView(plan, revealed)` (never the support note or practice
answers; worked-example answers only with `revealed=1`). Query: `item` (optional) = the student's own plan item the lesson
was opened from.

**Authorization:** `STUDENT` only. The lesson must be in the student's centre (or a platform lesson; the centre's own copy
then replaces it) and either at the student's current level in that subject or on their own plan item (`item`).

**Response (200):** `{ "lessonId", "title", "plan": StudentLessonPlan }`. **Errors:** 401, 403, 404 (not theirs, or no plan)

#### POST /api/v1/student-lessons/:lessonId (LP-3)
- `{ "event": "OPENED", "planItemId" }`: notes in the work record that the student opened the lesson from that plan item
  (`LESSON_OPENED`, once per item). 409 when the session isn't running or the tutor ended it for the student.
- `{ "event": "TRY", "answer", "wrongSoFar", "planItemId"? }`: checks the **Try one** question (the first guided practice
  item). Response `{ "correct": true | false | null, "hint": boolean, "shown": string | null, "recorded": boolean }`: a
  wrong first try gets `hint`; the answer is `shown` once right, after the second wrong try, or when the computer can't
  judge it (`correct: null`). When finished and opened from a running plan item, `LESSON_TRY_DONE` is noted once
  (`recorded`); nothing is marked.

**Authorization:** as GET. **Errors:** 400 (unknown event, blank answer), 401, 403 (not a student, `centreId` in body),
404, 409

---

## Centre copies of level lessons (LP-5)

Leaders (`CENTER_SUPERVISOR`, `CENTER_ADMIN`; a `SUPER_ADMIN` for their home centre) change lessons for their own centre.
The centre always comes from the session; a `centreId` in the body is ignored. Tutors cannot edit (they suggest a change).
Every call is audited (`AgeAssessmentLesson`, with `clientIp`).

#### GET /api/v1/lessons/:lessonId, GET /api/v1/assessment-levels/:id, GET /api/v1/assessment-levels/:id/lessons
Any signed-in user; a centre's own lessons only to that centre. The lesson rows never include the lesson plan
(`contentData.lessonPlan`: practice answers, support note; 2.8.1); other `contentData` keys are kept. Staff read a plan
from `GET /api/v1/lesson-plans/:lessonId`; students get the answer-free view from `GET /api/v1/student-lessons/:lessonId`.

#### POST /api/v1/lessons/:lessonId/centre-copy
**Copy to my centre.** `lessonId` = an active platform lesson. Copies its title, fields, plan (`contentData.lessonPlan`, as
`lessonPlanOf` reads it) and its Quick Check exercises into a centre lesson with the same level, subject and number, which
then replaces the platform lesson for that centre only. `contentData.copiedFrom` keeps the platform lesson id and a
fingerprint of its plan, so the editor can say when the platform plan changed later. Upcoming work (TODO plan items in
the centre's SCHEDULED sessions) moves to the copy. A copy switched off earlier is brought back with fresh content.

**Response (201):** `{ "lessonId" }`. **Errors:** 401, 403 (not a leader, or no centre), 404 (not an active platform
lesson), 409 `{ "error", "lessonId" }` (the centre already has a copy)

#### DELETE /api/v1/lessons/:lessonId/centre-copy
**Use the platform version.** `lessonId` = the centre's own lesson. Switches it and its exercises off (never deleted: marked
work keeps its record) and moves upcoming TODO plan items back to the platform lesson.

**Response (200):** `{ "platformId": string | null }`. **Errors:** 401, 403, 404 (not an active lesson of the caller's centre)

#### PUT /api/v1/lessons/:lessonId/plan
**Save** the centre's own lesson. Body: `{ "title", "plan": LessonPlan, "quickCheck"?: string[] }`. The plan is checked
with `parseLessonPlan` within the lesson's minutes; `quickCheck` is the new wording of each Quick Check question, in
order (answers, options and hints are kept). Other `contentData` keys are kept.

**Response (200):** `{ "lessonId", "title" }`. **Errors:** 401, 403, 404 (platform lesson or another centre's: copy it
first), 400 `{ "error", "errors": string[] }`: every field problem, by path (`"teach.workedExamples[0].problem is required"`)

#### POST /api/v1/assessment-levels/:id/lessons (LP-5b: write a new lesson)
Creates or updates a level lesson; the owner is the caller's centre (a `SUPER_ADMIN` writes platform lessons, or a
centre's with `?centreId=`). Body: `{ "subject", "lessonNumber" (1–25), "title", "estimatedMinutes"?, "plan"?: LessonPlan,
"contentData"?, "exerciseIds"?, … }`. A plan (`plan`, or `contentData.lessonPlan`) is checked with `parseLessonPlan`
within `estimatedMinutes` (else the stored lesson's, else 45) and stored in `contentData.lessonPlan`, other keys kept. A
new number adds a lesson to the level for that centre only, so its promotion count grows by one (`withLessonsRequired`).
Writing over a row the centre switched off brings it back. Audited (create or update).

**Authorization:** `ASSESSMENT_LEVEL_MANAGE` (`CENTER_SUPERVISOR`, `CENTER_ADMIN`, `SUPER_ADMIN`).

**Response (201):** `{ "success": true, "data": AgeAssessmentLesson }`. **Errors:** 401, 403, 404 (no such level), 400
(`errors: string[]` for plan or title problems; also a bad subject, number or `estimatedMinutes`), 409.

A lesson the centre wrote is taken out of use with `DELETE /api/v1/lessons/:lessonId/centre-copy` (**Remove this
lesson**): the level then has one lesson fewer.

#### POST /api/v1/lessons/:lessonId/suggestions (LP-5c)
A tutor's **suggested change** to a lesson (leaders edit directly). `lessonId` = an active platform lesson or one of the
caller's centre. Body: `{ "title", "plan": LessonPlan, "quickCheck"?: string[], "note"?: string (≤ 500) }`, checked as
for `PUT …/plan`. Creates an `ApprovalRequest` of type `LESSON_SUGGESTION` (`resourceType` `AgeAssessmentLesson`,
`metadata` `{ lessonTitle, title, plan, quickCheck?, note? }`, centre from the session, expires in 30 days). Audited.

**Authorization:** `TEACHER`, `ASSESSOR` (others 403). **Response (201):** `{ "approvalId" }`. **Errors:** 401, 403,
404 (not visible to the centre), 400 `{ "error", "errors": string[] }`

Deciding it uses the approvals routes. `POST /api/governance/approvals/:id/approve` on a `LESSON_SUGGESTION` first checks
the suggestion still fits the lesson the centre uses (400 with the reason, nothing written, still pending), then writes
it to the centre's copy, copying the platform lesson first when the centre has none; the copy and the save are audited
as the approver. `POST /api/governance/approvals/:id/reject` (with `comments`) declines it; the lesson is not touched.

LP-15: both decision routes allow a `LESSON_SUGGESTION` only for someone who may decide it: `APPROVAL_APPROVE` and may
edit that centre's lessons (`canDecideSuggestion`: centre admin, supervisor, super admin). Others, a finance admin
included, get 403. Filing a suggestion notifies every active decider of the tutor's centre (`LESSON_SUGGESTION_RECEIVED`,
link `/dashboard/supervisor/governance/approvals?type=LESSON_SUGGESTION&id=…`); a decision notifies the tutor once
(`LESSON_SUGGESTION_DECIDED`, with the decision and `comments`, link `/dashboard/tutor/suggestions#<approvalId>`). A
suggestion whose lesson was switched off is refused on approve (400) and can still be declined. Tutors list their own on
`/dashboard/tutor/suggestions`.

## Homework (AUD-ui-1)

One prefix: `/api/v1/homework`. The `/api/academic/homework` routes and `POST /api/v1/homework/batch` are removed (the
POST below takes arrays). Both write routes need `HOMEWORK_MANAGE` (`lib/rbac.ts`: centre admin, supervisor, tutor,
super admin).

#### POST /api/v1/homework (changed)
Body `{ studentIds: string[], exerciseIds: string[], dueDate: "YYYY-MM-DD", notes?: string }`. Up to 30 students and 10
exercises (duplicates dropped, exercise order kept); a note up to 1,000 characters. The centre comes from the session (none
→ 403; `centreId` in the body → 403). `dueDate` is a day in the centre's zone, today or later (400 "Pick today or a later
day."); it is stored as 23:59 that day in the centre's zone. A `TEACHER` may set homework only for their own students
(`tutorStudentWhere`); leaders for any active student of the centre. Any other student → 404. Every exercise must be active
and usable by the centre (`usableExerciseWhere`), else 404. Creates one `HomeworkAssignment` per student (`exerciseId` = the
first exercise, `totalMaxScore` = the sum) with one `HomeworkExercise` row per exercise (`order` 0, 1, …). One audit row per
assignment; each student gets one `HOMEWORK_ASSIGNED` notification (link `/dashboard/student/homework`), and each student's
parent (`User.parentId`, not deactivated) one `CHILD_HOMEWORK_ASSIGNED` per child (link `/dashboard/parent`; NOT-11). No parent,
or a deactivated one → no parent notice. The notices never fail the request. Response 201 `{ data: { count, ids } }`. Parent, student, assessor or finance admin → 403.

#### GET /api/v1/homework · GET /api/v1/homework/[id] · PATCH /api/v1/homework/[id]
Unchanged, apart from PATCH checking `HOMEWORK_MANAGE` (the same roles as before). AUD-logic-3: for staff, the list
returns the students `studentReadWhere` allows (a tutor's own while the centre has "Tutors see only their own students"
on); a `studentId` outside that (or in another centre) is 404, no longer 403.

## Notifications (NOT-1)

#### POST /api/notifications · PATCH /api/notifications: removed
Neither had a caller in the app; POST let a signed-in user write any title, message and link to another user. Rows are now written
only on the server by `notify()` / `notifyAll()` (`lib/notifications-db.ts`), from templates in `lib/notifications.ts`. Mark one read
with `POST /api/notifications/[id]/read`, all with `POST /api/notifications/read-all`; `GET` and `DELETE` are unchanged.

#### Notification `type`
Every type has an in-app `link`. `HOMEWORK_ASSIGNED` (AUD-ui-1): a tutor set homework. `CHILD_HOMEWORK_ASSIGNED` (NOT-11): the same, to the child's parent. Removed (never sent): `HOMEWORK_SUBMITTED`, `HOMEWORK_GRADED`, `SESSION_STARTING`,
`SESSION_CANCELLED`, `PARENT_MESSAGE`, `TUTOR_NOTE`, `GOAL_ACHIEVED`, `AWARD_REDEEMED`, `AWARD_FULFILLED`.

---

## AUD-performance-4 changes (Tutor Home reads only what it shows)

#### GET /api/academic/tutor/my-day
- `todaySessions[]` is now `id`, `title`, `status`, `startTime`, `endTime`, `duration`, `sessionMode`,
  `physicalLocation` and `_count.studentEnrollments`. Removed: the other Session columns, `studentEnrollments`
  (with student email and avatar) and `attendanceRecords`.
- `helpRequests[]` is now `id`, `createdAt`, `message`, `student.name`, `exercise.title`, `session.title`.
- `stats.studentsNeedingAttention`: "absent last session" counts only the tutor's sessions that started in the last
  8 weeks (the same rule on My Students).

## AUD-security-5 changes (ended sessions keep their students and times)

#### POST /api/academic/sessions/[sessionId]/students
409 when the session is `COMPLETED` or `CANCELLED` ("This session has ended, so students can't be added to it.").

#### DELETE /api/academic/sessions/[sessionId]/students/[studentId]
Only undoes a booking made by mistake. 409, nothing deleted, when the session is not `SCHEDULED`, the student's part has
ended (`endedAt`) or been wrapped up (`wrapUpAt`), or the enrolment has a session report, outcomes, tutor notes, paper
work, exercise attempts, help requests, homework, presence or activity rows. A started session: end it for the student
instead (`POST .../students/[studentId]/end`).

#### PUT /api/academic/sessions/[sessionId]
On a `COMPLETED` or `CANCELLED` session, a TEACHER sending a different `title`, `startTime` or `endTime` gets 409 ("The
session has ended, so its times and title can't be changed. Ask a supervisor."). Values sent unchanged and other fields
(`recordingUrl`, `description`) pass. Centre leaders can still correct them; the audit row keeps the before and after.

---

## Review 2 changes (R2-12, admin screens)

#### PATCH /api/v1/courses/:id (new)
Body `{ "status": "DRAFT" | "PUBLISHED" | "ARCHIVED" }`. Super admin or centre admin; the course must be in the viewer's
centre (403 otherwise, a super admin any centre). Publishing a course with no lessons → 400
`{ "error": "A course needs at least one lesson before it is published. Add a lesson, then publish." }`. Unknown status → 400.
Audited (`Course`, before/after status). `centreId` in the body → 403.

#### POST /api/academic/classes · PATCH /api/academic/classes/:id
Who (AUD-simplify-6, `lib/rbac`): create `CLASS_CREATE`, edit and add a schedule rule `CLASS_UPDATE`, add or remove a member
`CLASS_MANAGE_MEMBERS`: centre admins and super admins; anyone else 403. A supervisor could create a class through the API
before (the screen was already admins only); now 403. In finance, governance and ticket routes a refused centre check now answers
`{ "error": "Forbidden" }` (was `"FORBIDDEN"`), and a body `centreId` `{ "error": "centreId cannot be provided in request body" }`.
`gradeMin` / `gradeMax` are school years: `0` = Foundation … `12` = Year 12, blank/null = no limit (numbers or numeric
strings). Outside that range → 400; From Year after To Year → 400 `"From Year must be the same as or before To Year."`. On
PATCH a single end is checked against the stored other end. Error words now say "tutor" and "centre".

---

## AUD-security-3 changes (one path decides a refund)

#### POST /api/governance/approvals/{id}/approve · …/reject (REFUND)
A `REFUND` request is decided through the refund itself (`approveRefund` / `rejectRefund`), which settles the request in the
same transaction: approve moves the money, reject sets `rejectionReason` to `comments`. 409 `"This request has no refund to
decide."` when no refund is linked; 409 `"This refund has already been decided on the Transactions page."` when the refund is
no longer PENDING (the request is left as it was); 403 when the caller asked for the refund, even if someone else raised the
request.

#### POST /api/governance/approvals/{id}/approve (other types)
`FEE_WAIVER`, `TUTOR_OVERRIDE` and `PAYROLL_EXCEPTION` have no effect in the app, so approving one is 409 `"This kind of
request can't be approved here: nothing in the app applies it. Decline it instead."`. `/reject` still declines them.
`comments` (both routes) must be text, trimmed, at most 500 characters (400).

#### POST /api/finance/refunds/[id]/approve · …/reject
A refund linked to an approval request settles that request (PENDING → APPROVED or REJECTED, reject with the reason) in the
same transaction.

#### POST /api/finance/payments · POST /api/finance/refunds
The balance write also requires the invoice still to be SENT, PARTIAL or OVERDUE, so a cancel between the check and the write
wins (400 `"Payment amount exceeds invoice balance, or the invoice is no longer open"`). `reference`, `notes` (payments) and
`reason` (refunds) must be text, at most 500 characters (400).

---

## OPS-12 changes (super admin across centres)

#### PUT /api/academic/centre-settings · …/terms · …/session-close · …/mastery-rules · …/session-reports · …/gamification · …/payment · …/supervisor-money · …/privacy
New optional query `?centreId=` (never in the body: `centreId` in the body is still 403). A super admin's write goes to
that centre and is audited with its `centreId`; unknown centre → 404 `{ "error": "Centre not found" }`. Any other role's
`?centreId=` is ignored (their own centre, via `getCentreIdForQuery`). Without it, the session's centre as before.

#### Pages (no API change)
`/dashboard/supervisor/fees`, `/dashboard/supervisor/transactions`, `/dashboard/supervisor/tickets` and
`/dashboard/supervisor/governance/audit` take `?centreId=` (a super admin: that centre, an unknown one = every centre;
anyone else: ignored). `/admin/settings` and `/dashboard/supervisor/today` take `?centreId=` as the picked centre (a super
admin; default the home centre). `/dashboard/supervisor/today` is now open to a super admin.

---

## OPS-13 changes (centre admins decide refunds)

#### POST /api/finance/refunds/[id]/approve · POST /api/finance/refunds/[id]/reject
`FINANCE_REFUND_APPROVE` now includes centre admins (finance admin, centre admin, super admin). Rules unchanged: 403 for
the caller's own request or another centre's refund (a super admin any centre). A refund that is no longer PENDING (for
example decided by someone else a moment earlier) now answers **409** `{ "error": "Refund is not in PENDING status" }`
(was 400). Audited as before.

---

## OPS-8 changes (refunds can be rejected)

#### POST /api/finance/refunds/[id]/reject
New. Body `{ reason }` (required, trimmed, at most 500 characters). Needs `FINANCE_REFUND_APPROVE` (finance admin, super admin),
like approving. 400 no reason, too long, `centreId` in the body (403) or the refund is no longer PENDING; 403 the caller asked for
the refund, or it is in another centre; 404 unknown refund. Sets `status` REJECTED, `approvedById` / `approvedAt` (the person who
decided, as the approvals reject route already did) and the new `Refund.rejectionReason` (migration
`20261212090000_refund_rejection_reason`). No money moves. Audited as `REJECT Refund` with the reason. Response
`{ refund: { id, status, rejectionReason } }`.

---

## Review 2 changes (R2-3, overdue invoices)

#### GET /api/finance/invoices
`status=OVERDUE` no longer matches a stored status: it returns invoices that are SENT or PARTIAL, have a balance above 0, and
whose due date is before the start of today in the centre's timezone. `status=SENT` also returns rows stored as OVERDUE before
migration `20261210090000_invoice_overdue_derived`. An unknown `status` is ignored (it used to reach the database and fail).
Invoices are never set to OVERDUE by the API; the enum value stays for old rows.

---

## Review 2 changes (R2-7, student goals)

#### POST /api/v1/student-goals · PATCH /api/v1/student-goals/:id
`goalText` is trimmed and must not be empty (max 500). `targetDate` is `YYYY-MM-DD`, today or later in the student's centre
timezone (400 otherwise); on PATCH `""` or `null` clears it. `category` is `ACADEMIC`, `PERSONAL`, `SKILL` or null.
PATCH: a student may set `isAchieved` on their own goal (true sets `achievedAt`, false clears it); a student earns no points for
it, staff confirming pays `GOAL_REACHED` once per goal. Students under 14 may only change `isAchieved`. Another student's goal → 404.

#### DELETE /api/v1/student-goals/:id
Now also a student aged 14+ for their own goal (was admins only). Another student's goal → 404; under 14 → 403.

---

## Edit a Level Test (AUD-ui-5)

#### PATCH /api/v1/promotion-tests/[id]
`PROMOTION_TEST_CREATE` (`SUPER_ADMIN`, `CENTER_ADMIN`, `CENTER_SUPERVISOR`, `TEACHER`). Body, all optional and nothing
else (any other key, such as `centreId` or `subject`, is 400): `title` (1–200), `description` (text or null),
`questions`, `totalMarks` (must equal the questions' marks; it is recomputed when `questions` is sent),
`passingScore` (whole number 1–100), `excellenceScore` (1–100, not under the pass mark), `timeLimit` (1–300 minutes),
`isAutoGraded`, `isActive` (booleans). Each question needs a unique `id`, `text`, `marks` 1–100 if given, and two or more
`options` for multiple choice with `correctAnswer` one of them; `hint`, `hints` and `explanation` are refused (students
read the test). Rules: `lib/academic/level-test-edit.ts`.
- Platform test (`centreId` null): `SUPER_ADMIN` edits it in place. A centre user editing it gets their centre's copy
  (centre from the session): `201` with `copiedFrom` when the copy is new, `200` when a switched-off copy is brought
  back; the copy starts from the platform test with the edit on top and is active. `isActive: false` here is 400. When
  the centre already has an active copy: 409 with `copyId` (edit the copy).
- A centre's own test: edited in place by its centre's staff. Another centre's test: 404.
- `409` when `questions`, `totalMarks`, `passingScore` or `excellenceScore` would change while an attempt at the test
  is `PENDING` and not graded. Recorded attempts are never changed.
- Audited (`AgePromotionTest`, update or create of the copy) with the client IP; the questions and description are
  never logged.

#### POST /api/v1/promotion-tests (AUD-logic-4)
Same permission and ownership: `SUPER_ADMIN` creates a platform test (or a centre's with `?centreId=`); anyone else
creates their own centre's test (centre from the session), which supersedes the platform test for that centre. Body:
`assessmentAgeId`, `subject` (`ENGLISH`, `MATHEMATICS`, `SCIENCE`, `STEM`, `READING`, `WRITING`), `title`, `questions`
(required), plus the PATCH fields above, under the same rules (`validateLevelTestCreate`); any other key, such as
`centreId`, is 400. Defaults: pass 70, excellence 90, time 60 minutes, not marked automatically, active. `201
{ success, data }`; 404 unknown level; 409 when the owner already has a test for the level and subject. Audited with the
client IP; questions never logged.

---

## Level Test integrity (AUD-security-6, audit C-M1, C-L1, C-L2)

#### POST /api/v1/promotion-tests/[id]/attempts
Staff only (`SUPER_ADMIN`, `CENTER_ADMIN`, `CENTER_SUPERVISOR`, `TEACHER`); `studentId` is required. A `STUDENT` now gets
403 (it could resubmit until a pass). `409` when an earlier attempt for this placement and level is still waiting to be
marked (`PENDING`, not graded), when the last `FAILED` attempt at this level is under `PROMOTION_RETRY_COOLDOWN_HOURS`
(24) old, or when the placement was already promoted. The check, the attempt and the promotion are one transaction
that locks the placement row, so a double submit leaves no `PENDING` orphan. Rules: `lib/academic/promotion-attempt.ts`.

#### Paper-marked Level Tests (AUD-logic-2)
`POST /api/v1/promotion-tests/[id]/attempts` takes an optional `percentageScore` (0–100; otherwise 400) for a test that is
not auto-graded. When the person recording owns Level Test marking in the centre (no assessor, or a centre leader),
that score decides the attempt at once: `score` (on the test's `totalMarks`), `percentageScore`, `outcome` by the test's
`passingScore`/`excellenceScore`, and a pass promotes, pays XP and sends `ASSESSMENT_PROMOTED`, as for an online test.
Otherwise (a tutor, with an assessor in the centre) the attempt stays `PENDING` with that score, shown in the queue as
the tutor's paper score. Releasing a `PROMOTION` mark with `POST /api/v1/marking-queue/marks` now decides it the same way
(the rubric total, or the tutor's score when the rubric is left blank); the audit entry's `afterState` carries the
`outcome`. If the placement has moved level since, the result is recorded and nobody moves. Shared path:
`lib/academic/promotion-attempt-db.ts` (`applyPromotion`, `settlePaperAttempt`).

#### GET /api/v1/promotion-tests/[id]/attempts · GET /api/v1/student-placements/[id]
For students and parents each answer is `{ questionId, answer }` only: no `isCorrect`, `marksAwarded` or
`correctAnswer` (`publicAttempt`). Staff see the marking as before.

#### GET /api/v1/promotion-tests/[id]
Students and parents get the questions through `publicQuestions()` (no `correctAnswer`, `hint`, `explanation` or other
answer-key field).

---

## AUD-security-9 changes (validation and audit gaps, audit Lows)

- **Every API write** (`POST`/`PUT`/`PATCH`/`DELETE` under `/api/`): `proxy.ts` answers **403** `{ "error": "Cross-site request refused" }` when the browser's `Origin` names a host other than the request's `Host` (or the public URL in `NEXTAUTH_URL`). Requests without `Origin` (scripts, server to server) are unchanged.
- `POST /api/finance/fee-plans`, `PUT /api/finance/fee-plans/[id]`: `amount` must be more than 0 with at most 2 decimal places; `name` ≤ 120 characters, `description` ≤ 1000, `currency` a 3-letter code, `frequency` and `status` their enum values; `applicableCourses` / `applicableClasses` lists of ids of the plan's centre. **400** otherwise.
- `DELETE /api/finance/fee-plans/[id]`: never deletes. A plan with no active invoices is **archived** (`status: "ARCHIVED"`), audited as an update. Response `{ "message": "Fee plan archived", "feePlan" }`. Still 400 while it has active invoices.
- `GET /api/v1/help-requests`: **403** for `FINANCE_ADMIN` and `ASSESSOR` (only super admin, centre admin, supervisor and tutor read the queue). `GET /api/academic/help-requests/[id]`: **404** for them.
- `POST /api/v1/help-requests`: `helpText` is optional text of at most 2000 characters (**400** otherwise).
- `POST /api/academic/sessions/presence`: **409** `"Your tutor has finished this session for you."` unless the session is `LIVE` and the student's part has not ended. Nothing is logged and no time is added.
- `PATCH /api/catchups/[id]` (student): a student starts a catch-up before finishing it (`PENDING`/`OVERDUE` → `COMPLETED` is **400** for students). Staff may still close one that was never started.
- `DELETE /api/v1/absences`: only an absence the parent marked themselves (`markedById`) can be taken back. Once the centre re-marks it, **409** "The centre recorded this absence", whatever the note says.
- `PATCH /api/academic/sessions/[sessionId]/mode`, `POST /api/academic/sessions/manage` (`meetingLink`), `PUT /api/academic/sessions/[sessionId]` (`recordingUrl`): links must be `http`/`https` (**400** otherwise). `recordingUrl: ""` clears the link.
- `PATCH /api/academic/sessions/[sessionId]/students/[studentId]`: `notes` text ≤ 2000, `completed` a boolean, `courseId`/`lessonId` text or null, `exerciseContent`/`assessmentData` at most 50,000 characters of JSON (**400** otherwise).
- `GET /api/v1/tutor-notes/[id]`: **404** for `FINANCE_ADMIN`, as the list already refuses them.
- `POST /api/v1/tutor-notes`: a `courseId` must be a course of the student's centre (**404** otherwise).
- `PATCH /api/v1/homework/[id]`: `totalScore` above the homework's maximum is **400**; `feedback` is text of at most 2000 characters.
- `PATCH /api/users/me`: `name` 1–100 characters, `bio` ≤ 1000, `languagePreference` a language code, `themePreference` and `ageTier` their enum values, `dateOfBirth` a valid date (**400** instead of 500).
- `POST /api/academic/classes`: a super admin's class is created in its tutor's centre.
- `POST /api/v1/lessons/:lessonId/suggestions`: **409** when the same tutor already has a waiting (not expired) suggestion for that lesson.
- `POST /api/lesson-builder` and `GET /api/v1/assessment-export` are audited (`Lesson` create/update; `AssessmentExport` with the row count). The export lists only the students the caller may read (`studentReadWhere`), like the grid.
- Audit rows: `POST /api/academic/attendance/bulk` now records the client IP; the session students and session mode routes record the session's centre (not the caller's).

## AUD-security-7 changes (student writes after marking or the session's end)

#### POST /api/v1/student-placements/[id]/lesson-completions
- Student: may write only while the completion is `NOT_STARTED`, `IN_PROGRESS` or `NEEDS_REVISION` (or doesn't exist).
  Otherwise **409** `"This lesson has been handed in or marked, so it can't be changed now."`, row unchanged and no notice.
  The update is conditional, so a mark saved between the read and the write also gives 409. A student's `sessionId` is ignored.
- Grader: **400** for `score` that isn't a number from 0 to the row's `maxScore` (100 when new), `feedback` that isn't text,
  `timeSpentMinutes` that isn't a whole number ≥ 0, or a `sessionId` not in the placement's centre. `COMPLETED` is checked
  by `markBlock` like `MARKED`/`NEEDS_REVISION` (403/409). `timeSpentMinutes` and `sessionId` left out keep their values.

#### POST /api/v1/exercises/[id]/start
With `sessionEnrollmentId`: **409** when the enrolment has ended (`"Your tutor has finished this session for you."`) or
the session isn't `LIVE` (`"The session is not running"`). Nothing is created or recorded.

#### POST /api/v1/exercises/[id]/submit
**400** for more than 500 `answers`, a `timeSpent` that isn't a number ≥ 0, or `questionTimes` that isn't a list (≤ 500).
An attempt whose enrolment has ended (or whose session isn't `LIVE`) is still saved and graded, but writes no
`EXERCISE_SUBMIT` work record and leaves the session's plan items as they are. Homework attempts are unaffected.

---

## Review 2 changes (R2-1, promotion readiness)

#### PATCH /api/v1/student-placements/[id]
No longer sets `readyForPromotion` on its own when `lessonsCompleted >= 25`. Readiness is set only by an explicit
`readyForPromotion` in the body or by `refreshLessonProgress` after a lesson is marked (every active lesson of the level for the
placement's centre, each at or above the student's pass mark). `lessonsCompleted` now means lessons **mastered** at the current level.

#### POST /api/v1/student-placements/[id]/lesson-completions · POST /api/v1/marking-queue/marks · POST /api/academic/sessions/[sessionId]/wrap-up
Unchanged requests. The recount after a MARKED / COMPLETED lesson uses the rule above; a wrap-up Advance on the level's last lesson
no longer moves the placement past it.

---

## v2 Changes (2.0.0-beta.9: WF-13/WF-5, polish and sessions nobody started)

#### POST /api/finance/fee-plans
`currency` defaults to `"AUD"` when the body leaves it out (was `"USD"`); the column default is AUD too (migration `20261209120000_fee_plan_currency_aud`). Existing plans keep their currency.

#### GET /api/finance/fee-plans
`?status=` is applied only when it is a `FeePlanStatus` (`ACTIVE`, `ARCHIVED`); anything else is ignored instead of failing with 500.

#### Notifications (`GET /api/notifications`)
Two new `type` values from the daily job `job:remindUnresolvedSessions`: `SESSION_UNRESOLVED` (to the tutor; `link` `/dashboard/tutor/sessions/[id]`, `data.sessionId`) and `SESSIONS_UNRESOLVED_CENTRE` (to centre admins and supervisors once a session is 24 h past its end; `link` `/dashboard/supervisor/today`, `data.count`).

AUD-performance-6: each row now has only `id`, `type`, `title`, `message`, `link`, `read`, `priority`, `createdAt` and `settledAt` (no `userId`, `data` or `updatedAt`). Still the newest 50, newest first; `count` unchanged.

---

## v2 Changes (2.0.0-beta.9: WF-14, a parent's view of a session)

- `DELETE /api/v1/absences` (PARENT): body `{ sessionId, studentId }`. Takes back the parent's own absence report ("Reported by parent…"). 400 bad body or `centreId` sent; 403 not a parent; 404 not their child or not booked into the session; 409 the session has started (or is LIVE / past), the absence was recorded by the centre, or nothing to withdraw. The record goes back to unmarked, the untouched catch-up is withdrawn (`withdrawCatchUpForAttendance`), and the record is deleted unless a started catch-up still hangs on it. Response `{ withdrawn, catchUpWithdrawn, recordRemoved }`. Notifies the tutor (`ABSENCE_WITHDRAWN`); audited (`DELETE AttendanceRecord`). WF-14b: also takes back a late / joining-online notice before the start (the `PENDING` record is deleted; tutor told with `ATTENDANCE_NOTICE`).
- `POST /api/tickets`: `type` and `priority` are validated (400). Parents may raise `GENERAL` (shown as "Question") or `COMPLAINT` only (403 otherwise). New optional `sessionId` + `studentId` (parents only; 400 from staff): the server writes the subject ("Question about Jane's session on Wed 9 Dec · 4:00 PM") and an opening line naming child, session and tutor, assigns the ticket to the session's tutor and notifies them (`TICKET_ASKED`). 404 when the child isn't theirs, isn't booked, or the session is in another centre. Description 10–1500 characters.
- `POST /api/tickets/[id]/comments`: a reply that isn't internal and isn't by the ticket's creator notifies the creator (`TICKET_REPLY`, linking to their own tickets page).

## OPS-10 changes (moderation and the tutor's second opinion)

A draft `WorkMark` sent to moderation (`moderation: true`) no longer holds the item: any other person who may mark it gets
no 409 from `POST /api/v1/marking-queue/claim` or `POST /api/v1/marking-queue/marks`. Opening it (`claim`) answers
`{ claimed: false }` and leaves the first marker's draft as it is; saving or releasing records the saver as the marker. A
released mark is never re-marked (409, unchanged).

#### POST /api/v1/marking-queue/flag
New. TEACHER only (403 otherwise). Body `{ kind: "LESSON" | "HOMEWORK", itemId }` (400 for another kind or a `centreId` in the
body). 404 when the item isn't in this tutor's queue; 409 when it is already marked, the centre has no assessor, or another
tutor holds it. Saves (or turns the tutor's open draft into) a DRAFT `WorkMark` with `moderation: true` and the tutor as
marker, which moves the item to the assessor. Audited (`UPDATE WorkMark`, `afterState.moderation: true`). Response
`{ flagged: true }`.

---

## v2 Changes (2.0.0-beta.9: WF-11, marking ownership)

Ownership rule (`lib/marking/ownership.ts`): a centre with no `ASSESSOR` user → every item is the tutor's; otherwise paper, promotion tests and any item whose draft is flagged for moderation → the assessor; other level lessons and homework → the tutor. The owner role marks; a centre admin, supervisor or super admin may mark either. A draft `WorkMark` by someone else holds the item while that person may still mark it.

#### POST /api/v1/marking-queue/claim
Opening an item to mark. Body `{ kind: "PAPER" | "HOMEWORK" | "LESSON" | "PROMOTION", itemId }` (no `centreId`: 400). A `TEACHER` may claim only items in their own queue; others need `MARKING_QUEUE_VIEW`. The owner role gets an empty draft `WorkMark` (or takes over a draft whose marker's role no longer owns the item); leaders don't claim on opening. Audited as `UPDATE WorkMark` when a claim is taken.
- 200 `{ claimed: boolean }` · 400 bad kind/item or `centreId` sent · 401 · 403 another role owns it, or not marking staff · 404 not in the tutor's queue / not in the centre · 409 `{ error: "Being marked by <name>.", markerName }`, already marked, or someone opened it at the same moment

#### GET /api/v1/marking-queue
Items now carry `owner` (`TUTOR` | `ASSESSOR`), `claim`, `strand` and `work` (the answer review for online lessons and homework). An `ASSESSOR` gets only the assessor's items; leaders get all. R2-11: the filter is applied in `loadQueue(centreId, role)`, so `counts` and `kpis` here match the queue page and My turnaround.

#### POST /api/v1/marking-queue/marks
The release is checked against the work's own rubric (lesson strand, else subject) on the server; the body's scores are shape-checked only. Auto-marked work (an auto score recorded) may be released with an unscored rubric: the auto score is the mark. New errors: 403 `The tutor checks this work.` (an assessor on a tutor-owned item), 409 `Being marked by <name>.`

#### PATCH /api/academic/paper-work/[id] · PATCH /api/v1/homework/[id] (grading) · POST /api/v1/student-placements/[id]/lesson-completions (MARKED / NEEDS_REVISION)
Refuse with 403 when the assessor owns the item (e.g. a tutor marking paper at a centre with an assessor) and 409 when someone else's draft holds it; a successful mark clears the draft claim.

---

## v2 Changes (2.0.0-beta.9: WF-12, parent gaps)

#### GET/PUT /api/academic/centre-settings/payment
`CENTRE_SETTINGS_MANAGE` (centre admin; super admin for their centre). GET → `{ payment }`. PUT body
`{ accountName, bsb, accountNumber, bpayBillerCode, reception }` (all strings; empty clears a method). Bank transfer needs all of
account name, BSB (6 digits, stored as `062-000`) and account number (4–10 digits), or none; BPAY biller code 4–10 digits;
reception up to 300 characters. Saved in `Center.settings.payment` (other settings kept), audited as `UPDATE CenterSettings`.
400 invalid · 403 other roles, or `centreId` in the body.

#### Parent invoice page (`/dashboard/parent/payments/[id]`)
Server page, not an API: only an issued invoice of the signed-in parent's own child (404 otherwise). Shows the balance to pay
and each way to pay from the invoice centre's `settings.payment`, with the invoice number as the reference.

---

## v2 Changes (2.0.0-beta.9: WF-3f, session reports)

- `POST /api/academic/sessions/[sessionId]/wrap-up`: saves a `SessionReport` per student (AWAITING_REVIEW, or RELEASED at once when the centre's `reviewSessionReports` is false, which notifies the parent). 409 when that student's report is already RELEASED.
- `PATCH /api/academic/session-reports/[id]` (CENTER_ADMIN, CENTER_SUPERVISOR, SUPER_ADMIN; own centre): body `{ familyNote?: string | null, release?: true }`. 400 nothing to change / bad types / note over 2000; 404 not found or another centre; 409 already released (or released by someone else meanwhile). Release sets `releasedAt` / `releasedById`, creates a `SESSION_REPORT_READY` notification for the parent and emails them. Audited (`SessionReport`).
- `PUT /api/academic/centre-settings/session-reports` (CENTRE_SETTINGS_MANAGE): `{ reviewSessionReports: boolean }` → `Center.settings.reviewSessionReports`. Audited.

---

## v2 Changes (2.0.0-beta.9: WF-6/WF-8, one-tap presence and console states)

#### POST /api/academic/sessions/[sessionId]/attendance
Each record may carry `location: "IN_ROOM" | "ONLINE"` (stored on `AttendanceRecord.location`; another value → 400). Absent, Excused and Cancelled clear it; Present or Late without one keeps what was recorded. The live console's one-tap presence (In room / Online / Not here) and "Mark late" post here. While the session is `LIVE`, an Absent mark makes no catch-up; the response's `catchUpsAtEnd` counts them, and they are made when the session ends.

#### GET/PUT /api/academic/platform-settings/mastery-rules
Super admin only (WF-3g). The organisation's band per rule: PUT `{ passMark: { min, max }, timeFactor: { min, max } }` (pass mark whole % 10–100, time factor 0.5–4 in steps of 0.1, min ≤ max, else 400) → `PlatformSetting` `masteryRules`, audited. Default 80–100 % and 1.5–2×; the minimum is the standard every centre starts at.

#### GET/PUT /api/academic/centre-settings/mastery-rules
`SESSION_CLOSE_SETTINGS_MANAGE`. GET → `{ organisation, band, override, rules }`. PUT `{ passMark: number | null, timeFactor: number | null }` (null = the organisation's minimum); allowed from 80 % of the organisation's minimum up to its maximum, else 400. Stored in `Center.settings.masteryRules`, audited.

#### GET/PUT /api/academic/students/[studentId]/mastery-rules
The student's tutor (`isTutorsStudent`), centre admin, supervisor, super admin; another centre's student → 404. GET → `{ centre, band, override, rules }`. PUT `{ passMark, timeFactor }` (null = the centre's); allowed 50 % either side of the centre's value, never above the organisation's maximum, else 400. Stored in `AcademicProfile.masteryRules`, audited. The wrap-up suggestion (`suggestOutcome`) uses the student's rules.

#### POST /api/academic/attendance/bulk
While the session is `LIVE`, Absent makes no catch-up yet; `results.catchUpsAtEnd` counts them.

#### PUT /api/academic/sessions/[sessionId]
`status: "COMPLETED"` (End for all) also makes the catch-ups for absences marked while the session ran, each audited as `CREATE CatchUpPackage` by the tutor. The session-expiry job does the same (not audited, like the other scheduled jobs). `POST /api/v1/absences` (parent-reported) still makes its catch-up at once.

---

## v2 Changes (2.0.0-beta.9: WF-3e, outcome drives the next plan)

- `POST /api/academic/sessions/[sessionId]/wrap-up`: an outcome changed to ADVANCE completes the level lesson (`AgeLessonCompletion` COMPLETED, `sessionId`), moves the active placement's `currentLessonNumber` on (not past 25) and re-points the student's next SCHEDULED plan items of that lesson (TODO, not carried) to the next lesson; changed away from ADVANCE undoes it. REPEAT and CONTINUE leave the placement.
- `POST /api/v1/exercises/[id]/check`: records the first verdict per question in `ExerciseAttempt.firstTry` (`[{questionIndex, correct}]`); the response is unchanged.

## v2 Changes (2.0.0-beta.9: WF-3d, carry-over)

- `POST /api/academic/sessions/[sessionId]/wrap-up`: in the same transaction, items left TODO / IN_PROGRESS in lessons marked CONTINUE are copied (`carriedFromId`) to the start of the student's next SCHEDULED session's plan in the centre; copies from an earlier save that nobody started are removed first.
- `POST /api/academic/sessions/manage`: a new session's plans start with each student's waiting Continue work.
- `PATCH /api/academic/plan-items/[id]`: 409 "The wrap-up is saved, so this plan can't change" when the session is COMPLETED and the enrolment's wrap-up is saved.

## v2 Changes (2.0.0-beta.9: WF-3c, reopen)

`POST /api/academic/sessions/[sessionId]/reopen`, body `{}` (the session) or `{ "studentId": "..." }` (one student).
- Who: the session's tutor within `reopenMinutes` of the end (`closeSettingsFor`), or a centre leader (CENTER_ADMIN / CENTER_SUPERVISOR of the centre, SUPER_ADMIN) with no time limit. Others → 403 (another centre too).
- Session: must be COMPLETED → LIVE; brings back the enrolments ended at the latest `endedAt` and not wrapped up. Past the planned end, `endTime` moves to now.
- One student: the session must be LIVE; clears `endedAt` / `endedById`.
- 409: not ended, wrap-up saved, window passed ("Ask a supervisor"), wrong session status, or changed meanwhile. 400: `studentId` not a string.
- Response: `{ reopened: string[] (enrolment ids), until: ISO | null }`. Audited (`Session` or `StudentSessionEnrollment`).

---

## v2 Changes (Unreleased: WF-10b, class schedule and room change)

Same check and 409 bodies as WF-10 below.

#### POST /api/academic/classes/[id]/schedule
Every occurrence of the new rule is checked for the class's tutor and its `ACTIVE` members (one query over the rule's span, then
each date). A tutor clash on any date → 409 `canOverride: false`, `error` naming each clashing session with its date and time; nothing
is written (rule and sessions are created in one transaction). A student clash → 409 `canOverride: true` unless the body has
`allowOverlap: true`; then 201 `{ success, data, warnings }` and the audit records `overlapAccepted`. Dates the class already has a
session at the same start are skipped, as before. Generated sessions have no room, so no room check.

#### PATCH /api/academic/sessions/[sessionId]/mode
When the result is `PHYSICAL` with a `physicalLocation`, the room is checked at the session's time (not against the session
itself) → 409 `canOverride: false` naming the clashing session. Only the room is checked; `ONLINE` has no room.

---

## v2 Changes (2.0.0-beta.9: WF-10, booking conflicts)

Nobody is booked into two sessions at once. The check (`findConflicts` in `lib/tutoring/booking-conflicts.ts`) looks at the
same centre's sessions that are not `CANCELLED`, leaving out the session being edited. Two sessions clash when one starts
before the other ends (back-to-back is fine). A session with no `endTime` ends at start + `duration`, else start + 60 minutes.
Rooms match on `physicalLocation` (trimmed, case-blind); online sessions have no room.

- **Tutor or room clash**: blocks. 409 `{ error, blocking: string[], warnings: string[], canOverride: false, conflicts }`;
  `error` names the clashing session and its time in the centre's zone, e.g. `The tutor is already teaching “Maths — Years 3–5” Mon 7 Dec, 4:00 pm–5:30 pm.`
- **Student clash**: 409 `{ error, warnings, canOverride: true, conflicts }` (e.g. `Jane Smith is also in “…” …`) unless the body
  has `allowOverlap: true`; with it the write goes ahead, the response includes `warnings`, and the audit entry records `overlapAccepted`.
- `conflicts` = `{ tutor: Clash[], room: (Clash & { room })[], students: (Clash & { studentId, studentName })[] }`, `Clash` = `{ sessionId, title, start, end }`.

#### POST /api/academic/sessions/manage
Checks the tutor, the room (unless `ONLINE`) and every student in `studentEnrollments`. New body field `allowOverlap?: boolean`.
Success (201) `warnings` also lists accepted student overlaps.

#### PUT /api/academic/sessions/[sessionId]
When `startTime` or `endTime` is sent (and the session is not being cancelled or already cancelled), checks the session's tutor,
room and enrolled students at the new time. New body field `allowOverlap?: boolean`. 400 when the end is not after the start.
Status-only changes are not checked.

#### POST /api/academic/sessions/[sessionId]/students
Checks the student being added against their other sessions. New body field `allowOverlap?: boolean`. 201 includes `warnings`
when an overlap was accepted.

---

## v2 Changes (2.0.0-beta.8: WF-3b, session wrap-up and ending-sessions settings)

#### POST /api/academic/sessions/[sessionId]/wrap-up
Saves the wrap-up for students whose part of the session has ended (session `COMPLETED`, or the student's `endedAt` set). Body: `{ students: [{ studentId, familyNote?, outcomes: [{ ageLessonId: string | null, outcome: "ADVANCE" | "REPEAT" | "CONTINUE" | "NOT_ASSESSED", reason? }] }] }`, one outcome per level lesson in the student's plan (`null` = work without a level lesson). Replaces the students' earlier outcomes; `suggested` is computed on the server. Sets `wrapUpAt`, `wrapUpById`, `familyNote`. Audited as `UPDATE SessionWrapUp`.
- Allowed: the session's tutor until `wrapUpDays` after the session's end; a centre admin / supervisor of its centre at any time (super admin: any centre).
- 200 `{ wrappedUp: [enrollmentId], wrapUpAt }` · 400 malformed, a student not booked, an outcome missing or for a lesson not in the plan, Repeat without a reason, note over 2000 characters · 403 student, parent, another tutor · 404 unknown session or another centre · 409 the student's part hasn't ended, register not marked, or the tutor's window has closed

#### GET/PUT /api/academic/centre-settings/session-close
`SESSION_CLOSE_SETTINGS_MANAGE` (centre admin, centre supervisor). GET → `{ organisation, override, effective }`. PUT `{ reopenMinutes: number | null, wrapUpDays: number | null }` (null = use the organisation's; 1 up to the organisation's value, else 400). Stored in `Center.settings.sessionClose`, audited.

#### GET/PUT /api/academic/platform-settings/session-close
Super admin only. PUT `{ reopenMinutes: 1–60, wrapUpDays: 1–30 }` → `PlatformSetting` `sessionClose`, audited. Defaults 5 minutes and 7 days.

#### POST /api/academic/attendance/bulk
Also allowed for a centre admin or supervisor of the session's centre.

---

## v2 Changes (2.0.0-beta.7: WF-3a, end the session for one student)

#### POST /api/academic/sessions/[sessionId]/students/[studentId]/end
Ends one student's part of a **LIVE** session while the others keep working. Allowed for the session's tutor, or a centre supervisor / centre admin of its centre (super admin: any centre). Sets `StudentSessionEnrollment.endedAt` and `endedById` once, closes the student's open help request (`CANCELLED`), and audits `UPDATE StudentSessionEnrollment`.
- 200 `{ enrollmentId, endedAt }`
- 403 student, parent, finance admin, another tutor, another centre · 404 unknown session or student not in it · 409 session not LIVE, or already ended for that student

#### PUT /api/academic/sessions/[sessionId]
`→ COMPLETED` ("End session for all") also sets `endedAt` / `endedById` on every enrolment still open and cancels the session's open help requests, in the same transaction as the status change; a student ended earlier keeps their own time. The session-expiry check does the same with `endedById` null.

#### GET /api/academic/sessions/[sessionId] (security fix)
A **student** now receives only their own `studentEnrollments` and `attendanceRecords` row, and a **parent** only their children's. Before, both received every classmate's enrolment (tutor `notes`, `assessmentData`) and register row, with only the email removed. Staff responses are unchanged.

#### Student routes once ended for that student
`PATCH /api/academic/plan-items/[id]` (student), `POST /api/v1/help-requests` and `POST /api/academic/paper-work` (student) return **409** `"Your tutor has finished this session for you."`. Staff are unaffected.

#### Help requests and their notifications (NOT-10)
`POST /api/v1/help-requests` raises the request through `raiseHelpRequest` (`lib/help-requests-db.ts`): the request, its
work-record event and one `HELP_REQUEST` notification for the session tutor (data `{ helpRequestId, sessionId }`). Every
later change (`PATCH /api/v1/help-requests/[id]`, ending a session for one student or for all, the session-expiry check)
goes through `moveHelpRequests`, which marks that request's unread `HELP_REQUEST` notifications read for every recipient
in the same transaction once the status leaves `PENDING` (and sets their new `settledAt`, which `GET /api/notifications`
now returns; the bell shows **Done**). A reply alone does not. Responses are otherwise unchanged.
`PUT /api/academic/sessions/[sessionId]` moving a session off `SCHEDULED` marks its `SESSION_UNRESOLVED` notifications
read; deciding a lesson suggestion marks its `LESSON_SUGGESTION_RECEIVED` notifications read for every decider.

#### PATCH /api/v1/help-requests/[id]: changed meanwhile (AUD-security-4)
The change (status and/or reply) is written only while the request still has the status it was checked against. If it
was cancelled, resolved or moved in between (student cancel, ending the session for the student or for all, the expiry
check), the answer is **409** `{ "success": false, "error": "This help request changed meanwhile. Reload and try again." }`
and nothing is changed. A cancelled request is no longer reopened by a late "Helping now".

#### POST /api/v1/help-requests: one already open (R2-9)
When the student already has an open request (`PENDING`/`ACKNOWLEDGED`/`IN_PROGRESS`) in the session, the **409** now also
carries `"code": "HELP_ALREADY_OPEN"` (`lib/help-requests.ts`). Student pages treat it as "your tutor knows", not an error,
and word it by age band. The `error` text is unchanged.

#### POST /api/v1/exercises/[id]/submit: tries per question (R2-8)
Unchanged response; `data.attempt.itemSupport` (`[{questionIndex, wrong, shown}]`) is what the player's handed-in screen
reads to show "3 tries · answer shown". The tutor's marking view shows the same words per question (`reviewAnswers(…, itemSupport)`).

---

## v2 Changes (2.0.0-beta.6)

#### PATCH /api/academic/plan-items/[id]
A **student** setting a `COMPUTER` item that has an exercise to `DONE` now gets **409** (`"Finish the practice and hand it in first. If you can't, ask your tutor."`) unless an attempt for that exercise and session enrolment has been handed in (status other than `IN_PROGRESS`). Handing the exercise in still marks the item done by itself. Staff are unaffected; items without an exercise are unaffected.

#### POST /api/academic/attendance/bulk
Saving `PRESENT` or `LATE` for a student whose record was `ABSENT` withdraws the catch-up made for that absence while it is still `PENDING`. The response adds `results.catchUpsWithdrawn` (count) and `details.catchUpsWithdrawn` (`[{ catchUpPackageId, studentId, studentName }]`). Each withdrawal is audited as `DELETE CatchUpPackage`.

#### PUT /api/academic/sessions/[sessionId]
No change to the contract. `SCHEDULED → COMPLETED` and `SCHEDULED → CANCELLED` are now used by the "It ran" / "It did not run" buttons for sessions that were never started (tutor of the session, or a centre supervisor/admin of its centre).

#### Help requests
Open requests (`PENDING` / `ACKNOWLEDGED` / `IN_PROGRESS`) whose session is `COMPLETED` or `CANCELLED`, or was never started and is past its end + 15 minutes, are set to `CANCELLED` with `resolvedAt` by the session-expiry check (once a minute per server process) and by `npm run job:closeExpiredSessions`.

Pages: all dates and times in responses are unchanged (ISO, UTC). Screens format them in the centre's zone with `formatInZone()`.

## v2 Changes (2.0.0-beta.5)

#### GET /api/academic/tutor/my-day
Each stat is now the true total of what the page its tile opens lists:
- `stats.activeHelpRequests`: open requests (`PENDING`/`ACKNOWLEDGED`/`IN_PROGRESS`) in the tutor's sessions **and centre**, counted, not the length of the 20-item `helpRequests` list.
- `stats.pendingMarking` / `stats.markingPastSla` (new): the Marking Queue's totals (`countTutorMarking`): submitted level lessons + unmarked paper + submitted homework the tutor set or set on their courses.
- `stats.studentsNeedingAttention`: the tutor's students (`tutorStudentWhere`) with a red/amber My Students flag (asking for help, homework overdue, absent last session).
- `stats.sessionsToday` excludes cancelled sessions (they stay in `todaySessions`); `todaySessions` is held to the tutor's centre.
- Removed: `pendingMarking` (list), `studentsNeedingAttention` (list), `stats.completedSessions`, `stats.upcomingSessions`.

Pages: the tutor Home `/dashboard/tutor` reads this endpoint. `/dashboard/tutor/my-day` is now Today's Sessions, a server-rendered run-sheet (`lib/tutoring/run-sheet-load.ts`), and `/dashboard/supervisor/today` is the centre-wide version. Neither uses an API route.

## v2 Changes (2.0.0-beta.4)

#### GET /api/academic/tutor/my-day
`stats.totalStudents` and the level-vs-age chart now count the tutor's students as `tutorStudentWhere()` defines them: students in the tutor's courses **or** booked into the tutor's (non-cancelled) sessions, in the tutor's centre. This is the same list as `/dashboard/tutor/students`. Response shape unchanged.

---
