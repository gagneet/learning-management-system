# WF-14b: Say the child will be late, or will join online instead of in the room

Leftover from WF-14 ("Small options in the same dialog for hybrid sessions").

**Goal**: in the parent's report dialog for an upcoming session, choose one of
- **Absent** (as today: ABSENT record, catch-up, tutor told),
- **Late**, optionally by how many minutes (5 to 120),
- **Joining online** instead of in the room: only for a hybrid session that has an online link.

The tutor sees "Late ~15 min" / "Joining online" where it matters: the register, Today's Sessions (roster and a
"Told us" line) and the live console tile. Late never creates a catch-up (only absent does). Joining online pre-sets the
student's place on the register (`AttendanceRecord.location = ONLINE`, the WF-6 field), so the console groups them under
Online. The parent can take back any of the three until the session starts.

## Changes
- `AttendanceRecord.parentNotice` (`ParentNotice`: LATE / ONLINE) and `lateMinutes`; a notice leaves the status PENDING
  (not marked), so registers, counts and catch-up rules are unchanged. Migration `20261209140000_attendance_parent_notice`.
- `lib/absences.ts`: `validateAbsence` reads `kind` (ABSENT default, LATE, ONLINE) and `lateMinutes`; `noticeLabel()`
  (the chip's words, none once the student is marked absent or excused); `canJoinOnline()`.
- `POST /api/v1/absences`: LATE / ONLINE upsert a PENDING record with the notice (ONLINE also sets location), no catch-up,
  tutor notified (`ATTENDANCE_NOTICE`, with the expected arrival in centre time), audited. ABSENT clears a notice.
- `DELETE /api/v1/absences`: also takes back a notice (the PENDING record is removed); `withdrawCheck` accepts it.
- Parent: the dialog's three options; "Late ~15 min reported" / "Joining online reported" plus the take-back button
  on the Sessions page, the overview's next session and the session page.
- Tutor: chip on the register row, Today's Sessions roster and "Told us" check, live console tile.

## Tests (tests/api/parent-absence-notice.test.ts, plus additions to existing files)
- Negative: lateMinutes outside 5–120 or not whole → 400; lateMinutes with ABSENT → 400; unknown kind → 400; ONLINE on a
  non-hybrid session or one without a link → 409; LATE when the record is already ABSENT → 409; after the start → 409;
  another family's child → 404.
- Positive: LATE writes a PENDING record with parentNotice LATE and lateMinutes and never calls ensureCatchUpForAbsence;
  ONLINE sets location ONLINE; tutor notified with "about 4:15 pm"; audited with clientIp. DELETE removes a notice record.
- Edge: LATE without minutes ("Running late"); ABSENT over a LATE notice clears the notice and location; a notice on a
  student later marked Absent shows no chip; noticeLabel for each kind.
