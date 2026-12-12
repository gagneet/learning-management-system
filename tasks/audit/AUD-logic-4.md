# AUD-logic-4: Add Promotion Test works (AUD-ui-5 report)

Status: In review: PR #250

## Goal
Super admin (platform tests) and centre leaders (their centre's tests) can add a Level Test from the level page, with
the same question editor and rules as editing one (AUD-ui-5), under the ownership rules of `lib/academic/curriculum.ts`.

## Findings (verified against master 2.11.0)
- The **Add Promotion Test** form (`/admin/assessments/[levelId]`, Promotion Tests tab) sent no `questions`, so
  `POST /api/v1/promotion-tests` always answered 400. Confirmed.
- On success it read `created.id` etc. where the route returns `{ success, data }`. Confirmed.
- Also found: the button showed to anyone who could open the page (the route then decided); the POST only checked
  `questions` was a non-empty array (hints/explanations, bad marks, a `totalMarks` that disagrees with the questions,
  pass mark 0, excellence under pass were all accepted); it ignored a `centreId` in the body rather than refusing it;
  defaults (60/85) differed from the schema's (70/90). Ownership was already right (`curriculumOwnerFor` +
  `canEditCurriculumRow`, audited with `clientIp`).

## Scope
- `lib/academic/level-test-edit.ts`: `validateLevelTestCreate` (level, subject, title and questions required; the rest
  through `validateLevelTestEdit`, so the same whitelist and rules), `TEST_SUBJECTS`.
- `POST /api/v1/promotion-tests`: validates with it; 400 for non-JSON; owner still from the session (`?centreId=` for
  the super admin only). GET's `where: any` typed.
- Screen: the old form is gone; **Add Promotion Test** opens `LevelTestEditForm` in create mode (a **Subject** picker
  offering only subjects the owner has no test for; button hidden when there are none or the user can't edit tests).
  A centre's new test replaces the platform one for that subject in the list.
- Guides (super admin, centre admin, supervisor), API reference, CHANGELOG.

## Tests (`tests/api/level-test-create.test.ts`)
- Neg: 401; 403 for parent, student and a leader with no centre; 400 with no questions (the old form's request),
  non-JSON, a body naming `centreId`; 404 unknown level; 409 when the owner already has a test (looked up by the
  session's centre).
- Pos: centre admin creates the centre's test (centre from the session, `{ data }` response, audit with IP and no
  questions); super admin creates a platform test (centre null).
- Edge: defaults 70/90/60 and active; pass mark over the default excellence refused; a paper-marked question with no
  answer allowed; hint, bad total and unknown subject refused.

## Left for the owner
- `TEACHER` still holds `PROMOTION_TEST_CREATE`, so a tutor can POST through the API (owner decision on AUD-ui-5 kept);
  the screen is leaders and super admin only.
