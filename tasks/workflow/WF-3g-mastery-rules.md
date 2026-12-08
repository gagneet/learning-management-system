# WF-3g: pass mark and time factor (WF-3 decision 3)

**Decision (2026-12-08):** not fixed. Organisation, then centre, then the tutor per student, each inside the band the level above
allows.

| Level | Sets | Allowed |
|---|---|---|
| Organisation (super admin) | a minimum (the standard) and a maximum per rule | pass mark 10–100 %, time factor 0.5–4× |
| Centre (centre admin, supervisor) | its own value; blank = the organisation's minimum | 80 % of the organisation's minimum up to its maximum |
| Tutor, per student (the student's tutor, centre leaders) | the student's value; blank = the centre's | 50 % below to 50 % above the centre's value, never above the organisation's maximum |

Defaults: pass mark minimum 80 %, maximum 100 %; time factor minimum 1.5×, maximum 2×. Bounds are rounded inwards (pass mark to a
whole number, time factor to 0.1), so a value inside them is always within the band. Values stored earlier are clamped into the
current band when read, so tightening the organisation's band takes effect everywhere at once.

**Research.** A mastery bar of 80–90 % is where the evidence sits (Education Endowment Foundation / Evidence for Learning toolkit;
NZ ERO toolkit); one classroom comparison found 90 % no better than 80 % and less efficient. Kumon advances or repeats on time bands
around a standard completion time, with the instructor deciding in between, i.e. the time limit is a guide the tutor adjusts.
Extended-time adjustments for students with disability are conventionally 1.5× to 2× (NCCD-style "reasonable adjustments"), hence
the 2× default maximum. Per-student thresholds are not studied directly, so the band keeps them close to the centre's value.

**Changes**
- `lib/tutoring/mastery-rules.ts`: bands, reading, parsing, effective values (pure); `masteryRulesFor(centreId, studentIds)` (DB).
- Storage: `PlatformSetting` "masteryRules" (organisation), `Center.settings.masteryRules` (centre), `AcademicProfile.masteryRules`
  (student, migration `20261209143000_academic_profile_mastery_rules`).
- `suggestOutcome` takes the student's rules; the wrap-up shows "Pass 80 % · time 1.5×" per student.
- Routes: `GET/PUT /api/academic/platform-settings/mastery-rules`, `GET/PUT /api/academic/centre-settings/mastery-rules`,
  `GET/PUT /api/academic/students/[studentId]/mastery-rules`. All audited.
- UI: Centre Settings → Ending sessions ("Advance or repeat"); the tutor's student page ("Advance or repeat for this student").
- Not changed: the live console's "taking much longer than planned" alert stays at 1.5× (`STUCK_FACTOR`): it is a nudge to look,
  not a judgement on the student.

**Tests** (`tests/api/mastery-rules.test.ts`)
- Negative: centre value below 80 % of the organisation minimum, or above its maximum → 400; student value outside ±50 % of the
  centre's → 400; organisation min > max → 400; a tutor not teaching the student → 403; a student in another centre → 404;
  a parent/student → 403.
- Positive: defaults give 80 % / 1.5×; a centre at 70 % (org 80) is allowed; a student at 40 % (centre 80) is allowed; blank resets
  to the level above; `suggestOutcome` advances at 70 % with a 70 % pass mark and repeats past the student's time factor.
- Edge: stored values outside a tightened band are clamped; rounding of bounds (1.5 × 0.5 = 0.75 → 0.8); a corrupt JSON value
  falls back to the level above.
