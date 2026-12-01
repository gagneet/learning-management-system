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
  superApplicable Boolean        @default(true)  // true for everyone: SGA Act s12(3) makes labour-only contractors SG employees; turn off only after adviser review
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

**Super rate** comes from `Center.settings.payroll.superRatePct`, falling back to a code table `SG_RATES = [{from: "2023-07-01", pct: 11}, {from: "2024-07-01", pct: 11.5}, {from: "2025-07-01", pct: 12}]`. `superRateFor(date)` picks the latest entry whose `from` ≤ date and throws `RangeError` for dates before the first entry (pay is never computed without a rate). Super is calculated on qualifying earnings and, under Payday Super (from 1 Jul 2026), must reach the fund within 7 business days of payday; the export carries the super amount per pay run and the payroll system pays it.

**Penalty rates** (Miscellaneous Award cl. 20, casual rates shown; part/full-time 120/150/250%): Mon–Fri 7am–7pm ordinary; Mon–Fri outside 7am–7pm and Saturday 145%; Sunday 175%; public holiday 250%. Each pay line is split by time band in the centre timezone and multiplied by the band rate, held in `Center.settings.payroll.penalties` (defaults above). After-school sessions ending by 7pm are ordinary time; Saturday sessions are not. Overtime (>38 h/week or >10 h/day) is flagged on the review screen, not calculated.

**Minimum engagement** applies per attendance, not per session: a casual's lines on the same local date with gaps ≤ `attendanceGapMinutes` (default 60) form one attendance; if the attendance totals less than the position's `minEngagementMinutes` (Miscellaneous Award cl. 11.2: 120; Clerks cl. 11.4: 180), one `MIN_ENGAGEMENT` top-up line at the ordinary rate plus loading is added. A staff member with `superApplicable = false` gets 0. **On-cost %** (payroll tax and workers' comp estimate) is a dashboard-only setting at `Center.settings.payroll.onCostPct`.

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

New permissions in `lib/rbac.ts`. Constants follow the existing convention, key → string, e.g. `STAFF_PROFILE_MANAGE: "staff:profile:manage"`, `FINANCE_STAFF_DASHBOARD_VIEW: "finance:staff_dashboard:view"`, `OPS_DASHBOARD_VIEW: "ops:dashboard:view"`; task files use the constant names, this table the strings.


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

## 7. Decisions (2026-12-01)

The owner delegated these decisions. Each was made from the verified research in §9 and what the LMS already does. Settings live in `Center.settings.payroll` unless marked fixed. **This is not legal advice**: items marked *adviser* ship as defaults that show "confirm with your adviser" next to the setting.

| # | Question | Decision | Setting |
|---|---|---|---|
| 1 | Award and level | Tutors and assessors: Miscellaneous Award MA000104, Level 1 for the first 3 months, then Level 2. Admin: Clerks MA000002. Supervisors and managers: award-free (*adviser*). Award minimums are shown beside rate cards as a **warning**, never a block. | Per position |
| 2 | Supervisors see money? | No. Supervisors get the ops view (utilisation, fill, attendance, no $). | `supervisorCanSeeMoney` = false |
| 3 | Admin staff login | No new role. Admin staff have a StaffProfile; their pay comes from time claims entered by finance, or a salary line. | Fixed |
| 4 | Contractors | Every tutor defaults to CASUAL. CONTRACTOR can only be chosen with an "adviser reviewed on" date recorded, and the profile shows a permanent banner. Super stays on unless the adviser review says otherwise (SGA Act s12(3)). | Per staff member |
| 5 | Centre cancels late | Less than 24 h notice: tutor paid 100% (at least the minimum engagement). 24 h or more: unpaid. If the tutor has already arrived, the minimum engagement is always paid. | `lateCancelHours` = 24, `lateCancelPayPct` = 100 |
| 6 | Assessment pay | Placement and promotion tests are paid only when run outside a paid session: hourly at the assessor rate for the default duration (placement 60 min, promotion 30 min). Flat fees only for salaried or contractor staff. | Paid types, minutes per type |
| 7 | Revenue basis | Accrual: invoiced ex-GST `subtotal` by issue date, minus refunds. A secondary "Cash received" tile is always shown. | Fixed |
| 8 | No-notice absence billable? | Yes when notice is under 24 h; the catch-up is still created. Billing and revenue allocation read the same setting. Tutor pay is unaffected. | `absenceNoticeHours` = 24 |
| 9 | Pay period and export | Fortnightly (weekly or monthly optional, with an anchor date). One generic CSV, one row per staff × date × pay item, which maps to the Employment Hero/KeyPay timesheet import. Xero Payroll AU API push is a later slice (Xero has no timesheet CSV import). | Frequency, anchor, pay-item codes |
| 10 | Minimum engagement | Per attendance, not per session (see §3.4): 120 min under the Miscellaneous Award, 180 min under Clerks, with same-day sessions grouped when the gap is 60 min or less (*adviser* on the grouping). | Per position; `attendanceGapMinutes` = 60 |
| 11 | Holidays | Entered by hand as centre closures tagged `PUBLIC_HOLIDAY` or `TERM_BREAK`. Work on a public holiday is paid at 250%. | Centre data |
| 12 | HYBRID availability | Means "either mode". A HYBRID session is paid at the PHYSICAL rate unless a HYBRID rate exists. | Fixed |
| 13 | Online vs in-person rates | One rate by default (mode null), with an optional ONLINE override that is never below the award minimum. Time-of-day penalties apply to both. | Rate card |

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

---

## 9. Decision research (verified 2026-12-01)

Checked 2026-12-01. This is not legal advice. Where an item is marked **needs adviser**, ship it as a configurable default and show a "confirm with your adviser" note on the setting.

Key sources:
- [MA] Miscellaneous Award 2020, consolidated to 1 Jul 2026: https://awards.fairwork.gov.au/MA000104.html
- [FWO-T] FWO, Award coverage for tutors: https://www.fairwork.gov.au/tools-and-resources/library/K600560_Award-coverage-for-tutors
- [CL] Clerks Award: https://awards.fairwork.gov.au/MA000002.html and pay guide https://calculate.fairwork.gov.au/ArticleDocuments/872/clerks-private-sector-award-ma000002-pay-guide.pdf.aspx
- [AWR] FWO, Annual Wage Review 2026: https://www.fairwork.gov.au/about-us/workplace-laws/annual-wage-review/annual-wage-review-2026
- [ATO-PS] ATO, Payday Super: https://www.ato.gov.au/businesses-and-organisations/super-for-employers/about-payday-super and https://www.ato.gov.au/businesses-and-organisations/super-for-employers/missed-or-late-payday-super-payments/getting-it-right-compliance-in-the-first-year-of-payday-super
- [REC] FWO, Record-keeping and pay slips: https://www.fairwork.gov.au/tools-and-resources/fact-sheets/rights-and-obligations/record-keeping-pay-slips
- [WOR] FWO, Whole of relationship test: https://www.fairwork.gov.au/find-help-for/independent-contractors/whole-of-relationship-test and https://www.fairwork.gov.au/about-us/workplace-laws/legislation-changes/closing-loopholes/independent-contractor-changes
- [TW] Teachworks, lesson statuses: https://intercom.help/teachworks-e2d272c6e669/en/articles/11472096-lesson-statuses
- [XERO] Xero, Payroll AU timesheets API: https://developer.xero.com/documentation/api/payrollau/timesheets
- [EH] Employment Hero, Timesheet Import (CSV): https://help.employmenthero.com/hc/en-au/articles/17426619544463-Set-up-your-Timesheet-Import-CSV
- [GST] ATO, Choosing an accounting method for GST: https://www.ato.gov.au/businesses-and-organisations/gst-excise-and-indirect-taxes/gst/accounting-for-gst-in-your-business/choosing-an-accounting-method

---

#### 1. "Award and classifications. Which award and level does each position sit under? Are your rates above the award minimum?"
- **Recommended decision:** Default tutors and assessors to the **Miscellaneous Award [MA000104]**, at Level 2 once they have 3 months' service and Level 1 before that. Default admin staff to the **Clerks—Private Sector Award [MA000002]**. Default managers and supervisors, and anyone engaged as a degree-qualified professional, to "award-free / adviser to confirm". Store `awardCode` and `classification` on the position as informational fields. Show the current minimums beside each rate card as a warning only, never as a block. From 1 Jul 2026 the Miscellaneous Award ordinary hourly rates are L1 $25.74, L2 $27.08, L3 $29.45 and L4 $32.13. A casual L2 tutor therefore earns at least $33.85/h with the 25% loading.
- **Why:** FWO says tutors of primary and high-school students are covered by the Miscellaneous Award, not the Teachers Award, unless the tutoring is part of a school's curriculum [FWO-T]. FWO also says this coverage is under review. Clause 4.2 of the Miscellaneous Award excludes managerial and professional employees [MA]. Clerks covers clerical and admin work [CL].
- **Configurable?** Yes, per position (award code, level and an optional minimum-rate warning value).
- **Confidence:** Tutors: verified, with the coverage review caveat. Admin, supervisors and degree-qualified tutors: **needs adviser**.

#### 2. "Visibility. May CENTER_SUPERVISOR see pay rates and margins…?"
- **Recommended decision:** No by default. Supervisors get the ops view (utilisation, fill and attendance, with no dollar figures), as §4 already proposes. A centre setting `supervisorCanSeeMoney` (default false) grants the money permissions without granting rate editing.
- **Why:** This is least privilege. Pay is personal information, and it matches the server-side stripping already planned.
- **Configurable?** Centre setting.
- **Confidence:** Product decision (likely).

#### 3. "Admin staff login. Do admin staff need to log in… a STAFF role is needed?"
- **Recommended decision:** No new role in v1. Admin staff get a `StaffProfile` with no login, or log in as CENTER_SUPERVISOR if they need the system. Their pay comes from time claims entered by FINANCE_ADMIN, or from a salary line. Add a `STAFF` role only when an admin needs to submit their own time claims.
- **Why:** YAGNI. The seven-role RBAC already covers every screen they need.
- **Configurable?** Fixed.
- **Confidence:** Likely.

#### 4. "Contractors. Are any tutors on ABNs? … whole-of-relationship test?"
- **Recommended decision:** Default every tutor to **CASUAL employee**. Keep `CONTRACTOR` as an engagement type, but require a recorded "adviser reviewed on <date>" field before it can be selected. Show a permanent banner on contractor profiles. Contractor lines have no loading or super, and the export marks them "pay by bill, not payroll".
- **Why:** Since 26 Aug 2024 the test is the whole of the relationship in practice, covering control, hours, tools and financial risk. The sham-contracting defence now requires a *reasonable* belief [WOR]. A tutor rostered into centre slots, using centre materials and software, under supervision, looks like an employee.
- **Configurable?** Per staff member, gated as above.
- **Confidence:** **Needs adviser** for each contractor.

#### 5. "Late cancellation. If the centre cancels at short notice, is the tutor paid? What notice threshold N?"
- **Recommended decision:** `lateCancelHours = 24` and `lateCancelPayPct = 100` (paid at the minimum engagement) for centre-initiated cancellations. A cancellation with more than 24 hours' notice pays nothing. A cancellation because every student withdrew is treated as centre-initiated. If the tutor has already arrived, pay at least the minimum engagement regardless.
- **Why:** The Miscellaneous Award has no cancelled-shift clause, so a pre-start cancellation is not an award entitlement (checked [MA] cl. 11; the SCHADS Award's 12-hour rule is a contrast, not a precedent). Once a casual is "required to attend", the 2-hour minimum applies (cl. 11.2). 24 hours matches the common AU student-notice window, so the centre can still bill late student cancellations against the cost. Teachworks pays nothing on Cancelled and keeps pay on Missed, with admin override [TW].
- **Configurable?** Centre setting (hours and %).
- **Confidence:** Likely. The 100% is a goodwill default, not an award rule.

#### 6. "Assessment pay. Which assessments are paid…? Flat or hourly?"
- **Recommended decision:** Pay initial placement and promotion tests, but **only when they are run outside a paid session** (a separate booking). An assessment done inside a paid session earns nothing extra. Basis: **HOURLY at the assessor rate on actual minutes**, using the default duration for the assessment type (initial 60 min, promotion 30 min). PER_SESSION flat fees are allowed only for salaried or contractor staff.
- **Why:** A flat fee for a casual employee can fall below the award minimum (hourly rate × time worked + loading, plus the 2-hour minimum). Hourly pay on a set duration is always compliant [MA cl. 11, 15].
- **Configurable?** Centre setting: which assessment types are paid, and the default minutes per type. Rate basis is set per rate card.
- **Confidence:** Likely.

#### 7. "Revenue basis. Accrual or cash for the dashboard?"
- **Recommended decision:** **Accrual** (ex-GST `Invoice.subtotal` by issue date, minus refunds), as §5.1 specifies. Add one secondary tile: "Cash received" (payments in the period). Label the main tile "Invoiced (accrual)".
- **Why:** Margin compares revenue with the cost of delivery in the same period, and accrual matches that. Many small businesses lodge GST on a cash basis (under $10m turnover they may choose) [GST], so show cash alongside, never instead.
- **Configurable?** Fixed (accrual primary). Cash is always shown as the secondary tile.
- **Confidence:** Likely.

#### 8. "Billable absence. Is a no-notice absence billable?"
- **Recommended decision:** Yes. Treat an ABSENT with less than 24 hours' notice as billable: no credit, but a catch-up package is still created as today. Notice of 24 hours or more is not billable, or is credited. Tutor pay is unaffected either way.
- **Why:** Late-notice cancellations are commonly charged at full fee or forfeited in AU tutoring terms (24h is common). The tutor and seat cost is already sunk (§3.5) [TW, "Missed" keeps cost and wage]. Australian Consumer Law limits blanket "no refund" terms, so keep the credit path.
- **Configurable?** Centre setting `absenceNoticeHours` (default 24) and `noticeAbsenceBillable` (default false). Billing and revenue allocation must read the **same** setting.
- **Confidence:** Likely.

#### 9. "Pay period. Weekly, fortnightly or monthly? Which payroll system, what format?"
- **Recommended decision:** Default to **fortnightly**, with weekly and monthly as options and an anchor date. The export has one row per staff member per date per pay item (ordinary, Saturday, Sunday, evening, public holiday, min-engagement top-up, assessment, allowance). Ship **one generic CSV**: employee external ID, DD/MM/YYYY date, start, end, units (hours), pay-item code and amount. It maps into the Employment Hero / KeyPay custom timesheet import, which needs employee code, date and either start/end or units [EH]. Add a **Xero Payroll AU API push** (timesheet lines need an earnings-rate ID, date and units) as a later slice, because Xero AU has no timesheet CSV import [XERO]. MYOB: CSV only, mapping unverified.
- **Why:** Fortnightly is the common AU cycle. Under Payday Super, super goes out each pay run, so shorter cycles mean more super transactions [ATO-PS].
- **Configurable?** Centre setting (frequency, anchor date, pay-item code mapping per payroll system).
- **Confidence:** Verified for EH and Xero mechanics. MYOB unverified.

#### 10. "Minimum engagement. Confirm the 2-hour casual minimum, and whether back-to-back sessions count as one attendance."
- **Recommended decision:** Confirmed: Miscellaneous Award **cl. 11.2**, casuals must be engaged and paid for at least 2 consecutive hours each time they attend work [MA]. Clerks is **3 hours** (cl. 11.4) [CL]. Apply the minimum **per attendance, not per session**. Group a casual's lines on the same local date into one attendance when the gap between them is 60 minutes or less. If the total is under the minimum, add one `MIN_ENGAGEMENT` top-up line at the ordinary rate plus loading.
- **Why:** The clause is "each time they are required to attend". Applying `max(minutes, minPaid)` to each session pays two back-to-back 60-minute sessions as 4 hours.
- **Configurable?** Per position: `minEngagementMinutes` (120 for Misc, 180 for Clerks). Centre setting: `attendanceGapMinutes` (default 60).
- **Confidence:** 2h verified. Grouping by a 60-minute gap **needs adviser**.

#### 11. "Holidays. Import per state, or enter by hand as centre closures?"
- **Recommended decision:** Hand entry in v1, as already planned. Mark each closure as `PUBLIC_HOLIDAY` or `TERM_BREAK`. Sessions on a day marked `PUBLIC_HOLIDAY` are paid at 250% for anyone who works [MA cl. 20, 26.4].
- **Why:** Holidays vary by state and region (for example, the NT Picnic Day even moves Payday Super deadlines [ATO-PS]). A feed is a later nice-to-have.
- **Configurable?** Centre data.
- **Confidence:** Verified (250% rate).

#### 12. "HYBRID availability: 'either mode' or 'mixed session'?"
- **Recommended decision:** HYBRID availability means **either mode**. A HYBRID *session* (mixed) is paid at the PHYSICAL rate unless a HYBRID rate exists.
- **Why:** It is the simplest reading and needs no new enum.
- **Configurable?** Fixed.
- **Confidence:** Product decision.

#### 13. "Different online and in-person rates."
- **Recommended decision:** Support both, but **default to one rate (mode = null)** and add an ONLINE override only if the centre sets one. Never let an online rate fall below the award minimum. Online is the same work under the Miscellaneous Award. Online pay is still subject to time-of-day penalties.
- **Why:** The award does not distinguish by mode. Tutoring tools mostly use rates per service or category, not per mode (TutorBird and Teachworks wage tiers).
- **Configurable?** Rate card.
- **Confidence:** Likely.

---

### Corrections (applied above) to the research doc

1. **Minimum engagement clause.** It is **cl. 11.2** in the consolidated Miscellaneous Award (to 1 Jul 2026), not "10.4(b)", and the text is now confirmed [MA]. Clerks is 3 hours, not 2 [CL].
2. **Per-session minimum is wrong.** PAY-3's `max(minutes, minPaidMinutes)` per session over-pays back-to-back sessions. Change it to a per-attendance top-up line (Q10).
3. **Penalty rates are missing.** For casuals, Miscellaneous Award cl. 20 pays 145% Mon–Fri outside 7am–7pm and on Saturday, 175% on Sunday and 250% on public holidays (120/150/250% for full-time and part-time). After-school sessions that end by 7pm are ordinary time. **Saturday sessions are not.** The rate cards need a time-band multiplier (weekday-evening, Saturday, Sunday, public holiday), and the PAY-3 fixture "60-min casual $40" must state its day. Overtime is 150% then 200% past 38 hours a week or 10 hours a day; this is rare for casual tutors, so flag it rather than calculate it.
4. **Miscellaneous Award rates are now retrieved** (L1–L4 above, effective first full pay period from 1 Jul 2026). Level 1 is the $25.74 entry floor, for the first 3 months only.
5. **Payday Super detail.** SG of 12% must *reach the fund within 7 business days of payday* (payday = day 0). It is calculated on **qualifying earnings**, and the SG charge is now ATO-assessed with daily compounding interest [ATO-PS]. The LMS export should flag the super amount per pay run, and the payroll system pays it. The $270,830 maximum contribution base was **not verified**; check it before using it.
6. **Award coverage nuance.** FWO adds that a tutor whose teaching is part of a school's curriculum falls under the Teachers Award. A degree-qualified tutor engaged as a professional may fall outside the Miscellaneous Award (cl. 4.2) [FWO-T, MA].
7. **Assessment flat fees** need a floor check for casual employees (Q6).
