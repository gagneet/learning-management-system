# Security part B: session lifecycle, reports, help requests, catch-ups, absences, attendance, plan items

Scope: app/api/academic/sessions/**, app/api/sessions/**, app/api/academic/session-reports/**, app/api/academic/help-requests/** (+ v1 re-exports), app/api/catchups/**, app/api/v1/absences, app/api/academic/attendance/**, app/api/academic/plan-items/**, app/api/academic/tutor/my-day, lib/tutoring/{session-end,session-expiry,wrap-up*,session-report*,outcome-progress}, lib/catchups.ts, lib/help-requests*.ts, scripts/*.ts jobs. Code reading only.

No High findings. No cross-centre leak was found: every [sessionId]/[id]/[studentId] route loads the row and checks its centre, and the teacher checks match.

## Medium

### M1. Session status change is not atomic, so a terminal state can be overwritten
- Where: app/api/academic/sessions/[sessionId]/route.ts:221-231 (the transition is validated against `existingSession.status`), :265-274 (`tx.session.update({ where: { id: sessionId } ... status })`, with no status in the where).
- Evidence: the check and the write are separate, and the write is unconditional. Two cases: a leader resolving "did not run" (SCHEDULED→CANCELLED) while the tutor presses Start (SCHEDULED→LIVE), or a Cancel racing with End for all or the expiry job. In each, the last writer wins. That can bring a CANCELLED session back to life, or turn a COMPLETED session (enrolments already ended, catch-ups already made at :336-349) into CANCELLED. Every other flip in this area is conditional: reopen :81, expiry :45, report release, plan items :105, catch-ups :84.
- Why: the session is left in a state its side effects don't match: catch-ups exist for a cancelled session, or a LIVE session is left with its students ended.
- Fix: when `status` changes, write with `updateMany({ where: { id, status: existingSession.status } })` inside the transaction. On count 0, answer 409 "changed meanwhile", then re-read for the response.

### M2. Removing a student from a session hard-deletes their work, released report included
- Where: app/api/academic/sessions/[sessionId]/students/[studentId]/route.ts:263-271 (`studentSessionEnrollment.delete`). The schema cascades from StudentSessionEnrollment to SessionOutcome (prisma/schema.prisma:622), TutorNote (:1771), ActivityLog (:1963), SessionPresenceLog (:2015), SessionPlanItem (:2372), PaperWork (:2408) and SessionReport (:2600).
- Evidence: there is no session-status, wrap-up or report check. The session's tutor (or any leader) can delete an enrolment of a COMPLETED session. The wrap-up outcomes, tutor notes, work record and the family's RELEASED report go with it. PaperWork rows are deleted, but the uploaded files stay on disk under UPLOAD_DIR/paper with no row pointing at them.
- Why: this is lost work and lost history. It breaks the house rule "Soft Deletes: use ARCHIVED, never delete", and a parent's report link starts answering 404.
- Fix: refuse (409) once the session is not SCHEDULED, or once the enrolment has `endedAt`, `wrapUpAt` or any SessionReport, PaperWork or AttendanceRecord. Removal should only apply to a booking made by mistake before the session runs.

### M3. Help request PATCH is not conditional on the status it validated
- Where: app/api/academic/help-requests/[id]/route.ts:163-171 (`ALLOWED_TRANSITIONS[existing.status]`), :193 (`moveHelpRequests(tx, { id: helpRequestId }, updateData)`).
- Evidence: the where has only `id`. Race: endForStudent / endOpenEnrolments / closeHelpForEndedSessions (lib/tutoring/session-end.ts:39,55; lib/tutoring/session-expiry.ts:71) or a student's cancel sets CANCELLED, and at the same moment the tutor's "Helping now" writes IN_PROGRESS. The request reopens from a terminal state, and its HELP_REQUEST notice is already settled. For a student ended one by one in a still-LIVE session, the request stays open, and the partial unique index then blocks that student from raising a new request, until the session ends. A RESOLVED request can likewise be overwritten to CANCELLED, which loses `resolvedBy` for the response-time stats.
- Fix: pass `{ id, status: existing.status }` as the where. If no id comes back, answer 409.

### M4. A tutor can move a completed session's times, which extends their own wrap-up deadline and rewrites what the parent sees
- Where: app/api/academic/sessions/[sessionId]/route.ts:233-259, 266-272. Times and title are written whatever the session's status (the only terminal guard is on `status`). The deadline is computed in app/api/academic/sessions/[sessionId]/wrap-up/route.ts:89-93 via `wrapUpDeadline(s)`, which is `sessionEnd(s) + wrapUpDays` (lib/tutoring/wrap-up.ts:155).
- Evidence: a TEACHER past the wrap-up window can PUT a later `endTime` on their COMPLETED session, and the "Ask a supervisor" lock (leaders only) reopens for them. `title` can also be changed after a report is RELEASED. The parent report page reads `session.title` live (app/dashboard/parent/reports/[id]/page.tsx:30).
- Fix: for COMPLETED/CANCELLED sessions, refuse changes to startTime, endTime and title (or allow them for leaders only).

## Low

### L1. Bulk attendance audit rows have no client IP
- app/api/academic/attendance/bulk/route.ts:152-162, 171-181, 186-196: `createAuditLog({...})` is called without `ipAddress: clientIp(request)`. The sibling route sessions/[sessionId]/attendance/route.ts:95 passes it.
- Fix: add `ipAddress: clientIp(request)` to all three calls.

### L2. Audit rows record the caller's centre, not the session's (wrong or null centre when a SUPER_ADMIN acts)
- sessions/[sessionId]/students/route.ts:312, students/[studentId]/route.ts:172 and :287, sessions/[sessionId]/mode/route.ts:197 all pass `user.centerId`. OPS-12 already fixed this in the session PUT (:331).
- Fix: pass `liveSession.centreId` / `existingSession.centreId`.

### L3. Help requests are readable by every staff role in the centre, FINANCE_ADMIN and ASSESSOR included
- app/api/academic/help-requests/route.ts:59-63 (`else if (user.role !== "SUPER_ADMIN") where.centreId = ...`) and [id]/route.ts:89-96. The list includes student email and the free-text message. The PATCH is limited to HELP_STAFF_ROLES (lib/help-requests.ts:30), but the GETs are not.
- Fix: in both GETs, refuse roles outside HELP_STAFF_ROLES (and STUDENT/PARENT as now).

### L4. helpText is not validated
- app/api/academic/help-requests/route.ts:166, 262: `message: helpText` has no type or length check. A non-string gives a 500, and a very large string is stored and shown in the tutor's inbox.
- Fix: require a string or null, at most MAX_HELP_REPLY (2000) characters, and 400 otherwise.

### L5. Students can add presence time to sessions that are over
- app/api/academic/sessions/presence/route.ts:44-107: there is no check that the session is LIVE or that the enrolment has no `endedAt`. A student can keep sending HEARTBEATs on any of their enrolments, which raises `activeMs` (shown on the tutor's live page) and writes SessionPresenceLog rows without limit.
- Fix: add `if (!studentCanWork(session, enrollment.endedAt)) return 409`, using the existing helper in lib/tutoring/session-end.ts:21.

### L6. A student can mark their own catch-up COMPLETED with no work and earn the badge
- components/catchups/transitions.ts STUDENT_MOVES `PENDING: ["IN_PROGRESS","COMPLETED"]`. app/api/catchups/[id]/route.ts:46-53, 100 then calls `awardBadgesFor`. The `catchup_on_time` badge (lib/rewards/badges.ts:36,45) counts it, and badges are never taken back.
- Fix: drop PENDING→COMPLETED for students (they must start first), or have staff confirm completion before it counts toward the badge.

### L7. A parent can withdraw a centre-confirmed absence
- lib/parent-session.ts:124 decides whether the parent made the report by matching the `notes` text (PARENT_NOTE regex). The register routes update with `notes: record.notes`, which is undefined when the tutor sends no note (sessions/[sessionId]/attendance/route.ts:109; bulk :133). So a tutor re-marking the same absence keeps the parent's note text, and the parent can still withdraw it before the start time.
- Fix: decide provenance from `markedById` (the parent's id), not the note text.

### L8. Session links accept any URL scheme
- sessions/[sessionId]/mode/route.ts:115-117 uses `new URL()`, which accepts `javascript:`. manage/route.ts:55 has no check, and the session PUT `recordingUrl` (:179, :273) has none either. These are rendered as `<a href>` in app/dashboard/tutor/sessions/[id]/page.tsx:187,193, components/tutoring/SessionListParts.tsx:84 and StudentWorkspace.tsx:241. React 19 blocks `javascript:` URLs in href, so this is defence in depth only.
- Fix: one shared `httpUrl()` check (http/https only), used by all three routes.

### L9. Students can be added to a session that has ended or been cancelled
- sessions/[sessionId]/students/route.ts:146-295 has no status check. A student added to a COMPLETED session gets an enrolment with no plan, `endedAt` null and a wrap-up owed. A student added to a LIVE session gets no plan (generateSessionPlans is not called).
- Fix: refuse 409 unless the status is SCHEDULED or LIVE.

### L10. A catch-up can be made for a student whose absence has just been corrected
- lib/catchups.ts:48-67: the function reads ABSENT, then creates the package. A Present/Late correction that lands in between finds no package to withdraw, so a stray PENDING catch-up is left for a student who attended. The window is short.
- Fix: in a transaction, re-check `attendanceRecord.status === "ABSENT"` before the create. Alternatively, the nightly job could withdraw PENDING packages whose record is no longer ABSENT.

### L11. Some notices don't follow the data
- `SESSIONS_UNRESOLVED_CENTRE` (scripts/remindUnresolvedSessions.ts:57-62) is not in SETTLED_TYPES (lib/notifications.ts:43). A leader keeps "N sessions not resolved" after they are resolved.
- `ABSENCE_REPORTED` stays unread after the parent withdraws the absence (app/api/v1/absences/route.ts:219); a second notice is added instead of settling the first.
- The reminder job also notifies deactivated leaders: line 57 has no `deactivatedAt: null` filter.
- Fix: add `deactivatedAt: null`. Settle ABSENCE_REPORTED (by attendanceId) on withdraw. Settle the centre count when it reaches 0.

### L12. Unvalidated JSON fields on the enrolment PATCH
- sessions/[sessionId]/students/[studentId]/route.ts:129-135: `updateData: any`. `exerciseContent`, `assessmentData`, `notes` and `completed` are written as received, with no type or size check, and `no-explicit-any` is broken in a file of the tutoring core.
- Fix: type `Prisma.StudentSessionEnrollmentUpdateInput`, check `completed` is a boolean, `notes` is a string ≤ 2000, and cap the JSON size.

### L13. The video token ignores session status and per-student end
- app/api/sessions/[id]/video/token/route.ts:53-65: an enrolled student whose part was ended (or whose session is COMPLETED/CANCELLED) can still get a join token while the Daily room exists.
- Fix: for students, require `studentCanWork(session, enrolment.endedAt)`.

## Checked and fine
- app/api/sessions/[id]/route.ts wraps the academic GET/PUT with no auth of its own; the delegate checks auth, centre, teacher ownership, student/parent participation (classmates' rows and emails stripped) and refuses FINANCE_ADMIN.
- Session create (manage): RBAC SESSION_CREATE, preventCentreIdInjection, tutor/students/class all checked against the session centre, teacher only for themselves, capacity lock, conflict check, audit with clientIp.
- Students add/list/patch/delete: centre and own-session checks, studentId resolved via the (sessionId, studentId) unique key, seat lock against overfill.
- End for one student: endForStudent is conditional (`endedAt: null`) and closes help in the same transaction. End for all: endOpenEnrolments runs in the same transaction as the status change. The expiry job re-checks LIVE, so a tutor's own End or Cancel in between wins.
- Reopen: tutor-only window from closeSettingsFor, leaders unlimited, never after the wrap-up is saved, conditional updates (`status: "COMPLETED"`, `endedAt`, `wrapUpAt: null`), end time moved so expiry doesn't close it again at once, audited.
- Wrap-up: tutor or leader of the centre; the deadline applies to tutors only; outcomes must match exactly the lessons worked; attendance must be marked; a RELEASED report blocks edits, both checked and re-checked inside the transaction (ReportReleasedError). applyAdvances is idempotent (only before≠after, and guarded by currentLessonNumber). Audited with clientIp.
- Session reports: leaders only, centre-checked, release is conditional on AWAITING_REVIEW so two reviewers release and notify once, edits after release are refused, and the parent page shows only a RELEASED report of the parent's own child (404 otherwise). notifyReleased re-reads status RELEASED and never throws.
- Attendance (per session): ATTENDANCE_MARK, validateCentreAccess, teacher only for own sessions, every studentId must be enrolled, statuses and locations whitelisted, no catch-up while LIVE (made at the end), Present/Late withdraws a PENDING package (conditional delete), audited with clientIp.
- Bulk attendance: tutor of the session or a leader of the same centre, only enrolled students.
- Catch-ups: one per attendance (unique on attendanceId, P2002 handled), tenant from the record, status flip conditional on the validated status, resource URLs http(s) only, notes length-capped, students only their own and only status moves, teachers only their own sessions. The overdue job uses the centre's timezone per centre.
- Parent absences: PARENT only, centreId refused in the body, own child only (404), future SCHEDULED sessions only, idempotent, the tutor is notified via notify(), audited with clientIp. Withdraw only before the start and only for a parent-made report (but see L7).
- Help requests: a student raises one only for their own enrolment, in their centre, while LIVE and not ended; one open request per student per session (DB partial unique index plus P2002 → 409); the exercise context must be in the student's plan; priority is staff-only; raise/move go through raiseHelpRequest/moveHelpRequests, which settle HELP_REQUEST notices in the same transaction; a student can only cancel; staff PATCH is limited to HELP_STAFF_ROLES and the centre; replies length-capped; parents gated by the centre privacy setting and own children.
- Plan items: student only their own COMPUTER/WRITTEN items while LIVE and not ended, "done" on computer practice requires a handed-in attempt, staff scoped (teacher own session), locked once wrapped up, status flip conditional, audited.
- Visits: canRunConsole and enrolment must belong to the session. Mode: SESSION_CREATE, centre and teacher checks, room conflict. by-date: teacher own, student and parent own rows only, centre-scoped, FINANCE refused, range capped. my-day: TEACHER only, session centre.
- Video create/delete: tutor or SUPER_ADMIN only, recording only with every guardian's consent, audited with clientIp.
- Jobs: generateCatchups skips LIVE sessions; closeExpiredSessions/closeHelpForEndedSessions conditional updates; reminders de-duplicated within 20 h.

## Proposed slices
- AUD-security-B1 (M1, M3): conditional status writes for the session PUT and the help PATCH. Tests: neg: concurrent CANCELLED then LIVE → second gets 409; pos: a normal transition still works; edge: a help request cancelled by endForStudent then tutor IN_PROGRESS → 409, stays CANCELLED.
- AUD-security-B2 (M2, L9): enrolment removal and adding only before or while the session runs. Tests: neg: DELETE on COMPLETED or wrapped-up → 409, nothing cascades; pos: DELETE on SCHEDULED works; edge: POST into COMPLETED/CANCELLED → 409.
- AUD-security-B3 (M4): freeze times and title of ended sessions for tutors. Tests: neg: TEACHER PUT endTime on COMPLETED → 409; pos: leader allowed (if chosen) / SCHEDULED move still works; edge: status-only PUT unaffected.
- AUD-security-B4 (L1, L2, L12, L4): audit IP and centre, input validation. Tests: bulk audit row carries ipAddress; SUPER_ADMIN cross-centre edit logs the session centre; non-string helpText/notes → 400.
- AUD-security-B5 (L3, L5, L13, L6, L7): role and lifecycle gates. Tests: FINANCE_ADMIN GET help → 403; heartbeat on ended enrolment → 409; video token for ended student → 403; student PENDING→COMPLETED catch-up → 400; tutor re-mark keeps the parent from withdrawing.
- AUD-security-B6 (L8, L10, L11): URL scheme helper, catch-up re-check, notice settling. Tests: `javascript:` meetingLink → 400; ABSENCE_REPORTED settled on withdraw; deactivated leader gets no reminder.
