# WF-3b: Session wrap-up, and the session-closing settings (done in 2.0.0-beta.8)

Part of [WF-3](WF-3-end-of-session.md). Design: `docs/research/session-close-and-resume.md` §1, §3.
Decisions used: 1 (reopen window, stored here, used by WF-3c), 2 (wrap-up optional, outstanding until an expiry), 7 and the
settings rule (organisation default by a super admin, centre override by a centre admin or supervisor, never above the
organisation's value). Decision 3 is still open: the suggestion uses a fixed pass mark of 80% and the console's 1.5× time factor.

## Goal

When a session has ended (for everyone, or for one student), the register page becomes the **wrap-up**: register pre-filled
from presence, what each student did, an outcome per lesson (suggested, the tutor confirms) and a note for the family. Saving
it closes the student's part of the session. A skipped wrap-up shows as outstanding on Today's Sessions (today and earlier
days) and in Today in the centre, until the expiry.

## Changes

- **Settings** (`lib/tutoring/close-settings.ts`): `reopenMinutes` (default 5, 1–60) and `wrapUpDays` (default 7, 1–30).
  Organisation value in `PlatformSetting` (key `sessionClose`, super admin, `/api/academic/platform-settings/session-close`);
  centre override in `Center.settings.sessionClose` (`/api/academic/centre-settings/session-close`, new permission
  `SESSION_CLOSE_SETTINGS_MANAGE` for centre admins and supervisors). A centre value above the organisation's is refused on
  save and capped on read (the organisation can lower its value later). Centre Settings → "Ending sessions"; supervisors
  can open Centre Settings and see only that section.
- **Schema**: `StudentSessionEnrollment.wrapUpAt`, `wrapUpById`, `familyNote`; `SessionOutcome` (enrolment, level lesson
  or none, `outcome` ADVANCE / REPEAT / CONTINUE / NOT_ASSESSED, `suggested`, `reason`, decided by / at, centre). Enrolments
  of sessions already Completed are stamped wrapped up by the migration, so the old sessions don't all turn outstanding.
- **Suggestion** (`suggestOutcome`, `lib/tutoring/wrap-up.ts`): not attended → Not assessed; plan item still to do → Continue;
  paper not marked yet → no suggestion (waiting for marking); latest attempts ≥ 80% and computer time within 1.5× planned →
  Advance; otherwise Repeat; tutor-led only → Not assessed.
- **API** `POST /api/academic/sessions/[sessionId]/wrap-up`: the session's tutor (within `wrapUpDays` of the end) or a centre
  leader (any time). Each student's register must be marked first. Repeat needs a reason. Outcomes replace earlier ones;
  `suggested` is computed on the server. Audited.
- **Register page**: on an ended session it is titled "Wrap-up", pre-marks Present for students who joined and are not
  marked, shows what each did (items done, score) and the outcome per lesson, and saves register and wrap-up together.
- **Run-sheet**: after a completed session, "Wrap-up: N outstanding" (or "Wrap-up done"); Today in the centre counts
  "Wrap-ups outstanding"; Today's Sessions lists earlier days' outstanding wrap-ups until they expire.

## Tests (written first)

- Negative: another tutor, a student, a parent → 403/404; session still live and student not ended → 409; register not
  marked → 409; Repeat without a reason → 400; lesson not in the student's plan → 400; tutor after the expiry → 409; supervisor
  without the permission can't set the organisation value; centre value above the organisation's → 400.
- Positive: tutor wraps up → outcomes replaced, `wrapUpAt` set, audit; suggestion rules; settings read with defaults,
  centre override, cap; run-sheet check and centre count.
- Edge: student ended early while the session is still live can be wrapped up; centre leader after the expiry can; an
  organisation value lowered below a centre's override caps it; absent student → Not assessed.

## Not in this slice

Reopen (WF-3c, uses `reopenMinutes`), carry-over (WF-3d), the outcome driving the next plan (WF-3e), the parent report
(WF-3f). Plan items stay editable after the wrap-up until WF-3c decides the lock.
