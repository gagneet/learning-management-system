# Closing, resuming and reporting a session

Research for WF-3 (2026-12-08). Question from the product owner: the console should offer **End session for all** and, per
student, **End session**; both wrap the session up and hold its details so the same session can be resumed; the marking of
the session (comments on the questions answered) decides the outcome: the student repeats the lesson or moves on next time;
and a report is produced for the session.

## What comparable products do

| Product | How a lesson is closed | Per student | Report to the family | Source |
|---|---|---|---|---|
| Teachworks | "Complete lesson" after it has happened: adjust start/end, attendance status per student, internal notes, shared notes | Status and notes per student in a group lesson; an add-on sets one status for everyone, then exceptions | Shared notes are visible in the family's account or emailed; "Send notes" can be turned off so an admin reviews first; an "Unsent notes" filter lists what is waiting | [Completing lessons](https://intercom.help/teachworks-e2d272c6e669/en/articles/11472097), [Enhanced lesson completion](https://intercom.help/teachworks-e2d272c6e669/en/articles/15555872-enhanced-lesson-completion-add-on), [Viewing lesson notes](https://intercom.help/teachworks-e2d272c6e669/en/articles/15556454-viewing-lesson-notes) |
| TutorCruncher | Planned → Awaiting confirmation → Complete; a daily reminder chases lessons not yet marked complete | One report per student | A setting can require a written report before a lesson can be marked complete; reports can wait for admin approval before the client sees them | [Lesson statuses](https://help.tutorcruncher.com/en/articles/14183043-lesson-statuses), [Reports](https://help.tutorcruncher.com/en/articles/8225249-reports), [Lesson reports](https://help.tutorcruncher.com/en/articles/4843257-lesson-reports) |
| Bobbin (TutorCruncher AI) | Awaiting report → (Awaiting approval) → Complete: the session is "fully closed out" only when its reports have gone | Report per student | Emailed summary with a link to the full report | [Lessons](https://intercom.help/bobbin-355e87537201/en/articles/14742432-lessons) |
| Kumon | Work is marked and returned until it is fully correct | Advance or repeat is decided per student from accuracy **and** completion time against a standard for that worksheet set, plus the instructor's observation | Progress is reported by the instructor | [Repetition and its purpose](https://www.kumon.com/resources/?p=11691), [Individualised lesson planning](https://www.kumon.com/resources/how-does-kumons-individualized-lesson-planning-work/) |

Three things recur:

1. **Ending and closing are different moments.** The lesson stops at a time; it is *closed* when attendance, notes and the
   report are done. Products name the gap ("Awaiting confirmation", "Awaiting report") and chase it.
2. **The unit is the student, not the group.** Attendance, notes, report and outcome are per student even in a group lesson.
3. **Advance or repeat is a judgement on evidence** (accuracy and time against a standard), suggested by the system and
   confirmed by the teacher; and a review step before families see a report is a setting, not a rule.

## What AetherLearn has today

- `Session.status`: SCHEDULED, LIVE, COMPLETED, CANCELLED. COMPLETED is final (`SESSION_TRANSITIONS`); nothing reopens it.
- `StudentSessionEnrollment`: `completed` (unused by the console), `joinedAt`, `leftAt`, `notes`, `activeMs`.
- `SessionPlanItem` per student: TODO / IN_PROGRESS / DONE / SKIPPED, with started and completed times and planned minutes.
- `ExerciseAttempt` (answers per question, score, time per question) linked to the enrolment; `PaperWork` photos.
- `AgeLessonCompletion.status`: NOT_STARTED, IN_PROGRESS, SUBMITTED, MARKED, NEEDS_REVISION; each level lesson has a pass mark.
- `WorkMark` (rubric scores, feedback, draft/released, moderation) for marking; `TutorNote` with INTERNAL / EXTERNAL visibility.
- Nothing ties these into "what happened for this student in this session" or "what happens next".

## Proposal

### 1. Two ends, one wrap-up

- **End session for [student]** (on the student's console panel): that student's part stops. Their screen says the session has
  finished for them; `leftAt` is set; their tile moves to a "Finished" group. Used when a student leaves early, has done
  everything, or the tutor wants to mark one student's work while the rest keep going.
- **End session for all** (header): ends it for everyone still open, after the confirmation added in beta.6.
- Both open the same **wrap-up** for the students concerned: register (pre-filled from presence), what each did (plan items,
  attempts, paper), outcome per lesson, a note for the family. The session is *ended* at once and *closed* when the wrap-up is
  saved, so "ended, wrap-up outstanding" is visible on Today's Sessions and Today in the centre, like a register not marked.

### 2. Resume

Two different things are called resume:

- **Reopen**: the tutor ended by mistake or the group comes back after a break. Allowed for the session's tutor or a centre
  leader until the wrap-up is saved (or for N minutes), audited: COMPLETED → LIVE for the session, or clearing `leftAt` for one student.
- **Continue next time**: the work was not finished. Unfinished plan items are *held*: the next session's plan for that student
  starts with them ("carried over from Tue 8 Dec"), or the tutor sends them as homework. Nothing is lost when a session ends.

### 3. Outcome per student per lesson

One of: **Advance** (mastered: next lesson next time), **Repeat** (same lesson again, with the tutor's reason), **Continue**
(not finished: carry over), **Not assessed** (absent, or tutor-led only).

The system suggests; the tutor confirms. Suggested rule, in the Kumon pattern, using data already stored:

- Advance when the lesson's exercises are at or above the lesson's pass mark **and** time on the computer items is within
  1.5× the planned minutes (the factor the console already uses for "stuck").
- Repeat when below the pass mark after the tutor-led item, or when first-try accuracy is under a centre threshold although
  the final score passed (WF-7 keeps first-try results for this).
- Continue when plan items are TODO or IN_PROGRESS at the end.
- Written work and rubric-marked work wait for the mark: outcome "pending marking" until `WorkMark` is released; the marker's
  comments per question or criterion are what the report quotes.

The outcome drives the next plan: `generateSessionPlans` picks the same lesson for Repeat, the next for Advance, and puts
carried items first for Continue. An outcome is recorded with who decided it and can be changed until the report is released.

### 4. Session report

Per student, built from the wrap-up, not typed from scratch: attended (and how: in the room / online, late), what they worked
on, results in plain words (no XP), the tutor's note, the outcome and what happens next session, stars given. Released to the
parent (Sessions → the session → Report; a notification; later email). A centre setting "review reports before families see
them" holds them for a supervisor, as Teachworks and TutorCruncher allow. The same data gives the supervisor a session
summary (who attended, outcomes, unfinished work, marking still due).

### Data model (one migration)

- `StudentSessionEnrollment`: `endedAt`, `endedById`, `wrapUpAt` (null = wrap-up outstanding).
- `SessionOutcome`: enrolment, level lesson (nullable), `outcome` (ADVANCE / REPEAT / CONTINUE / NOT_ASSESSED), `suggested`
  (what the rule proposed), `reason`, decided by / at, centre.
- `SessionReport`: enrolment (unique), body (structured JSON + the tutor's note), status DRAFT / AWAITING_REVIEW / RELEASED,
  released by / at, centre.
- `SessionPlanItem.carriedFromId` for carried-over items.
- `Center.settings.tutoring`: `reviewReports` (boolean), `firstTryThreshold`, `reopenMinutes`.
- No new `Session.status` value: "ended, wrap-up outstanding" is derived (COMPLETED and an enrolment with `wrapUpAt` null),
  so every existing status check keeps working.

## Decisions needed from the product owner

1. ~~Reopen window: until the wrap-up is saved, or a fixed number of minutes (15?) — and may a supervisor reopen later?~~
   **Decided 2026-12-08:** a fixed window after the session closes, default **5 minutes**, configurable for the organisation as a whole; a supervisor can override it for their centre, down to 1 minute.
2. ~~Is the wrap-up required to close a session, or can a tutor skip it (it then shows as outstanding)?~~
   **Decided 2026-12-08:** not required. A skipped wrap-up shows as outstanding and can be done later, until an expiry set per organisation (a supervisor can override it for their centre).
3. Advance rule: are the pass mark and the 1.5× time factor right as the default suggestion? Should a centre be able to change them?
4. ~~Repeat: the same exercises again, or a parallel set at the same lesson?~~
   **Decided 2026-12-08:** the same lesson with the same exercises.
5. ~~Reports: released at once by default, or held for review by default?~~ Emailed, or in the parent's account only at first?
   **Decided 2026-12-08:** held for supervisor review by default; the supervisor can edit a report before releasing it to parents. Reports are in the parent's account **and emailed** on release (decided 2026-12-08).
6. ~~Carry-over: into the next booked session automatically, or offered to the tutor in the planner?~~
   **Decided 2026-12-08:** automatically into the student's next booked session, first in the plan.
7. ~~May a student who "ended" rejoin on their own, or only when the tutor reopens them?~~
   **Decided 2026-12-08:** only when the tutor (or a centre leader) reopens them.

**Where the settings live (decided 2026-12-08):** an organisation-wide default that a super admin edits (one platform settings record), and a per-centre override in Centre Settings. For the reopen window the centre value may be anything from 1 minute up to the organisation's value.

## Slices

See `tasks/archive/workflow/WF-3-end-of-session.md` (WF-3a to WF-3f).
