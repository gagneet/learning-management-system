# Audit: simplify (over-engineering, dead code, duplicates, docs drift, test health)

AetherLearn LMS 2.8.0 (master d4cb8b7), 2026-12-11. Read-only: grep, git, `repolens lens --lookup`, `repolens owners --check` (writes nothing). No build, tests or DB.

Severity follows the brief. This area has **no High** findings: nothing here leaks data, loses work or slows every page. Ranked by payoff (lines removed ÷ risk) inside each band.

Counts: **High 0 · Medium 9 · Low 12**

---

## Medium

### M1. About 20 API routes (about 5,400 lines) that no page, component or script calls
**Where:** every route below has no caller in `app/ components/ lib/ contexts/ scripts/ proxy.ts`. I checked each by strict path match and by hand for template-literal fetches like `` `${base}/${decision}` ``.

| Route | Lines | Notes |
|---|---|---|
| `app/api/v1/assessment-grid/route.ts` | 329 | Re-implements `calculateChronologicalAge`/`classifyAgeBand` (owner: `lib/assessment-grid.ts` `ageGap`/`ageBand`, which the page uses). It also has an **unescaped search**: `:130 studentWhere.name = { contains: search, … }` (no `escapeLike`) |
| `app/api/v1/assessment-kpis/route.ts` | 164 | `app/dashboard/supervisor/assessment-kpis/page.tsx` runs its own Prisma queries |
| `app/api/academic/sessions/by-date/route.ts` | 132 | — |
| `app/api/v1/students/[id]/next-content/route.ts` | 285 | The only reader of model `ContentUnit` (seeded only) |
| `app/api/v1/students/[id]/assessments/route.ts` | 412 | 1.x "Phase 1" API |
| `app/api/sessions/[id]/video/create`, `…/video/token` | 343 | The video page calls `videoService` directly (`app/dashboard/tutor/sessions/[id]/video/page.tsx:11`) |
| `app/api/gamification/award-badge`, `award-xp` | 159 | Hand-awards a badge with `badgeAward.createMany` (`award-badge/route.ts:47`). This conflicts with the CLAUDE.md rule "badges are earned automatically only through `awardBadgesFor`". Any TEACHER can still POST to it |
| `app/api/academic/sessions/[sessionId]/students` (+`[studentId]`) | 626 | A second, capacity-guarded enrolment write path. The UI enrols through `POST /api/academic/sessions/manage` |
| `app/api/academic/sessions/[sessionId]/mode` | 212 | Same: the mode/room change runs through `sessions/manage` |
| `app/api/governance/approvals` (GET list) | 74 | The approvals page reads Prisma directly. Approve and reject **are** called (`components/governance/ApprovalActions.tsx:25`) |
| `app/api/v1/marking-queue` (GET), `v1/exercises/[id]` (GET), `v1/student-placements` (GET/POST base) | 409 | Documented in api.md (and on `/docs` for exercises), but nothing in the app calls them |

**API without UI.** These features exist only as API (the seed fills them). Delete them or build the screens:
- `academic/homework` + `/batch` (543 lines) and `v1/homework` aliases. Nothing in the app creates a `HomeworkAssignment`; only these routes do (`homework/route.ts:282`, `batch/route.ts:155`).
- `v1/awards` GET/POST + `[id]` (485). No staff screen manages the awards catalogue.
- `v1/award-redemptions` + `[id]` (300). Nobody can fulfil or reject a redemption in the UI.
- `v1/group-goals` (54), `v1/tutor-notes/[id]` GET/PATCH/DELETE (320), `v1/promotion-tests/[id]` GET/PATCH (304).

**Why it matters:** each route is attack surface with its own hand-written auth and centre checks (see M4/M5) that nobody exercises through the product. Tests keep them alive: `tests/v1-api.spec.ts`, `tests/api/next-content.test.ts`, `tests/api/gamification-routes.test.ts`, `tests/assessment-api.spec.ts`, `tests/assessment-phase7-8.spec.ts`, `tests/video-sessions.spec.ts`.
**Smallest fix:** delete the first table, with their tests and api.md rows. For the second list, ask the product owner whether to build or delete. Build: homework assignment and redemption fulfilment are the obvious gaps. Delete: also drop `lib/api-middleware.ts` (M4).

### M2. A dead second age-tier system that a stale browser value can still switch on
**Where:** `lib/design/age-tiers.ts` (64 lines; `AGE_TIERS`, `calculateAge`, `getAgeTierFromAge` unused), `User.ageTier` column (`schema.prisma:115`), and `contexts/ThemeContext.tsx:55,100-114` (`tier`/`setTier`/`fontSize` state, `localStorage 'ageTier'`).
**Evidence:**
- The shells pick the tier live from the date of birth with `studentTier()` (`lib/student-band.ts`, 20 importers).
- `User.ageTier` is written (`app/api/v1/families/[id]/students/route.ts:35`, `people/import/route.ts:17`, `api/users/me` PATCH) but never read for any behaviour. `StudentProfileClient.tsx:34` types it but never shows it.
- Nothing ever calls `setTier`. `useTheme()` callers use only `themeMode`/`accessibilityMode`.
- The provider still writes `data-tier` on `<html>` from `localStorage.ageTier`. `app/globals.css:97-105` turns that into `font-size: 20px` (tier1) or 17px (tier2) **site-wide**. A browser that holds a 1.x `ageTier=tier1` therefore renders every page at 20px for any user.
- `getAgeTierFromDateOfBirth` uses 365.25-day floors, while `studentTier` uses exact birthdays. They disagree around a birthday, so the stored column can contradict the shell.

**Fix:** delete `lib/design/age-tiers.ts`, the tier/fontSize state and the `localStorage` keys in ThemeContext, and the two `[data-tier]` CSS rules. Stop writing `ageTier`, or derive it with `studentTier`. Drop the column in a reviewed migration later.

### M3. Eleven hand-written age calculations; the timezone owner lacks a day key, so it has 7 copies
**Where (age):**
- whole-year: `lib/profile-rules.ts:10 ageInYears`, `lib/student-band.ts:20 ageOn`
- decimal: `lib/student-home.ts:220 ageInYears` (same name as profile-rules; repolens lens flags "AMBIGUOUS 2 functions share the name"), `lib/supervisor-analytics.ts:150`
- floored 365.25: `lib/design/age-tiers.ts:58,63`
- inline 365.25 maths: `app/api/v1/assessment-grid/route.ts:13,251`, `app/api/v1/assessment-export/route.ts:89`, `app/dashboard/tutor/students/[studentId]/promote/page.tsx:102`, `…/assessment/page.tsx:130`, `app/dashboard/tutor/assessment/page.tsx:75`
- year-length constants: `lib/tutor-students.ts:32 YEAR_MS`, `lib/tutoring/my-day.ts:156 YEAR_MS`

**Where ("YYYY-MM-DD in zone"):** `lib/student-home.ts:26 dayKey`, `lib/parent-overview.ts:89 dayKey`, `lib/tutoring/session-views.ts:84 localDay`, `lib/academic/school-terms.ts:97`, `app/admin/classes/[id]/schedule/page.tsx:47`, `app/dashboard/supervisor/help/page.tsx:34 isoDay`, `components/help/HelpRequestList.tsx:24 isoDay`.

**Where (date formats already covered by `formatInZone` presets):**
- `lib/student-pages.ts:14-16` `shortDay`/`weekdayDate` = `"dayMonth"`/`"dayDate"`
- `lib/parent-session.ts:60-62` = `"dayDate"`/`"dayMonth"`
- `lib/student-home.ts:36` = `"dayMonth"`
- `lib/student-home-data.ts:243` = `"date"`

**Why:** the CLAUDE.md owner for display is `formatInZone`. The age rules differ (floored days, decimal, exact birthday), so two screens can give the same child different ages.
**Fix:**
- Add `dayKeyInZone(d, tz)` to `lib/academic/timezone.ts` and replace the 7 copies.
- Keep exactly two age helpers in `lib/profile-rules.ts`: `ageInYears` (whole) and `decimalAge`. Rename the `student-home` one.
- Replace the local formatters with `formatInZone` presets.

### M4. Three role-guard styles; 33 local role arrays; 17 of 53 permissions never checked
**Evidence:**
- `lib/rbac.ts` `hasPermission` (64 importers) is the documented way.
- A parallel stack, `lib/api-middleware.ts` (`requireAuth`/`checkRole`/`RoleGroups`, 92 lines) plus `lib/api-utils.ts` (`successResponse`/`errorResponse`/`withErrorHandling`/`paginatedResponse`, 128 lines), serves only `v1/awards/[id]`, `awards/[id]/redeem` and `student-goals/[id]`. `parseRequestBody` is used in 3 more files.
- 33 routes or pages define their own role array (e.g. `["SUPER_ADMIN","CENTER_ADMIN","CENTER_SUPERVISOR","TEACHER"]` five times, `HELP_STAFF_ROLES`, `STAFF` in award-badge).
- 17 `Permissions` keys are granted in the role map but checked nowhere: all six `CLASS_*`, `SESSION_CANCEL`, `ATTENDANCE_VIEW_ALL/OWN`, `ASSESSMENT_VIEW/SUBMIT/GRADE`, `CATCHUP_VIEW_ALL/OWN`, `CATCHUP_UPDATE`, `PROMOTION_TEST_GRADE`, `ASSESSMENT_HISTORY_VIEW`.
- Dead rbac helpers (lens: 0 callers): `requirePermission`, `requireRole`, `requireAnyRole`, `hasAllPermissions`, `canAccessCrossCenter`.

**Why:** the permission table looks like the access policy but is not what the class, attendance or catch-up routes enforce, so a reader or reviewer gets misled.
**Fix:** delete api-middleware and api-utils except `parseRequestBody` (move it to `route-helpers`), and the dead rbac helpers. Then either delete the 17 unchecked keys or switch the matching routes from local arrays to them. Do it one route family per PR.

### M5. "Who may read this student" is written out by hand in 10 routes
**Where:** the inline STUDENT-self / PARENT-own-child / staff-same-centre check in:
- `app/api/v1/assessments/route.ts:151-166`, byte-identical in `app/api/v1/student-traits/route.ts:101-116` (difflib: lines 136-168 ≡ 86-118)
- `v1/absences`, `v1/student-goals/[id]`, `v1/tutor-notes/[id]`, `v1/award-redemptions/[id]`, `v1/students/[id]/{assessments,next-content}`, `academic/help-requests/[id]`, `academic/homework/[id]`

**Why:** a security rule with no owner (`repolens owners` has no concept for it). `lib/tutor-student-access.ts isTutorsStudent` exists, but these routes let any TEACHER in the centre through, so the copies can drift apart.
**Fix:** add `canReadStudent(viewer, studentId)` to `lib/tutor-student-access.ts`, register it as a repolens concept, and replace the copies, starting with the two identical GETs.

### M6. The help queue exists three times
**Where:**
- `components/help/HelpQueue.tsx`, used by the tutor page with `allowedRoles`
- `app/dashboard/supervisor/help/page.tsx` (239 lines), a near copy with extra KPI tiles
- `components/help/HelpRequestList.tsx` (174 lines), imported by nothing

The duplicate scanner found 13 shared 12-line blocks across the three files.
**Fix:** delete `HelpRequestList.tsx`. Give `HelpQueue` an optional `kpis` slot (or render the tiles above it) and make the supervisor page `<HelpQueue basePath=… allowedRoles={["CENTER_ADMIN","CENTER_SUPERVISOR","SUPER_ADMIN"]}/>`. `helpInboxWhere` already scopes by role (`lib/help-inbox.ts:45-46`).

### M7. `lib/video-service.ts` has about 140 lines of recording client nobody calls, plus a speculative provider enum
**Where:**
- `startRecording`, `stopRecording`, `getRecording`, `listRecordings`, `deleteRecording`, `getRoom`, `getRoomUrl` (lines ~246-383): 0 external callers. Only `createRoom`, `deleteRoom` and `generateToken` are used.
- `enum VideoProvider { DAILY, JITSI /* future option */, CUSTOM, NONE }` (`schema.prisma:2025`); JITSI and NONE are never referenced.
- `@daily-co/daily-react` in `package.json` is never imported (`daily-js` is).

**Fix:** delete the unused methods and the `daily-react` dependency. Leave the enum until a migration is due anyway.

### M8. Tests that test nothing, or their own copy of the code
**Where:**
- `tests/db/assessment-schema.test.ts` (439 lines, 35 tests). It builds object literals typed as Prisma models and asserts their own fields (`expect(level.ageYear).toBe(7)` after setting `ageYear: 7`, `:50-160`). `tsc` already gives the only real check, the type compatibility.
- `tests/db/assessment-phase3.test.ts:41-47` re-declares `ageGap` and `ageBand` instead of importing `lib/assessment-grid.ts`. It also copies a CSV builder "matching AssessmentGridClient.tsx". The tests pass even if production changes.

**Fix:** delete `assessment-schema.test.ts`. In phase3, import `ageGap`/`ageBand` from `@/lib/assessment-grid` and drop the local copies and the CSV copy (or import the real export).

### M9. 46 conditional `test.skip` in E2E, including the cross-centre isolation checks
**Where:**
- `tests/help-inbox.spec.ts:61,70`: "needs enrolments in both teachers' sessions", "no enrolment in a second centre"
- also `help-requests.spec.ts` (6), `tutoring-workspace.spec.ts` (5), `tutoring-console.spec.ts` (3), `marking-queue.spec.ts` (4), `assessment-api.spec.ts` (6, `if (… === "nonexistent") test.skip()`), and others

**Why:** when the seed drifts, the tenancy tests go green by skipping. The demo seed is deterministic, so a missing fixture is a seed bug, not a reason to skip.
**Fix:** turn the skips in tenancy and role tests into `expect(fixture, "seed must provide …").toBeTruthy()`. Keep skips only for genuinely optional data (external meeting link, video not configured).

---

## Low

### L1. Dead source files (443 lines, 0 importers; lens confirms 0 callers)
- `lib/query-helpers.ts` (130): `fetchWithCenterAccess`, `getCenterIdForQuery` (a spelling twin of `tenancy.getCentreIdForQuery`), `centerWhereClause`, `batchFetchUsers`, `batchFetchCourses`, `getPaginationParams` (a twin of `list-params`)
- `components/dashboard/CollapsibleSection.tsx` (120), still listed in CLAUDE.md
- `components/help/HelpRequestList.tsx` (174), see M6
- `lib/config/constants.ts` (15): `APP_CONFIG` with `DEFAULT_CURRENCY: "USD"`, listed in CLAUDE.md
- `components/navigation/Wayfinding.tsx` (4): re-export shim; the 3 users import `./Breadcrumbs` directly

**Fix:** delete them; remove the CLAUDE.md lines.

### L2. Dead exports inside live files (0 references anywhere, even in their own file)
- `lib/tenancy.ts`: `canAccessCentre`, `getCentreIdFromSession`, `buildCentreWhereClause` (about 60 lines with JSDoc)
- `lib/config/gamification.ts`: `GAMIFICATION_CONFIG`, `getXpForNextLevel`. `promotionXp(_outcome)` ignores its argument.
- `lib/academic/curriculum.ts`: `resolvePromotionTest`
- `lib/lesson-plans.ts`: `hasLessonPlanContent`
- `lib/tutoring/plan.ts`: `PLAN_WARNING_TEXT`
- `lib/design/tokens.ts`: `TIER_SURFACES` (test only)

About 120 other exported types and constants are used only inside their own module. That is harmless; drop the `export` when touching those files.

### L3. The `owners` check fails on master
`repolens owners --check` reports `session-plan FAIL +1 new lib/tutoring/carry-over.ts:carryOverInto <-- fails the build`. The rule says "plans are created only by generateSessionPlans", but WF-3d's carry-over (`carry-over.ts:60 sessionPlanItem.createMany`) is a documented second writer. **Fix:** add `carryOverInto` to the concept's owner symbols, or move the write into plan.ts. Also, the index has only 10 concepts: dates, money, list params, notifications, centre scoping and student access (M5) have CLAUDE.md owners but no repolens concept, so drift like M3 and M5 goes unflagged.

### L4. Two error-to-response mappers
`app/api/finance/_lib/shared.ts:19 errorToResponse` (lens: 24 callers) and `lib/academic/route-helpers.ts:31 tenancyErrorResponse` (15 files) both map `UNAUTHORIZED`/`FORBIDDEN`/`SECURITY_VIOLATION` but word the replies differently. **Fix:** have `errorToResponse` call `tenancyErrorResponse` first.

### L5. Second money formatter
`app/dashboard/parent/page.tsx:61 const aud = …` duplicates `components/finance/format.ts money()`. `lib/supervisor-analytics.ts:411-413` hand-rolls `$1.2k`/`$3m`; `Intl.NumberFormat("en-AU",{style:"currency",currency:"AUD",notation:"compact"})` does that. **Fix:** import `money`, and use compact notation.

### L6. Two `ReadAloudButton`s
`components/student-home/ReadAloudButton.tsx` (45) and `components/exercises/player/ReadAloudButton.tsx` (52) are the same widget with different speech detection (`useSyncExternalStore` server snapshot `false` vs `true`). **Fix:** keep the player one (it has `label` and stops when the text changes) and import it from student-home.

### L7. Write-only or seed-only schema
- `Achievement` is created only by the seed (`prisma/seed.ts:567`), though the tutor profile reads it.
- `ContentUnit` is read only by the dead `next-content` route.
- `GradeLevel` is seeded and reached only through rubric display.
- Enum values with zero references in app code:
  - `ApprovalType.{TUTOR_OVERRIDE,PAYROLL_EXCEPTION,FEE_WAIVER}`
  - `ProfileUpdateType.{TUTOR_OVERRIDE,LEVEL_ADVANCEMENT,LEVEL_REGRESSION}`
  - 9 `XPSource` values (`LESSON_COMPLETION`, `QUIZ_*`, `READING_ACTIVITY`, `HELPING_PEER`, `STREAK_MILESTONE`, `EXERCISE_COMPLETE`, …)
  - `ExerciseType.MATCHING`, `MembershipStatus.DROPPED`, `RecurrenceType.NONE`, `BadgeTier.{SILVER,GOLD,PLATINUM}`, `SessionProvider.{TEAMS,ZOOM,CHIME}` (shown only through seed data)

**Fix:** no migration just for this. Note them, and drop them with the next migration that touches those models.

### L8. Orphan pages
`/dashboard/tutor/courses` (99 lines), `/dashboard/tutor/resources` (+`templates`, `assessments`; 208 lines) and `/dashboard/tutor/homework/[id]` (60) have no inbound link: no action card, no notification, no in-page link (only `lib/navigation.ts` crumb labels and code comments). This breaks the "no placeholder navigation" rule in reverse: built pages that nothing links to. **Fix:** link them from the tutor nav, or delete them (`SessionTemplate`/`AssessmentRubric` lists are seed-only data).

### L9. Unused public assets (about 2.3 MB tracked)
`public/aether-learn.svg` (996 KB), `aetherlearn-header-logo.svg` (544 KB), `aetherlearn-footer-logo.svg` (244 KB), `aetherlearn-favicon.svg` (156 KB), `aetherlearn-footer-logo.png`, `images/aetherlearn-{header,footer}-logo.png`, `favicon.svg`. None is referenced by code, `next.config.ts` or CSS. Keep `favicon.ico` (browsers ask for it) and the untracked `public/videos/*` (served through `EXPLAINER_*_URL` in `.env.production`).

### L10. Stale repo-root and docs clutter
`docs/lms.md` (21,897 lines, a JetBrains class-diagram dump from 2026-02-19, unreferenced), `TEST_RESULTS.md` (Feb 2026 1.x run), `DEPLOYMENT_SUMMARY.md` (730 lines, Feb), and `docs/CODE_REFACTORING_SUMMARY.md` (describes the dead `lib/query-helpers.ts`). **Fix:** delete them, or move them to `docs/archive/`.

### L11. Duplicated test helpers
- 34 vitest files each define `const as = (role, id, centerId) => m(auth).mockResolvedValue(…)`.
- 24 files define `req`.
- 6 Playwright specs (`assessment-*.spec.ts`, `new-screens.spec.ts`) keep their own `login` although `tests/helpers/login.ts` exists. `new-screens` may skip the tour on purpose; check before folding.

**Fix:** add `tests/helpers/auth-mock.ts` (`asRole`, `jsonRequest`) and migrate files when they are touched.

### L12. v1 alias routes
`app/api/v1/help-requests{,/[id]}` and `v1/homework{,/[id],/batch}` are one-line re-exports of `app/api/academic/...`. The client uses the v1 path for help and homework PATCH, so these are harmless but double the surface. Pick one prefix when M1 decides homework.

---

## Docs drift (sample of 24 claims checked; 13 wrong)

**CLAUDE.md**
- ✗ `docs/api.md` (cited twice) → the file is `docs/api-reference/api.md`
- ✗ "Additional Resources" cites 11 files that don't exist: `docs/features.md`, `docs/deployment.md`, `deployment-production.md`, `deployment-quickstart.md`, `deployment-status.md`, `deployment-notes.md`, `troubleshooting.md`, `implementation-summary.md`, `business-technical-analysis.md`, `technical-implementation.md`, `quickstart.md`. Some live under `docs/user-guides/` or `docs/deployment-operations/`.
- ✗ Project tree: `app/api/{courses,academic-profile,attendance,classes,cohorts}`, `app/dashboard/student/achievements`, `lib/sessionPlanning.ts` don't exist; `tutor/students/[id]` is `[studentId]`
- ✗ Tree lists dead `components/dashboard/CollapsibleSection.tsx` and `lib/config/constants.ts`
- ✗ Example `requirePermission(session, Permissions.AUDIT_VIEW)`: the helper has 0 callers (M4)
- ✗ `app/api/notifications/  # WebSocket/polling`: there is no WebSocket or EventSource anywhere; it's polling only
- ✗ "`npm run lint` runs `eslint app/ components/ contexts/ lib/ types/`": `package.json` also lints `scripts/ proxy.ts prisma.config.ts`
- ✗ Test list: `tests/navigation-redirects.spec.ts` doesn't exist
- ✓ ContentType enum, HelpRequest priority and `IN_PROGRESS`, RedemptionStatus, PM2 `instances:'max'` cluster, nginx 20/min and 100/min (`config/nginx/lms`), Prisma singleton (only `lib/prisma.ts` calls `new PrismaClient`), "never `prisma.notification.create`" (0 bypasses), "only clientIp" (0 `X-Forwarded-For` readers), other listed test files exist

**docs/api-reference/api.md:** ✓ all 91 `METHOD /api/...` lines resolve to a route exporting that method (the only "misses" are headings that say "removed").

**docs/features/multi-student-video-sessions.md:80-84:** ✗ documents `GET/POST/DELETE /api/sessions/[id]/video/recording`, which doesn't exist (and create/token are uncalled, M1).

**docs/user-guides/manual_transfer_guide.md:** ✗ `/admin/transfer-user/export|import` doesn't exist.

**Role guides (`docs/user-guides/roles/*.md`):** ✓ every `/dashboard/...` and `/admin/...` path they name has a page.

---

## Proposed slices (one PR each)

**AUD-simplify-1: Delete dead files and exports (L1, L2, L9, L10; part of M7).** About 23k lines, mostly docs; about 700 lines of code.
- neg: `tests/api/client-boundary.test.ts` and the build still pass; grep for every deleted symbol returns 0
- pos: `repolens lens --lookup fetchWithCenterAccess` reports not found
- edge: `favicon.ico` still served; `/` header logo still renders

**AUD-simplify-2: Retire uncalled routes (M1, table 1).** Delete assessment-grid, assessment-kpis, by-date, next-content, students/[id]/assessments, video/create+token, gamification/award-*, governance/approvals GET, and their tests and api.md rows.
- neg: `POST /api/gamification/award-badge` → 404 (badges only via `awardBadgesFor`)
- pos: supervisor assessment-KPI page and tutor assessment grid still render (Playwright)
- edge: the video page still creates a room and token through `videoService`

**AUD-simplify-3: Decide the API-without-UI features (M1, second list).** A product decision first. If deleting: homework create/batch, awards CRUD, redemptions, group-goals, tutor-notes/[id], promotion-tests/[id]. If building: one screen per feature.
- neg: a STUDENT POST to whatever survives → 403
- pos: the chosen screen round-trips
- edge: the cross-centre id → 403/404

**AUD-simplify-4: Remove the dead tier system (M2).**
- neg: with `localStorage.ageTier="tier1"` set, `<html>` has no `data-tier` and the body font stays 16px
- pos: the student shell tier still follows the DOB (`student.young`/`middle`/`teen` demo logins)
- edge: creating a family student no longer computes `ageTier` with 365.25 floors (or does it via `studentTier`); same-day-birthday child → tier2

**AUD-simplify-5: One owner for dates and ages (M3).** `dayKeyInZone` in timezone.ts; `ageInYears`/`decimalAge` in profile-rules.ts; local formatters → `formatInZone`.
- neg: an invalid date gives "—"
- pos: unit tests for each preset swap give byte-identical output
- edge: DOB 29 Feb; the evening before a birthday in `Australia/Sydney` against UTC midnight; DST change day

**AUD-simplify-6: One guard stack (M4, L4).** Delete api-middleware, most of api-utils and the dead rbac helpers; map unchecked permissions or delete them; `errorToResponse` delegates to `tenancyErrorResponse`.
- neg: the `student-goals/[id]` PATCH by a parent → 403 (now via rbac)
- pos: approve/reject still 200 for CENTER_ADMIN
- edge: `SECURITY_VIOLATION` body centreId → 403 with the same wording

**AUD-simplify-7: `canReadStudent` owner (M5).** Plus a repolens concept.
- neg: a parent reading another family's child → 403; a teacher in another centre → 403
- pos: the parent's own child and the student self → 200
- edge: SUPER_ADMIN with an unknown id → 404, not 500

**AUD-simplify-8: One help queue (M6, L6).**
- neg: a TEACHER on `/dashboard/supervisor/help` → redirect
- pos: the supervisor sees centre-wide requests and the KPI tiles; the tutor sees own-session requests
- edge: an empty queue shows the empty state with a "See helped requests" link

**AUD-simplify-9: Test-suite health (M8, M9, L11).** Delete assessment-schema.test; phase3 imports from lib; tenancy E2E skips become hard expects; shared `asRole` helper.
- neg: break `ageBand` in lib → the phase3 test fails
- pos: the suite is green on a fresh seed
- edge: a seed without a second centre → help-inbox fails loudly instead of skipping

**AUD-simplify-10: Docs drift (Docs section, L3).** Fix the CLAUDE.md paths and tree; remove the dead entries; fix the video doc and the transfer guide; add `carryOverInto` to the session-plan concept so `owners --check` passes.
- neg: a link-check script finds 0 missing paths in CLAUDE.md
- pos: `repolens owners --check` exits 0
- edge: none

---

## Checked and found fine
- **Notifications:** no `prisma.notification.create` outside `lib/notifications-db.ts`.
- **Audit and IP:** no direct `auditEvent.create` outside `lib/audit.ts`; no `X-Forwarded-For` readers (`auditIp` is defence-in-depth on top of `clientIp`, tested).
- **Prisma client:** only `lib/prisma.ts` constructs `PrismaClient`.
- **Display dates:** no `toLocale*String` without `timeZone` in app code; `formatInZone` is the common path (copies listed in M3).
- **Money:** `Decimal` handling sits behind `components/finance/format.ts money` (5 importers); only one stray formatter (L5).
- **List params:** no manual `page`/`limit` parsing outside the dead `query-helpers`; 19 files use `parseListParams`. The only unescaped `contains: search` is in the dead assessment-grid route.
- **Centre scoping:** `centre-scope.ts` builds on `tenancy.getCentreIdForQuery` (layered, not duplicated). Inline `SUPER_ADMIN ? {} : {centreId}` appears 18 times; CLAUDE.md shows that same pattern, so it is left as is.
- **Page templates:** all 8 templates in `components/templates` are used (6 to 34 files each).
- **Dependencies:** all used except `@daily-co/daily-react` (M7). `node-mocks-http`, `@axe-core/playwright` and `qrcode` are used.
- **Scripts:** every `scripts/*` file is referenced by package.json, docs or another script, except `fix-missing-assets.sh`, which only a February 2026 incident note (`docs/troubleshooting/ISSUE-RESOLUTION-2026-02-12.md:117`) mentions; it was a one-off, so it can go in slice 1.
- **Vitest config:** minimal (node env, no global setup). The 15 repo-scanning "lint-by-test" files are cheap file reads. Playwright uses no `waitForTimeout`.
- **Docs:** `docs/api-reference/api.md` (91 endpoints) and the role guides are accurate.
- **repolens:** 9 of 10 owner concepts are CLEAN.

Not checked, because the brief rules out running tests: actual per-test timings.
