# AUD-simplify-7 One owner for "may this user read this student"

**Status (2026-12-12):** In review: PR #265 (branch `aud-simplify-7`).

## Goal
Finding M5 (`reports/simplify.md`): the STUDENT-self / PARENT-own-child / staff-same-centre check was written out by
hand in about ten routes, next to (or instead of) the AUD-logic-3 guard. Replace every copy with the owner,
`studentReadWhere` / `canReadStudent` in `lib/tutor-student-access.ts`, and register it as a repolens concept
(`student-read-access` in `docs/repolens/canonical_owners.yaml`, detect: a hand-written `parentId === user.id`).

Rule: every route gives the **same or a stricter** answer per role. Any route that becomes less strict is a bug.
FINANCE_ADMIN keeps whatever its role gate gave it (owner decision): the owner gives it the centre, as before.

## What the code said (verified 2026-12-12)
- M5 is right. Two of the listed routes are gone since the audit: `v1/students/[id]/{assessments,next-content}`
  (AUD-simplify-2) and `academic/homework/[id]` (AUD-ui-1; its copy lived on in `v1/homework/[id]`).
  `v1/award-redemptions/[id]` was already moved onto `redemptionWhere` by AUD-logic-3 (no change here).
- AUD-logic-3 had **added** `canReadStudent` after the copies instead of replacing them, so the copies still decided
  families, and four reads ignored the tutor switch altogether: homework `[id]`, help request `[id]`, placement `[id]`
  and its lesson completions.
- Four more copies M5 didn't list: `tutor-stars` GET, `consents` POST, `tickets` POST (Ask about this session), and the
  parent check in the assessment report page.
- Help requests and placements carry their own `centreId`. Help request reads are deliberately by the record's centre
  (UX-3: staff keep a request after the student moves centre; `tests/api/help-requests.test.ts`). `canReadStudent` alone
  would have dropped that, so these use a third owner function, `canReadStudentRecord(user, { centreId, studentId })`:
  the record's centre for everyone; families and an own-only tutor also through `canReadStudent`.

## Change to the owner
`studentReadWhere` for STUDENT and PARENT now also requires the viewer's centre (no centre: nobody). Every hand-written
copy except goals `[id]` GET, tutor note `[id]` GET, homework `[id]` GET, tutor stars and absences already did, so the
owner now matches them. Lists that use the owner for families (homework, goals, notes, redemptions, awards) only lose a
child in another centre, which can't happen through the app (families are created in the centre).

## Per copy: old rule vs new
Status codes: the old copies mostly answered 403; now everything the caller may not read is 404 (no probing).
"Switch" = the centre's "Tutors see only their own students".

| Copy | Old rule | New rule | Verdict |
|---|---|---|---|
| `GET /api/v1/assessments` | SA: any id (even not a student). STUDENT: self. Others: student in own centre; PARENT also own child; TEACHER also canReadStudent (switch) | `canReadStudent` | Same; SA now 404 for a non-student |
| `GET /api/v1/student-traits` | byte-identical to the above | `canReadStudent` | Same; SA stricter |
| `POST /api/v1/assessments` | staff roles; non-SA student in own centre, then canReadStudent | staff roles; `canReadStudent` | Same |
| `POST /api/v1/student-traits` | staff roles; student role; non-SA own centre, then canReadStudent | staff roles; student role; `canReadStudent` | Same |
| `GET /api/v1/student-goals/[id]` | STUDENT self; PARENT own child, **no centre check**; staff own centre + canReadStudent; SA any | `canReadStudent` | Stricter (parent held to centre) |
| `PATCH /api/v1/student-goals/[id]` | STUDENT self; staff own centre + canReadStudent; SA any | `canReadStudent` | Same |
| `DELETE /api/v1/student-goals/[id]` | SA any; CENTER_ADMIN own centre; STUDENT self | `canReadStudent` (role gate unchanged) | Same |
| `GET /api/v1/tutor-notes/[id]` | PARENT: EXTERNAL + own child, no centre; STUDENT: EXTERNAL + self; staff own centre + canReadStudent; SA any | families EXTERNAL only; everyone `canReadStudent` | Stricter (parent held to centre) |
| `PATCH/DELETE /api/v1/tutor-notes/[id]` (`noteToChange`) | non-SA student's centre = own, then canReadStudent | `canReadStudent` | Same |
| `GET /api/academic/help-requests/[id]` | STUDENT self, no centre check; PARENT record centre + privacy switch + own child; staff record centre, **tutor switch ignored**; SA any | `canReadStudentRecord` + parent privacy switch | Stricter: switch applies; a student who moved centre no longer reads the old centre's requests |
| `GET /api/v1/homework/[id]` | STUDENT self; PARENT own child, no centre; staff own centre (no centre: fail closed), **tutor switch ignored**; SA any | `canReadStudent` | Stricter: switch applies, parent held to centre |
| `GET /api/v1/tutor-stars` | STUDENT self, PARENT own child (no centre), STAFF (not FINANCE_ADMIN) own centre; then canReadStudent | same role gate (FINANCE_ADMIN still out); `canReadStudent` | Same; parent held to centre |
| `GET /api/v1/student-placements/[id]` | permission gate; record centre; STUDENT self; PARENT own child; staff centre, **tutor switch ignored** | permission gate; `canReadStudentRecord` | Stricter: switch applies |
| `GET …/[id]/lesson-completions` | as placement | as placement | Stricter: switch applies |
| `POST/DELETE /api/v1/absences` | PARENT only; own child (no centre) | PARENT only; `studentReadWhere` (own child in centre) | Stricter (centre) |
| `POST /api/v1/consents` | PARENT own child; CENTER_ADMIN/SUPERVISOR student in own centre; SA any | role gate unchanged; `studentReadWhere` | Same |
| `POST /api/tickets` (Ask about this session) | PARENT own child; session in parent's centre | `studentReadWhere`; session in parent's centre | Same |
| Page: assessment report | PARENT own child → else redirect; staff own centre → else redirect; then canReadStudent | `canReadStudent` → 404 | Same access; 404 instead of redirect |
| Pages: assessment, promote | staff-only role gate; non-SA own centre → redirect; then canReadStudent | `canReadStudent` → 404 | Same access; 404 instead of redirect |

Left as is: `lib/tutoring/paperActor` (who the user is to a paper enrolment: staff / student / parent; allowed in the
concept); the tutor student record page (it also refuses a super admin without a centre, stricter than the owner);
help request PATCH and homework PATCH (staff writes, centre-scoped, as AUD-logic-3 left them).

## Tests
`tests/api/student-read-owner.test.ts` (fake `user.count` over a three-student, two-centre fixture):
- per route (9 reads) × 13 cases: super admin another centre; centre admin same centre / **another centre (neg)**;
  supervisor with the switch on; tutor switch off / **switch on, another tutor's student (neg)** / switch on, own
  student; **tutor another centre (neg)**; parent own child / **another family (neg)** / **another centre's child (neg)**;
  student self / **classmate (neg)**.
- finance admin unchanged (centre yes, another centre no); assessor centre-wide with the switch on.
- edge: a record held by another centre is 404 even when the student is readable; a student who moved centre (old
  centre's staff keep help request and placement, the new centre's don't, an own-only tutor needs the student).
- edge: super admin asking for a non-student → 404.
- writes: another centre's admin can't add an assessment or a trait; goal PATCH/DELETE from another centre or another
  tutor's student (switch on) → 404, nothing written; absence report for another family's or centre's child → 404 before
  any enrolment read.
- `studentReadWhere` for parent / student includes the centre; no centre → nobody.
Existing tests updated where they pinned 403 or mocked the old lookups.
