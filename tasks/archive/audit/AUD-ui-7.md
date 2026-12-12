# AUD-ui-7: All Courses points to the Skill Map for English and Maths F–10

Status: In review: PR #245

## Goal
Owner decision (2026-12-12): **All Courses** (`/admin/courses`) shows no English courses because English and Maths
Foundation to Year 10 live in the Skill Map, not in courses. Keep courses as they are. Add a short note on All Courses
that says so and links to the Skill Map, for the roles that can open it.

## Findings (verified against master 2.11.0)
- `/admin/courses` admits `SUPER_ADMIN`, `CENTER_ADMIN`, `CENTER_SUPERVISOR`.
- `/admin/skill-map` (edit) is `SUPER_ADMIN` only; anyone else is redirected to `/dashboard`.
- `/dashboard/tutor/skill-map` (browse, papers) admits all staff, including centre admins and supervisors.
- `/admin/assessments` (**Assessment Levels**: level lessons, Level Tests) admits the same three roles as All Courses.
- So every role that reaches All Courses can open a Skill Map; no role needs the "no link" case.

## Scope
- `components/curriculum/SkillMapNote.tsx`: an info `Banner` ("English and Maths from Foundation to Year 10 are not
  courses: they are in the Skill Map." + "Level lessons and Level Tests are under Assessment Levels."), action
  **Open the Skill Map**: `/admin/skill-map` for the super admin, `/dashboard/tutor/skill-map` for centre admins and
  supervisors. Names from `TERMS`.
- `app/admin/courses/page.tsx`: the note above the list (shown with or without courses).
- Role guides: `centre-admin.md`, `super-admin.md` (supervisors have no **All Courses** card).
- No route, schema or seed change.

## Tests (`tests/api/skill-map-note.test.ts`)
- Positive: super admin gets `/admin/skill-map`, the Skill Map name and "English and Maths".
- Negative: centre admin and supervisor never get `/admin/skill-map` (it would redirect them); they get the staff Skill Map.
- Edge: every role also gets **Assessment Levels** and the Level Test name.
