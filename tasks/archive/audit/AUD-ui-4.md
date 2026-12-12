# AUD-ui-4: Edit or delete a tutor note

Status: Done (2.11.0, PR #239)

## Goal
A tutor fixes or removes a note they wrote, from the student's record. Owner decision (AUD-simplify-3): build a screen for
every API-only feature. Report: `reports/simplify.md` M1 (`v1/tutor-notes/[id]` GET/PATCH/DELETE had no UI).

## Findings, checked against master (fa5a3b5)
- PATCH: any CENTER_ADMIN, CENTER_SUPERVISOR or SUPER_ADMIN could rewrite another tutor's note; no `canReadStudent` (a tutor
  kept to their own students could still edit a note on someone else's student); another centre answered 403 (tells it
  exists); empty or non-string `content` was accepted (`content: ""` saved an empty note). Audit with `clientIp` was
  already there (kept).
- DELETE: only admins (not the author, not a supervisor); same 403-for-another-centre and no `canReadStudent`.
- POST accepted any `content` type and any length.
- Where staff see notes: only the student record's **Notes** tab (`/dashboard/tutor/students/[studentId]?tab=notes`). The
  tutor console and wrap-up write notes but don't list them; the history page shows a count only.
- Session reports don't read `TutorNote`: the report stores its body and `familyNote` at wrap-up (`SessionReport`), so
  editing or deleting a note can never change a released report. Parents read `EXTERNAL` notes live (parent home, parent
  session page, student home).

## Decisions
- **Edit:** the author only (any staff role that writes notes). Leaders don't put words in a tutor's mouth.
- **Delete:** the author, or a CENTER_ADMIN, CENTER_SUPERVISOR or SUPER_ADMIN (an inappropriate or misplaced note).
- **Shared notes:** edits allowed; the family sees the new text. Staff see "edited" next to the date. Delete is a hard
  delete (no soft-hide column; no migration): the family stops seeing it at once. The work record's `TUTOR_NOTE` event
  only says "Tutor note added" and keeps working.
- **Audit:** the existing TC-10 rule stays: note text is never copied into the audit trail. Edits log visibility and text
  length before and after plus `contentEdited`; deletes log student, author, visibility and date. So a deleted note can't
  be recovered from the audit log (owner: say if you want the text kept).
- **Limits:** text trimmed, not empty, at most 5,000 characters, for POST too.
- Another centre, or a student the caller can't read: 404. Student, parent, finance admin, assessor: 403 before any lookup.

## Scope
`lib/tutor-notes.ts` (`canEditNote`, `canDeleteNote`, `parseNoteEdit`, `NOTE_WRITERS`, `NOTE_MAX`); PATCH/DELETE in
`app/api/v1/tutor-notes/[id]/route.ts`; POST validation; Edit and Delete (ConfirmButton, FormMessage) on each note in
`StudentProfileClient.tsx`; docs (tutor, supervisor, centre-admin guides; api.md; CHANGELOG).

## Tests (`tests/api/tutor-note-edit.test.ts`)
- neg: another tutor edits or deletes → 403; a centre admin edits → 403; another centre → 404; the author can't read the
  student (own-students switch) → 404; student, parent, finance admin → 403 with no lookup.
- pos: the author edits text and visibility (audited before/after, client IP, no text in the audit); the author deletes;
  a supervisor deletes another tutor's note.
- edge: empty text → 400, nothing written; a note on a session with a released report → only the note row is written.
