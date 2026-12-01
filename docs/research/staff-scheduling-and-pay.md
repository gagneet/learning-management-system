# Staff availability, scheduling and pay

Research and design for two linked features:

- **A. Scheduling.** Tutors and admins record when each staff member can teach and whether each slot is ONLINE or PHYSICAL (in-centre), then turn that into scheduled sessions.
- **B. Staff pay and cost.** Pay structures for tutors, teachers, assessors, admin staff and supervisors, plus a finance dashboard that shows how staff cost becomes cost per student, revenue per student, margin per session, utilisation and fill rate.

They share one spine. Availability gives *supply hours*. Sessions are *scheduled hours*. Completed sessions and attendance are *delivered hours*. Pay lines are *cost*. Invoices are *revenue*. Every dashboard metric is a ratio of two of these.

> **Not legal or tax advice.** The award, super and contractor notes below are background for product design. The owner must confirm award coverage, classifications, rates and contractor status with an accountant or workplace-relations adviser before any pay figure from this system is paid. The system should store and calculate the owner's configured rates. It should not claim to determine award compliance.

Line numbers are as of 2026-12-01 and shift as the schema changes; the model and function names are the stable reference.

---

## 1. What already exists

### Reusable as is

| Thing | Where | Use |
|---|---|---|
| `SessionMode` enum `ONLINE / PHYSICAL / HYBRID` | `prisma/schema.prisma` ~L85 | Availability mode and pay-rate mode. No new enum needed. |
| `DayOfWeek` enum `MONDAY…SUNDAY` | `prisma/schema.prisma` ~L1767 | Weekly availability rows. |
| `Center.timezone` (IANA) | `prisma/schema.prisma` L21 | All weekly times are wall-clock in the centre zone. |
| `centreTimezone`, `zonedParts`, `zonedTimeToUtc`, `dayRangeInZone` | `lib/academic/route-helpers.ts` L8, L57, L89, L104 | Expanding weekly slots to UTC instants, DST-safe. Do not write another converter. |
| `Session` (`tutorId`, `centreId`, `startTime`, `endTime`, `duration`, `status`, `sessionMode`, `maxStudents`, `classId`) | `prisma/schema.prisma` ~L442 | The unit of scheduled and delivered work and the unit tutor pay attaches to. Indexed on `[tutorId, startTime]` and `[centreId, startTime]`, which suits overlap checks. |
| `SessionStatus` `SCHEDULED / LIVE / COMPLETED / CANCELLED` | ~L435 | Drives pay (see §4.4). |
| `AttendanceRecord` + `AttendanceStatus` (`PRESENT / LATE / ABSENT / EXCUSED / CANCELLED / PENDING`) | ~L892, ~L901 | Delivered student hours, attendance fill, and future revenue attribution. |
| Capacity rules: `readTutoringSettings`, `effectiveCapacity`, `checkCapacity`, `GROUP_SIZE_CEILING = 25`, `EFFECTIVE_GROUP_SIZE = 6` | `lib/tutoring/capacity.ts` L41, L100, L107 | Denominator of fill rate; template capacity validation. `loadTutoringSettings` in `lib/tutoring/session-capacity.ts` L28. |
| `ApprovalRequest` with `ApprovalType.PAYROLL_EXCEPTION` (defined, never used) | ~L759, ~L773 | Manual pay adjustments and non-session time claims. |
| Audit helpers `auditCreate / auditUpdate / auditApprove / auditReject` | `lib/audit.ts` L122–L230 | Every rate and pay change. `tests/api/audit-coverage.test.ts` enforces audit calls on write routes under its `ROOTS`. |
| RBAC `Permissions` map + `hasPermission` | `lib/rbac.ts` L22, L265 | Add pay and availability permissions here; FINANCE_ADMIN block ~L184, TEACHER ~L204. |
| Tenancy helpers `getCentreIdForQuery`, `validateCentreAccess`, `preventCentreIdInjection` | `lib/tenancy.ts` | Required on every new route. |
| Money as `Decimal(10,2)`; `.plus()`, `.toNumber()` at the client boundary | `Invoice`, `Payment`, `Refund`, `FeePlan` | Same pattern for rates and pay lines. |
| Revenue: `Invoice.subtotal` (ex tax), `issueDate`, `status`, `studentId` | ~L1148 | Revenue per student. |
| Supervisor overview: month window in centre tz, per-tutor `sessionsThisMonth` and `studentSeatsThisMonth` | `app/dashboard/supervisor/page.tsx` L24, L40, L124 | Starting point for utilisation; the finance dashboard follows the same server-page → client pattern. |
| Finance screens | `app/dashboard/supervisor/fees/page.tsx`, `fees/invoices/[id]`, `transactions/page.tsx` | Navigation home for the new "Staff costs" screen. |
| Chart idiom: Tailwind proportional div bars | `app/dashboard/supervisor/assessment-kpis/AssessmentKPIClient.tsx` ~L141 | Charts without a library (see §6). |

### Exists but needs fixing before reuse

| Thing | Where | Problem |
|---|---|---|
| `SessionTemplate` (`tutorId`, `dayOfWeek`, `startTime`/`endTime` "HH:mm", `sessionMode`, `maxCapacity`, `isActive`) | `prisma/schema.prisma` ~L1777 | Right shape for a recurring planned session, but no API writes it. 3 rows in production. `maxCapacity @default(15)` ignores the centre capacity rules. There are no start/end dates. |
| Templates page | `app/dashboard/tutor/resources/templates/page.tsx` L35 | Its "Create Template" button does nothing (a placeholder, which CLAUDE.md forbids). |
| `ClassScheduleRule` + `generateSessionsFromRule` | `app/api/academic/classes/[id]/schedule/route.ts` L164, L175 | The only session generator. It hard-codes `sessionMode: "PHYSICAL"` (L213), uses `as any` (L238), never checks tutor double-booking or availability, and creates sessions in school holidays. 0 rules in production. Extract it to `lib/scheduling/` and fix it rather than writing a second generator. |
| `FeePlan.currency @default("USD")` | ~L1093 | All 4 production fee plans are USD. The dashboard must show AUD; fix the default when touching finance. |
| `Role` enum | L63 | No `ASSESSOR` or `ADMIN_STAFF` (see §3.1). |

### Does not exist

No availability, roster, timesheet, payroll, wage or rate model anywhere in the schema, app, or lib. The docs only have the backlog line "Rate cards; tutor pay from delivered sessions; timesheet approval (uses existing `PAYROLL_EXCEPTION` approval)" (`docs/research/australian-tutoring-platform-requirements.md` L186) and P0 item 8, "Tutor time … derived from delivered sessions" (L36). `docs/research/lms_full_data_dictionary.md` L123 sketches a `availability jsonb` column; this design replaces that with rows, because jsonb can't be range-queried or constrained.

**Charting:** no chart library is installed (`package.json` dependencies: next, react, prisma, next-auth, lucide-react, katex, qrcode, daily). Existing charts are Tailwind bars.

**Invoices aren't linked to sessions.** Revenue per session therefore has to be *allocated* (§5.2) until attendance-driven invoicing (a P1 billing item in the requirements report) lands.

---

## 2. Research findings

### 2.1 Australian pay context (verify with an adviser)

- **Award coverage.** Fair Work's own guidance says employees of a business that tutors **primary or high-school students** are covered by the **Miscellaneous Award 2020 [MA000104]**. They are *not* covered by the Educational Services (Teachers) Award, which covers teachers in the school-education and early-childhood industries. Tutoring people who have left school and are over 16 falls under the Educational Services (Post-Secondary Education) Award [MA000075] ([FWO: Award coverage for tutors](https://www.fairwork.gov.au/tools-and-resources/library/K600560_Award-coverage-for-tutors); [FWO: teachers, trainers & tutors](https://www.fairwork.gov.au/tools-and-resources/library/K600248_Award-coverage-for-teachers-trainers-tutors)). FWO notes that coverage is under review, and admin staff are likely covered by a different award (for example Clerks). **Adviser to confirm**, per position.
- **Casual loading** is 25% on the award minimum ([FWO minimum wages](https://www.fairwork.gov.au/tools-and-resources/fact-sheets/minimum-workplace-entitlements/minimum-wages/)). From 1 July 2026 the National Minimum Wage is $26.44/h, and casuals on the NMW get at least $33.05/h including loading; award minimums rose 4.75% ([FWO media release 1 Jul 2026](https://www.fairwork.gov.au/newsroom/media-releases/2026-media-releases/july-2026/20260701-minimum-wage-increase-media-release)). Miscellaneous Award classification rates were not retrieved: **unverified**, take them from the current [pay guide](https://www.fairwork.gov.au/pay-and-wages/minimum-wages/pay-guides).
- **Minimum engagement.** The Miscellaneous Award was amended to require casuals to be paid for at least **2 consecutive hours** on each occasion they attend (clause 10.4(b), [FWC PR700672](https://www.fwc.gov.au/documents/awardsandorders/html/pr700672.htm)). The current consolidated clause text was **not confirmed**. Product impact: a casual booked for one 60-minute session may be owed 2 hours, so "minimum paid minutes per attendance" must be a rate-card field, not a constant.
- **Superannuation.** The SG rate is **12%** for FY2026-27, with a maximum contribution base of $270,830 a year. **Payday Super** starts 1 July 2026: SG must be paid each payday, not quarterly ([ATO super rates](https://www.ato.gov.au/tax-rates-and-codes/key-superannuation-rates-and-thresholds/super-guarantee); [ATO Payday Super](https://www.ato.gov.au/businesses-and-organisations/super-for-employers/payday-super/about-payday-super); [FWO](https://www.fairwork.gov.au/newsroom/news/payday-super-new-rules-starting-1-july-2026)). Product impact: super is computed per pay line and the rate is effective-dated config, not a constant.
- **Records and payslips.** Payslips are due within **one working day** of payday. Time and wage records must be kept **7 years**, be in English and readable, and be produced to an inspector. Corrections are allowed only to fix an error and must be noted. Employees can request copies ([FWO record-keeping & pay slips](https://www.fairwork.gov.au/tools-and-resources/fact-sheets/rights-and-obligations/record-keeping-pay-slips)). Product impact: approved pay lines are immutable; corrections are new adjustment lines with a reason; pay rows must never cascade-delete; staff can see their own lines. **The LMS should not issue payslips.** It produces a reviewed pay summary for the payroll system (Xero/MYOB/KeyPay), which issues payslips and pays super.
- **Contractor vs employee.** Since 26 Aug 2024 the Fair Work Act uses a **whole-of-relationship** test: what happens in practice, not just the contract. The sham-contracting defence is now "reasonable belief" ([FWO: independent contractor changes](https://www.fairwork.gov.au/about-us/workplace-laws/legislation-changes/closing-loopholes/independent-contractor-changes); [whole of relationship test](https://www.fairwork.gov.au/find-help-for/independent-contractors/whole-of-relationship-test)). A tutor the centre rosters into fixed slots, using its materials and software, under its supervision and branding, looks like an employee. Tax, super and workers' comp each apply their own tests. Product impact: support `CONTRACTOR` as an engagement type (no super and no loading by default, ABN recorded), but show a banner that classification is the owner's responsibility. **Adviser to confirm.**
- Payroll tax and workers' compensation are state-based on-costs. Model them as one configurable "on-cost %" for the dashboard, not as calculated liabilities.

### 2.2 How competitor software handles this

- **Teachworks.** Wage method per employee: service-list wage or an hourly rate on the profile, with **wage tiers** (different rates for the same service by experience). **Lesson status sets both cost and wage**: Cancelled defaults to zero; "Missed" covers no-notice absences. Changing a wage setting **does not recalculate past lessons**: wages are snapshotted, with an explicit "recalculate" action. Payments are built by ticking completed lessons. Non-teaching hours are tracked separately ([wage tiers](https://intercom.help/teachworks-e2d272c6e669/en/articles/14689593-wage-tiers); [profile wage fallback](https://intercom.help/teachworks-e2d272c6e669/en/articles/11472248-profile-wage-fallback); [lesson statuses](https://intercom.help/teachworks-e2d272c6e669/en/articles/11472096-lesson-statuses); [recording teacher payments](https://intercom.help/teachworks-e2d272c6e669/en/articles/11472249-calculating-recording-teacher-payments); [non-teaching hours](https://blog.teachworks.com/2019/05/how-to-easily-track-non-teaching-hours-earnings-in-teachworks/)).
- **TutorBird.** Pay is a flat hourly rate or a **% of tutor revenue**, with **per-student** pay for groups (e.g. $5 per attendee) and per-event hourly overrides. Availability is batch-edited across tutors by date and time, with a location and an "online bookable" toggle ([TutorBird payroll improvements](https://www.tutorbird.com/?p=16021); [TutorBird](https://www.tutorbird.com/?p=5201)).
- **My Music Staff** (same vendor family) works the same way. Payroll entries show their **source** (teacher default, event category, or manual) ([MMS payroll](https://www.mymusicstaff.com/blog/page/29)).
- **Opus1** supports "paid unavailability" blocks ([Opus1 KB](https://kb.opus1.io/how-do-i-create-a-paid-unavailability-block-for-my-staff)).
- **Oases Online.** Pay groups by subject, service type, staff category or location, with tutor overrides. **Sessions count toward payroll only once approved.** Configurable pay periods; gross is exported to an external payroll provider ([Oases tutor payroll](https://oasesonline.com/?p=10873); [time payment](https://oasesonline.com/?p=12920)).

**What carries over:** rates resolved from most-specific to least-specific (staff → position default); pay snapshotted on the line, never recomputed silently; status-driven pay; approval before a line counts; every line labelled with its source; export gross amounts, don't run payroll; availability carries location/mode.

### 2.3 Metrics tutoring centres track

Vendor KPI guides (low-authority, treat benchmarks as indicative only) consistently list: **utilisation** = billable hours sold ÷ available hours, **revenue per student**, **revenue per tutor hour**, **labour cost ratio**, **contribution margin**, **retention/churn**. They warn that utilisation over 100% means capacity is defined wrongly ([Financial Models Lab: tutoring centre KPIs](https://financialmodelslab.com/blogs/kpi-metrics/tutoring-center); [tutoring service KPIs](https://financialmodelslab.com/blogs/kpi-metrics/tutoring-service-kpi-metrics)). Quoted benchmarks (e.g. 75% tutor utilisation, $340–560 per student per month) are unsourced: **unverified**, do not hard-code targets. The franchise model of royalty per delivered lesson (requirements report §1) makes **delivered student-sessions** the natural volume unit.

---

## 3. Recommended data model

The guiding rule is to reuse what exists. Add four tables for scheduling and pay (`StaffAvailability`, `StaffAvailabilityException`, `StaffProfile`, `PayRate`) and one for derived money (`PayLine`). Extend `SessionTemplate`. All money is `Decimal(10,2)`; all rates are `Decimal(10,4)` where they are percentages.

### 3.1 Positions: attribute, not roles

`Role` is a **permission** tier, and pay depends on **what work was done**. One person can be a TEACHER who tutors and also runs assessments, or a CENTER_SUPERVISOR who tutors on Saturdays. Adding `ASSESSOR` and `ADMIN_STAFF` to `Role` would duplicate every permission list in `lib/rbac.ts` and still couldn't express several hats per person. Instead:

```prisma
enum StaffPosition { TUTOR TEACHER ASSESSOR ADMIN_STAFF SUPERVISOR }
enum EngagementType { CASUAL PART_TIME FULL_TIME CONTRACTOR }

model StaffProfile {            // one per staff User; absent = not on the pay system
  id             String          @id @default(cuid())
  userId         String          @unique
  centreId       String
  positions      StaffPosition[]
  engagementType EngagementType
  awardCode      String?         // e.g. "MA000104" — informational, owner-entered
  classification String?         // e.g. "Level 2" — informational
  superApplicable Boolean        @default(true)  // false default for CONTRACTOR
  abn            String?         // CONTRACTOR only
  startDate      DateTime        @db.Date
  endDate        DateTime?       @db.Date
  // relations; onDelete: Restrict on user (7-year records)
}
```

Admin staff who need to log in keep an existing role, such as CENTER_SUPERVISOR or FINANCE_ADMIN, and get the `ADMIN_STAFF` position. A low-privilege `STAFF` role is only needed if admin staff must log in with *less* access than a supervisor (open question Q3).

### 3.2 Availability (Feature A)

```prisma
model StaffAvailability {       // recurring weekly, wall-clock in Center.timezone
  id            String      @id @default(cuid())
  staffId       String
  centreId      String
  dayOfWeek     DayOfWeek
  startTime     String      // "15:30" HH:mm, 15-min grid
  endTime       String      // > startTime, same day (no overnight)
  mode          SessionMode // ONLINE | PHYSICAL | HYBRID (= either)
  effectiveFrom DateTime    @db.Date
  effectiveTo   DateTime?   @db.Date
  note          String?
  createdById   String
  @@index([centreId, dayOfWeek])
  @@index([staffId])
}

enum AvailabilityExceptionKind { UNAVAILABLE EXTRA }

model StaffAvailabilityException {
  id        String   @id @default(cuid())
  staffId   String?  // null = centre-wide closure (public holiday, term break)
  centreId  String
  date      DateTime @db.Date      // local date in centre tz
  startTime String?  // null = all day
  endTime   String?
  kind      AvailabilityExceptionKind
  mode      SessionMode?           // EXTRA only
  reason    String?
  createdById String
  @@index([centreId, date])
}
```

- No timezone column: the centre zone is applied at expansion through `zonedTimeToUtc`, so a 4 pm slot stays 4 pm across DST.
- Overlapping rows for the same staff and day are rejected in app code (Prisma can't express an exclusion constraint). A Postgres `EXCLUDE` constraint would be stricter, but it's SQL-only like the existing `NULLS NOT DISTINCT` keys; add it only if races appear.
- One pure function, `expandAvailability(rows, exceptions, range, tz) → Interval[] {staffId, start, end, mode}`, is the single source for "is X available", the coverage grid, and utilisation's denominator.

### 3.3 From availability to sessions

Reuse `SessionTemplate` as the "planned recurring session". Add `effectiveFrom`/`effectiveTo`, `physicalLocation`, and change `maxCapacity` to a nullable `Int?` override validated by `parseGroupSizeInput` (null = centre default). Generation is one shared function, `generateSessions(spec, range)` in `lib/scheduling/generate.ts`, extracted from `generateSessionsFromRule`. It is used by both `ClassScheduleRule` and `SessionTemplate`:

1. Expand the occurrences in the centre zone and skip centre closures.
2. For each occurrence, compute **conflicts**: the tutor already has an overlapping non-cancelled `Session` → **block**. The occurrence falls outside the tutor's expanded availability, or the mode doesn't match (a PHYSICAL session in ONLINE-only availability) → **warn**.
3. Show a preview first (no writes). Commit creates only the non-blocked occurrences, idempotently: skip existing `(tutorId, startTime)`, run in a transaction with an advisory lock per tutor (the same pattern as `reserveSessionSeats`).

### 3.4 Pay (Feature B)

```prisma
enum PayActivity { TUTORING_SESSION ASSESSMENT ADMIN_TIME TRAINING MEETING SALARY }
enum PayBasis    { HOURLY PER_SESSION PER_STUDENT ANNUAL_SALARY }

model PayRate {                 // effective-dated rate card; never edited in place
  id            String        @id @default(cuid())
  centreId      String
  staffId       String?       // null = centre default for `position`
  position      StaffPosition
  activity      PayActivity
  mode          SessionMode?  // null = any mode
  basis         PayBasis
  amount        Decimal       @db.Decimal(10, 2)  // $/h, $/session, $/student, $/year
  casualLoadingPct Decimal    @default(0) @db.Decimal(5, 2) // 25.00; 0 if amount already includes it
  minPaidMinutes Int?         // minimum engagement per attendance (e.g. 120)
  effectiveFrom DateTime      @db.Date
  effectiveTo   DateTime?     @db.Date
  createdById   String
  @@index([centreId, position, activity])
  @@index([staffId])
}

enum PayLineStatus { DRAFT APPROVED EXPORTED VOID }
enum PayLineSource { SESSION ASSESSMENT TIME_CLAIM SALARY ADJUSTMENT }

model PayLine {                 // derived; snapshot of rate at calculation time
  id           String        @id @default(cuid())
  centreId     String
  staffId      String
  source       PayLineSource
  sourceId     String        // Session.id, StudentAgeAssessment.id, ApprovalRequest.id …
  workDate     DateTime      @db.Date        // local date, centre tz
  activity     PayActivity
  mode         SessionMode?
  minutes      Int           // worked
  paidMinutes  Int           // after minimum engagement
  units        Decimal       @db.Decimal(10, 2) // hours, sessions or students per basis
  payRateId    String?
  rateAmount   Decimal       @db.Decimal(10, 2) // snapshot
  base         Decimal       @db.Decimal(10, 2)
  loading      Decimal       @db.Decimal(10, 2)
  gross        Decimal       @db.Decimal(10, 2) // base + loading
  superRate    Decimal       @db.Decimal(5, 2)  // snapshot, e.g. 12.00
  superAmount  Decimal       @db.Decimal(10, 2)
  status       PayLineStatus @default(DRAFT)
  adjustsId    String?       // ADJUSTMENT/VOID correction points at the line it corrects
  reason       String?       // required for ADJUSTMENT
  approvedById String?
  approvedAt   DateTime?
  @@unique([source, sourceId, staffId, activity])  // idempotent derivation
  @@index([centreId, workDate])
  @@index([staffId, workDate])
}
```

**Rate resolution** (a pure function, `resolveRate(rates, {staffId, positions, activity, mode, date})`): among the rows whose effective range contains `date` and whose activity matches, prefer staff-specific over position default, then an exact mode over `null`. Ties are a configuration error and the result reports them. Editing a rate closes the old row (`effectiveTo = day before`) and inserts a new one; rows already referenced by an approved line are never updated.

**Super rate** comes from `Center.settings.payroll.superRatePct`, falling back to a code table `SG_RATES = [{from: "2025-07-01", pct: 12}]`. A staff member with `superApplicable = false` gets 0. **On-cost %** (payroll tax and workers' comp estimate) is a dashboard-only setting at `Center.settings.payroll.onCostPct`.

### 3.5 Session status → pay

Tutor pay attaches to the **session**, not to attendance. The tutor works the slot whether or not every child turns up (requirements report §1).

| Session status | Attendance | Pay line |
|---|---|---|
| COMPLETED | any (including all absent) | Full: `max(minutes, minPaidMinutes)` on HOURLY; 1 unit on PER_SESSION; PRESENT+LATE count on PER_STUDENT |
| CANCELLED, more than *N* hours before start | — | None |
| CANCELLED, *N* hours or less before start | — | Per centre policy `latecancelPayPct` (Q5); default 100% for casual employees, as a conservative default |
| SCHEDULED / LIVE in the past | — | None, and the session is flagged on the pay review ("not closed") |

Session minutes = `duration ?? (endTime − startTime)`, falling back to `readTutoringSettings().lessonMinutes`.

### 3.6 Other pay sources

- **Assessment fee:** one line per `StudentAgeAssessment` placement whose `placementMethod` is a diagnostic or teacher assessment, paid to `placedById` at the ASSESSOR rate (which events count is Q6).
- **Time claims** (admin, training, meetings, unscheduled cover): staff submit date, minutes, activity and note as an `ApprovalRequest` of type `PAYROLL_EXCEPTION`. On approval this produces a `TIME_CLAIM` pay line. No new timesheet table.
- **Salary:** an `ANNUAL_SALARY` rate produces one `SALARY` line per pay period (`amount × periodDays / 365`). For the dashboard, salary cost is allocated to the period, not to sessions.
- **Adjustments:** a new `ADJUSTMENT` line with `adjustsId` and `reason`. It requires a `PAYROLL_EXCEPTION` approval when created by anyone other than FINANCE_ADMIN.

---

## 4. RBAC and audit

New permissions in `lib/rbac.ts`:

| Permission | SUPER_ADMIN | CENTER_ADMIN | FINANCE_ADMIN | CENTER_SUPERVISOR | TEACHER |
|---|---|---|---|---|---|
| `staff:availability:edit_own` | ✓ | ✓ | ✓ | ✓ | ✓ |
| `staff:availability:manage` (anyone in centre) | ✓ | ✓ | – | ✓ | – |
| `schedule:generate` | ✓ | ✓ | – | ✓ | own templates only |
| `staff:profile:manage` | ✓ | ✓ | ✓ | – | – |
| `pay:rate:manage` / `pay:rate:view_all` | ✓ | ✓ | ✓ | – (Q2) | – |
| `pay:line:view_own` | ✓ | ✓ | ✓ | ✓ | ✓ |
| `pay:line:view_all` / `pay:line:approve` / `pay:export` | ✓ | ✓ | ✓ | – | – |
| `pay:time_claim:submit` | – | ✓ | ✓ | ✓ | ✓ |
| `finance:staff_dashboard:view` (money) | ✓ | ✓ | ✓ | – (Q2) | – |
| `ops:dashboard:view` (utilisation, fill, no $) | ✓ | ✓ | ✓ | ✓ | – |

Rules:

- **Tutors never see another person's rate or pay.** Every pay query by a holder of `view_own` filters `staffId = session.user.id` in the `where`. A requested `staffId` for someone else returns 404, not 403, so the endpoint doesn't confirm the person exists.
- An approver can't approve their own lines or claims (`requestedById ≠ approvedById`).
- `centreId` always comes from the session (`preventCentreIdInjection`). SUPER_ADMIN crosses centres through `getCentreIdForQuery`.
- Dashboard data for supervisors is computed server-side with money fields **omitted**, not hidden in the client.

Audit (via `lib/audit.ts`; add the new route roots to `ROOTS` in `tests/api/audit-coverage.test.ts`):

- `auditCreate`/`auditUpdate` on every availability change made **by someone other than the staff member**, on every staff profile change, and on every rate insert or close (before and after amounts).
- `auditApprove`/`auditReject` on pay-line approval, time claims and adjustments; `auditUpdate` on export (status → EXPORTED, with the batch id).
- Session generation: one `auditCreate` per commit with counts and ranges, not one per session.
- **Retention:** `PayLine`, `PayRate` and `StaffProfile` use `onDelete: Restrict` to `User` and `Center`, because most existing relations cascade and a user delete must not erase 7-year records. Staff are deactivated, not deleted.
- APPROVED/EXPORTED lines are immutable. The only change is a VOID plus a new line, and both are audited.

---

## 5. Dashboard metrics: exact formulas

Period *P* is a local-date range in the centre tz. The default is the current month, with a week option. Every metric can be split by **mode** (ONLINE/PHYSICAL) and by **tutor**.

### 5.1 Base quantities

| Symbol | Definition |
|---|---|
| `S` | Sessions in *P* with `status = COMPLETED` |
| `mins(s)` | `s.duration ?? (s.endTime − s.startTime)` |
| `cap(s)` | `effectiveCapacity(settings, s.maxStudents)` |
| `enrolled(s)` | `count(StudentSessionEnrollment where sessionId = s)` |
| `present(s)` | `count(AttendanceRecord where sessionId = s and status in (PRESENT, LATE))` |
| `AvailH(t)` | Σ hours of `expandAvailability` for tutor *t* over *P*, minus closures |
| `SchedH(t)` | Σ `mins/60` of tutor *t*'s non-cancelled sessions in *P* |
| `DelivH(t)` | Σ `mins/60` over `S` for tutor *t* |
| `StudentH` | Σ over `S` of `present(s) × mins(s)/60` (delivered student-hours) |
| `Gross` | Σ `PayLine.gross` in *P*, status ≠ VOID (DRAFT is included and flagged "provisional") |
| `Super` | Σ `PayLine.superAmount` |
| `LoadedCost` | `Gross + Super + onCostPct × Gross` |
| `DirectCost(s)` | Loaded cost of the `SESSION` pay lines with `sourceId = s` |
| `Revenue` | Σ `Invoice.subtotal` (ex GST) with `issueDate` in *P* and status ∉ {DRAFT, CANCELLED}, minus refunds approved in *P* (accrual basis; Q7) |
| `ActiveStudents` | distinct students with `present ≥ 1` in *P* |

### 5.2 Revenue per session (allocation)

Until invoices are generated from attendance, revenue is spread over billable attendance:
`RevPerStudentSession(student) = Revenue(student, P) / billableAttendances(student, P)`, where billable = PRESENT, LATE, or ABSENT without notice (the policy matches billing, Q8). Then `Rev(s) = Σ_{students in s, billable} RevPerStudentSession(student)`. Label it "allocated" on screen.

### 5.3 Metrics

| Metric | Formula | Chart |
|---|---|---|
| Staff cost (loaded) | `LoadedCost` | KPI tile, with delta vs previous period |
| Revenue | `Revenue` | KPI tile |
| Staff cost % of revenue | `LoadedCost / Revenue` | KPI tile |
| Cost per student-hour | `LoadedCost(tutoring activities) / StudentH` | KPI tile; split by mode |
| Cost per active student | `LoadedCost / ActiveStudents` | KPI tile |
| Revenue per active student | `Revenue / ActiveStudents` | KPI tile |
| Revenue per student-hour | `Revenue / StudentH` | KPI tile |
| Session contribution margin | `Rev(s) − DirectCost(s)`; margin % = `/ Rev(s)` | Sorted table of sessions, worst first, with a margin bar per row |
| Class/template margin | Σ of the above grouped by `classId` or template slot (day+time+tutor) | Same table, grouped |
| Break-even group size | `DirectCost(s) / avg RevPerStudentSession`, rounded up | A column in the session table; highlighted when `present(s)` is below it |
| Tutor utilisation | `DelivH(t) / AvailH(t)`; scheduled utilisation = `SchedH(t) / AvailH(t)` | Horizontal bar per tutor; anything over 100% is flagged "teaching outside availability", never capped silently |
| Group fill rate (booked) | `Σ enrolled(s) / Σ cap(s)` over `S` | KPI tile, plus a histogram of sessions by fill band (0–25%, …, 100%) |
| Attendance fill | `Σ present(s) / Σ cap(s)` | Shown with booked fill |
| Attendance rate | `Σ present(s) / Σ enrolled(s)` | KPI tile |
| Revenue vs staff cost trend | weekly `Revenue` and `LoadedCost` | Paired columns per week (12 weeks) |
| Cost mix | `Gross` by activity (tutoring / assessment / admin / salary) | One stacked bar |

Each division returns `null` when the denominator is 0, and the tile shows "—". All money is summed as `Decimal` and converted with `.toNumber()` only at the client boundary.

## 6. Chart choices

There's no chart library, and adding one isn't justified for the first version. Use the existing Tailwind proportional-bar idiom (`AssessmentKPIClient.tsx`) plus one small SVG column chart for the trend. Every chart has an adjacent or toggleable data table for screen readers. Colour is not the only signal: over-100% utilisation and negative margin carry a text badge. If the owner later wants interactive zoom or tooltips across many series, reconsider then (for example `recharts`, pinned).

---

## 7. Open questions for the owner

1. **Award and classifications.** Which award and level does each position sit under (likely the Miscellaneous Award for school-age tutoring, and possibly Clerks for admin staff)? Are your rates above the award minimum? *(Adviser.)*
2. **Visibility.** May CENTER_SUPERVISOR see pay rates and margins, or only operational metrics such as utilisation and fill?
3. **Admin staff login.** Do admin staff need to log in with less access than a supervisor? If so, a `STAFF` role is needed.
4. **Contractors.** Are any tutors on ABNs? If yes, has an adviser reviewed that under the whole-of-relationship test? *(Adviser.)*
5. **Late cancellation.** If the centre cancels a session at short notice, is the tutor paid? What notice threshold *N* applies?
6. **Assessment pay.** Which assessments are paid: initial placement, promotion tests, re-assessments? Is the fee flat per assessment or hourly?
7. **Revenue basis.** Accrual (invoices issued) or cash (payments received) for the dashboard?
8. **Billable absence.** Is a no-notice absence billable? This drives revenue allocation and must match billing.
9. **Pay period.** Weekly, fortnightly or monthly? Which payroll system will import the export (Xero, MYOB, KeyPay/Employment Hero), and in what file format?
10. **Minimum engagement.** Confirm the 2-hour casual minimum, and whether two sessions back-to-back count as one attendance. *(Adviser.)*
11. **Holidays.** Should term dates and public holidays be imported per state, or entered by hand as centre closures? (Hand entry is the first-version default.)
12. **HYBRID availability.** Does a HYBRID slot mean "either mode" (proposed), or "this tutor can run a mixed session"?
13. **Different online and in-person rates.** Confirm that online rates differ from in-person rates; the model supports it either way.

---

## 8. Slice plan (one PR each, TDD)

Task files live in `tasks/scheduling/` and `tasks/staff-pay/`.

| Slice | Title | Depends on |
|---|---|---|
| SCH-1 | Availability model + pure expansion | — |
| SCH-2 | Availability API (own + manage) with RBAC and audit | SCH-1 |
| SCH-3 | Availability UI: my week, centre coverage grid | SCH-2 |
| SCH-4 | Shared session generator (extract and fix `generateSessionsFromRule`; conflicts; closures) | SCH-1 |
| SCH-5 | Session templates API + working templates page | SCH-4 |
| SCH-6 | Generate sessions from templates: preview, then commit | SCH-5 |
| PAY-1 | Staff profile and positions | — |
| PAY-2 | Rate cards: model, resolver, API, admin screen | PAY-1 |
| PAY-3 | Pay lines from sessions (derivation + idempotent materialisation) | PAY-2 |
| PAY-4 | Assessment fees, time claims, salary and adjustments | PAY-3 |
| PAY-5 | Pay review, approval, export; "My pay" page | PAY-3 (PAY-4 optional) |
| PAY-6 | Metrics library (pure formulas + queries) | PAY-3, SCH-1 |
| PAY-7 | Staff cost and margin dashboard | PAY-6 |

The SCH and PAY tracks run in parallel until PAY-6, which needs availability for utilisation.
