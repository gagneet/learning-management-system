# Build the tutoring room before the course catalogue

AetherLearn already has most of the parts a small-group tutoring centre needs. The problem is that they are organised around courses and video, and the centre runs on something else: **a timeslot in which one tutor works with a configurable number of children, each on their own individual plan, and every minute and every piece of work, on screen or on paper, is recorded against that child and that session**. That is the Kip McGrath operating model, and the codebase is closer to it than a generic LMS would be. It has a per-student session enrolment carrying its own lesson and content, a multi-student live dashboard, help requests with priority, attendance that automatically creates catch-up work, multi-exercise homework with auto-grading, an age-level mastery ladder, and audit and approval primitives ([schema](../../prisma/schema.prisma); [live dashboard](../../app/dashboard/tutor/sessions/[id]/live/LiveSessionDashboard.tsx)). The P0 gaps are specific and fixable. The app has no file upload, so paper work cannot be photographed and marked. No client sends presence heartbeats, so active time stays at zero. Group size is not enforced on sessions. There is no per-student activity plan (tutor-led / computer / written) and no session-close step. Recording minors has no consent gate. Attendance does not feed billing or tutor pay. The schema already sketches several of these: `PhysicalWorkUpload` with QR identifiers and annotations, `WhiteboardState` and `ActivityLog` all exist but nothing uses them. The fastest route is therefore to finish and connect what is there, in the order given at the end of this report, before adding curriculum frameworks, GST invoicing, NAPLAN modes or offline sync. Two cautions apply throughout. The platform's "assessment age" ladder should become an internal ladder with Year-level labels on top, not the headline measure. And Kip McGrath's branding, curriculum and KipLearn product names must not be copied: the goal is functional equivalence only.

## One tutor, N children, N individual plans

### What the Kip model actually is

Kip McGrath describes its product as "individually tailored, teacher led, small group lessons" ([KME Annual Report FY2026](https://announcements.asx.com.au/asxpdf/20260828/pdf/073d80b716cd02.pdf)). Most children attend **once a week, for one subject (English or Maths), aged 6–16** ([Kip McGrath AU](https://www.kipmcgrath.com.au/); [pricing](https://www.kipmcgrath.com.au/pricing)). Current Australian pages give **60 minutes** for both centre and online sessions. Sessions combine "written and computer-based activities" with "one-on-one learning time with the tutor" ([Belconnen centre](https://www.kipmcgrath.com.au/belconnen); [onscreen tutoring](https://www.kipmcgrath.com.au/onscreen-tutoring)). The familiar figures of **80 minutes and "up to 4/5 students"** come from UK centres and older material ([Wandsworth recruitment](https://kipmcgrathwandsworth.co.uk/recruitment/); [Leeds FAQ](https://tutorleeds.wordpress.com/frequently-asked-questions/)), and one UK FAQ describes the lesson as "six activity sessions". No official Australian page states a maximum group size. Both lesson length and group size should therefore be centre settings, which matches the user's requirement that group size be configurable rather than hard-coded.

The pedagogy is placement-then-progression. A free 40–60 minute assessment, conducted by a qualified teacher and mixing computer and written tasks, identifies the child's "current year level and any learning gaps". It ends in a parent meeting where goals are "set and agreed" ([assessment](https://www.kipmcgrath.com.au/assessment); [educational programme](https://www.kipmcgrath.com.au/educational-programme)). The child then "progresses at their own pace" in a structured programme. Tutor job ads say the custom software lets tutors deliver lessons "with minutes of planning and very little marking" ([HIA jobs listing](https://jobs.hia.com.au/jobview/detail/15345ee7ee24cb8ee5abd9beac1ee77b)). Homework is "further reinforcement of the lesson". It may be paper, computer-based or both, and is never on topics not yet covered with the tutor ([Wandsworth](https://kipmcgrathwandsworth.co.uk/recruitment/); [Malaga](https://kipmcgrathmalaga.com/)). Parents use a portal to review homework, reschedule lessons and manage payment plans ([Belconnen](https://www.kipmcgrath.com.au/belconnen)). Billing is per session (RRP $78, varying by centre), with make-up lessons for missed sessions and no lock-in contract ([pricing](https://www.kipmcgrath.com.au/pricing)). Franchise fees scale with "the volume of lessons being provided", so **every delivered lesson is a royalty and billing event**, and head office tracks about 80.5 lessons per centre ([KME FY2026](https://announcements.asx.com.au/asxpdf/20260828/pdf/073d80b716cd02.pdf)).

### The unit of work is the student-in-session, not the course

Translated into software, the core object is a **session** (room, time, tutor, mode, capacity). It holds N **student-in-session** records, and each of those holds the child's own ordered plan of 4–6 activities typed TUTOR_LED, COMPUTER or WRITTEN. The plan is auto-generated from where the child sits in their programme and adjusted by the tutor. The scheduling trick, inferred from the "six activity sessions" plus "one to one tuition, overseeing written and computer activities" descriptions, is to **stagger activity types so only one child needs the tutor at a time** while the others work independently. Kumon's centre flow gives a complementary state machine: arrive → exchange homework → correct last mistakes → classwork → graded → instructor review → homework issued → depart ([Kumon Parents Guide](https://www.kumon.com/assets/us-en/pdfs/KUMON_PARENTS_GUIDE.pdf); [Kumon: Role of Instructors](https://www.kumongroup.com/eng/about-kumon/method/instructor/role/)). Online delivery mirrors the centre exactly: the same per-student plan and materials, with live video. Kip's AU online product is "not an app", but live tutoring with a qualified teacher in a small group ([onscreen tutoring](https://www.kipmcgrath.com.au/onscreen-tutoring)). The Kip-powered US platform Tutorfly used small-group video plus **breakout rooms for individual work** ([Stanford NSSA](https://nssa.stanford.edu/organizations/tutorfly-holdings-inc)).

Billing and pay attach to different levels, and the data model must keep them apart. **Tutor pay attaches to the session**: the tutor works the slot regardless of how many children turn up. **Billing attaches to each student-in-session**, driven by a policy status rather than measured minutes. Teachworks charges "Missed" (no adequate notice) at full price and zeroes "Cancelled". TutorBird treats "Unrecorded" as billable until marked ([Teachworks lesson statuses](https://intercom.help/teachworks-e2d272c6e669/en/articles/11472096-lesson-statuses); [TutorBird](https://www.tutorbird.com/?p=4620)).

### Group size: configurable, with an evidence-based warning

The user wants groups larger than Kip's roughly five. The evidence supports making that possible but flagging it. Evidence for Learning rates small-group tuition at **about +4 months of progress**, with effectiveness dropping noticeably **above 6–7 students** ([E4L small group](https://evidenceforlearning.org.au/education-evidence/teaching-learning-toolkit/small-group-tuition)). One-to-one tuition is about +5 months, with primary (+6) and literacy (+6) effects larger than secondary (+4) and maths (+2) ([E4L one-to-one](https://evidenceforlearning.org.au/education-evidence/teaching-learning-toolkit/one-to-one-tuition/)). The right design is a centre default capacity (for example 5), a per-session and per-cohort override, a hard ceiling set by the centre admin, and a soft warning on the planner whenever a session exceeds 6. Today `ClassCohort.maxCapacity` defaults to 20 and is enforced atomically when members join a cohort ([members route](../../app/api/academic/classes/[id]/members/route.ts)). `SessionTemplate.maxCapacity` defaults to 15 but is only displayed. Nothing caps how many `StudentSessionEnrollment` rows a session can hold ([students route](../../app/api/academic/sessions/[sessionId]/students/route.ts); [manage route](../../app/api/academic/sessions/manage/route.ts)). Make-up bookings will need exactly this per-session capacity check, so it is foundational.

## The P0 core: what must work before anything else

The table below sets out the minimum feature set that delivers the user's stated core. It covers time recording, audit, attendance, homework, the student portal, configurable groups, individual student workspaces with a tutor overview, recordings, a complete record of online and offline work, and paper-to-digital marking. "Current" summarises the codebase survey ([current codebase notes](notes/current_codebase.md)).

| # | Requirement (P0) | Why / evidence | Current state |
|---|---|---|---|
| 1 | **Configurable capacity** at centre, cohort and session level, enforced on every session enrolment (including make-ups), with a soft warning above 6 | E4L drop-off above 6–7 | Cohort only; session uncapped |
| 2 | **Per-student session plan**: ordered activities (TUTOR_LED / COMPUTER / WRITTEN), auto-filled from next-content and the previous session's "plan for next time", editable by the tutor | Kip "minutes of planning"; staggered rotation | `StudentSessionEnrollment` has lesson/course/exercise JSON; next-content API exists; no typed activity list |
| 3 | **Student workspace**: on sign-in during a session, the child sees only their own plan, current activity, exercise player, "I need help" and private tutor messages | Kip individual programs; NN/g one-action navigation for young children | Exercise player and help page exist; no session-scoped "my plan" view |
| 4 | **Tutor console**: a grid of all students sorted by need (help requested, stuck, idle, finished, on track), elapsed timers, and a "last visited" rotation tracker | Lumilo real-time analytics improved learning ([Holstein et al.](https://par.nsf.gov/servlets/purl/10113028)); Matific/EP live views | Live dashboard with help requests and `activeMs` exists |
| 5 | **Focus mode**: tap one student to open a live read-only mirror of their workspace, their history, a notes pane, and mark-now actions; online, a one-to-one audio/video channel (breakout) | User requirement; Tutorfly breakout rooms | Student detail sidebar exists; no workspace mirror; whiteboard schema unused |
| 6 | **Presence and active time**: a client heartbeat from every student workspace, per-activity start/finish, idle detection | Time recording requirement | Presence API built; **no client calls it**, so `activeMs` stays 0 |
| 7 | **Attendance with two layers**: a business status that drives billing and pay (Present / Late / Absent-notified / Absent-no-notice / Cancelled-by-centre / Make-up), plus physical arrival and departure timestamps | Teachworks/TutorBird pattern; duty of care for minors | Status enum and bulk marking exist; no timestamps; LATE has no arrival time |
| 8 | **Tutor time**: session-level tutor hours derived from delivered sessions (scheduled duration × status), with manual adjustment under approval | Teachworks per-lesson payroll; Kip royalty basis | Only free-form `TUTOR_PAYMENT` ledger rows |
| 9 | **Unified work record**: every online attempt, paper upload, tutor-led note and homework submission written as an append-only event against student + session (+ activity) | "All online and offline work recorded" | `ActivityLog` schema-only; attempts and completions scattered across models |
| 10 | **Paper-to-digital**: file storage; camera capture on the tutor tablet during the session; per-student, per-assignment printable PDF with QR; photo upload from home; auto-attach by QR; annotate and mark; counts as that student's work | Seesaw QR printouts; Crowdmark per-page QR | **No upload anywhere**; `PhysicalWorkUpload` (QR `AE-{student}-{exercise}-{session}`, annotations) schema-only |
| 11 | **Homework lifecycle**: issued at session close from that session's content; to-do list in student portal; statuses assigned / in progress / submitted / late / missing / excused / returned-for-correction / resubmitted; auto-mark plus manual queue; draft-then-release feedback | Kumon correction loop; Google Classroom statuses | Multi-exercise homework, tracker, marking queue exist; no late/missing/excused, no correction loop |
| 12 | **Session close**: one screen per student confirming attendance, auto-filled time and work done, structured parent note (covered / did well / needs help), internal note, homework issued, plan for next session; mandatory before the session can close | Teachworks mandatory completion; Cluey per-session report | `TutorNote` INTERNAL/EXTERNAL exists; no close workflow |
| 13 | **Audit** extended to attendance edits, mark changes, upload deletions, recording access and child-record views and exports; append-only | User requirement; OCG record-keeping; APP-grade practice | `AuditEvent` and helpers exist, called from few places |
| 14 | **Recordings**: off by default; enabled per enrolment only with an active parental consent record; consent captured at the start of the recording; retention period; access limited to the family and centre staff; every playback audited | Australian surveillance law places the consent onus on the recorder ([Uni Adelaide](https://www.adelaide.edu.au/legalandrisk/news/list/2020/05/25/hosting-a-zoom-meeting-pause-before-you-record)); Cluey records every session ([Cluey FAQ](https://clueylearning.com.au/faq/)) | Daily cloud recording exists; no consent gate |
| 15 | **Minimal consent ledger**: who (guardian), what (recording, photos of work, data use), when, policy version, withdrawal | Prerequisite for #10 and #14; COP Code direction | None |
| 16 | **Shared-device sign-in**: tutor signs a child in from the console, or the child picks their photo plus a picture-PIN on a registered centre device; idle auto sign-out; an "I'm finished" button | WCAG 3.3.8; Clever Badges; ChromeOS MGS | Email + password only |

Several of these rows need more detail than the table can hold.

### The tutor console is the product

The best evidence in the whole research set concerns the tutor's view. Holstein, McLaren and Aleven's Lumilo gave teachers real-time indicators of which students were stuck, idle or gaming the system. In a field experiment it **improved learning and narrowed gaps across prior-ability levels**, the first experimental demonstration that teacher–AI awareness tools help students ([NSF PAR](https://par.nsf.gov/servlets/purl/10113028); [Stanford SCALE](https://scale.stanford.edu/ai/repository/student-learning-benefits-mixed-reality-teacher-awareness-tool-ai-enhanced-classrooms)). Commercial live views (Matific Live Classroom, Education Perfect's Who's Online and Monitor tab, the Mathletics teacher console) show "who is online and what they are doing" but no help queue or stuck detection ([Matific](https://help.matific.com/hc/en-us/articles/16659149273873-Live-Classroom); [EP](https://intercom.help/education-perfect/en/articles/14792765-how-do-i-know-students-are-focusing-on-their-work-in-class); [Mathletics](https://knowledgebase.mathletics.com/mathletics-teacher-console-map-and-summary)). That gap is a differentiation opportunity, and the existing `HelpRequest` priority and status model already covers half of it.

The console tile for each child should show:

- current activity and type
- time on it
- time since last answer
- score so far
- a status chip combining colour, icon and label, so it is not colour-only (WCAG 1.4.1)
- minutes since the tutor last visited

Alerts should be silent on the tutor's device and throttled per student, with a snooze control. Mathletics' "student view" writes real data into the student's record ([Mathletics](https://knowledgebase.mathletics.com/what-are-my-first-steps/step-2-check-out-the-student-view)), so focus mode must be a read-only mirror plus explicit tutor actions, never impersonation. The layout should work one-handed on a tablet while walking the room: primary actions in the bottom third, targets of 48 px or more, and quick-reply chips ("Coming over", "Try hint 2"). These ergonomics are practitioner guidance rather than tested findings.

### Online sessions: AV from the meeting tool, workspaces from the LMS

The user wants Teams and Zoom. The codebase stores only a pasted `meetingLink` and a `provider` enum, with no Graph or Zoom API, while Daily.co is fully integrated with rooms, tokens and recording ([video service](../../lib/video-service.ts)). The inferred design that satisfies "each student in their own space, tutor sees all, can focus on one" is this. **The per-student workspace and the tutor console live in the LMS for every session mode.** The meeting tool supplies only audio and video. In a Teams or Zoom session, the tutor uses that tool's breakout rooms or a direct call for one-to-one focus. In a Daily session, the LMS can open a private tutor–child channel programmatically. Either way, the LMS's own heartbeat stays the source of truth for presence. Teams and Zoom attendance reports (name, join and leave times, duration) can later be imported and matched to the roster by email, with these caveats ([Microsoft Learn](https://learn.microsoft.com/en-AU/MicrosoftTeams/teams-analytics-and-reports/meeting-attendance-report); [Monash Zoom](https://www.monash.edu/learning-teaching/teachhq/learning-technologies/zoom/how-to/attendance-report-in-zoom); [UNC Zoom](https://tdx.unc.edu/TDClient/33/Portal/KB/PrintArticle?ID=54)):

- only the organiser can pull the report
- guests in the lobby who were never admitted do not appear
- rejoins create duplicate rows

That import is P1. In-centre and online sessions then share one console, one plan and one work record, which is exactly how Kip describes its online product.

### Paper-to-digital is the biggest missing capability

Written worksheets are a third of the Kip activity mix, and there is currently **no file upload, storage client or upload dependency anywhere in the app** ([current codebase notes](notes/current_codebase.md)). Three proven patterns exist:

- **Seesaw** prints activities as PDFs carrying a QR code. The student scans it to reopen the activity and uploads a photo of the finished paper ([Seesaw print](https://help.seesaw.me/hc/en-us/articles/360055982572)).
- **Crowdmark** prints a unique QR on every page of a per-student booklet, so scans arrive in any order and route themselves. Unreadable pages are reported rather than silently dropped ([Crowdmark](https://crowdmark.com/help/administered-assessment-cheat-sheet/); [upload errors](https://www.crowdmark.com/help/fixing-errors-in-assessment-upload)).
- **Gradescope** extracts "ink" by comparing scans against a fixed blank template and groups similar answers for batch rubric marking. This works only with fixed templates and has no published handwriting accuracy ([Gradescope](https://guides.gradescope.com/hc/en-us/articles/24838908062093); [Carleton](https://www.carleton.edu/ltc/ltc-archives/news/february-25-2025-gradescope/)).

At centre scale the Crowdmark pattern in miniature is right. Generate a per-student, per-assignment PDF whose pages carry a QR encoding assignment, student and page. This extends the existing `PhysicalWorkUpload.qrCodeIdentifier` format. In the session, the tutor photographs the sheet from the console. At home, a parent or student photographs it through the portal. Both routes attach automatically to the right submission. The tutor then marks with pen annotation and an optional voice note (Seesaw's preferred feedback form), records a score or rubric result, and releases it. Handwriting OCR is for matching names and IDs, not marking, and Gradescope-style grouping only pays off for centre-wide standard worksheets. Both are P2.

### Homework should be short, linked and corrected, not punished

The Australian evidence base gives homework **about +5 months** (secondary +5, primary +3) at very low cost but low evidence security. Effects are higher when homework is **linked to class learning and receives feedback**, set **about twice a week** per subject, and of high quality rather than high volume. Impact falls as time spent rises, and homework should never be a punishment because disadvantaged students lack space, devices and support ([E4L homework](https://evidenceforlearning.org.au/education-evidence/teaching-learning-toolkit/homework)). That translates directly into P0 behaviour. Homework is issued at session close from that session's content, which also enforces Kip's rule against untaught topics. Every submission gets at least item-level auto-feedback plus a short tutor comment. Non-completion carries no penalty. An in-centre "homework club" slot is the equity fallback.

Mechanically, adopt three established conventions:

- **Google Classroom** distinguishes "missing", "excused" and a zero, and lets students resubmit after work is returned ([Classroom grades API](https://developers.google.com/workspace/classroom/guides/key-concepts/grades); [feedback](https://support.google.com/edu/classroom/answer/9093530)).
- **Education Perfect** allows late work for 7 days by default, flagged as late ([EP assigning](https://help.educationperfect.com/article/1991-assigning-a-task)).
- **Kumon** runs a correction loop in which the child redoes only the wrong items, marked within about 24 hours ([Kumon Connect](https://kumon.com/kumon-connect)).

The existing `HomeworkAssignment` and `HomeworkExercise` models already cover the multi-item structure. They lack late, missing and excused statuses and a returned-for-correction state. MATCHING, SHORT_ANSWER, LONG_ANSWER and WORKSHEET items are not auto-graded, so they must land in the manual queue ([exercises lib](../../lib/exercises.ts)).

## P1 and P2 layers: curriculum, reporting, compliance and billing

Once the room works, four layers turn it into a business that Australian parents, regulators and accountants will accept. The priorities below assume the P0 core is live.

### Curriculum: tag to AC v9 first, and demote "assessment age" to an internal ladder

The Australian Curriculum v9.0 (released May 2022, implemented from 2023) organises F–10 as learning areas → year levels → strands → **content descriptions with stable codes such as `AC9EFLA03`**, plus year-level achievement standards ([ACARA structure](https://australiancurriculum.edu.au/f-10-curriculum/structure); [curriculum changes](https://www.australiancurriculum.edu.au/resources/stories/curriculum-changes); [Reading Australia v9 codes](https://readingaustralia.com.au/?p=16563)). ACARA publishes a downloadable maths scope and sequence that can seed an import ([ACARA maths S&S](https://www.australiancurriculum.edu.au/content/dam/en/curriculum/ac-version-9/downloads/mathematics/mathematics-scope-and-sequence-f-10-v9.docx)).

The states diverge in ways that matter for tagging:

- **NSW** teaches NESA syllabuses organised by Stages (ES1 = K through Stage 5 = Years 9–10), with new English and Maths K–10 now implemented ([NESA timeline](https://www.nsw.gov.au/education-and-training/nesa/about/strategies-and-reforms/curriculum-reform/timeline)).
- **Victoria** moves to Victorian Curriculum 2.0 in full from 2026, and the v1.0 site is decommissioned on 31 Dec 2026 ([VCAA](https://www.vcaa.vic.edu.au/curriculum/foundation-10/victorian-curriculum-f-10-version-20)).
- **Queensland** adopts v9 directly ([QCAA](https://www.qcaa.qld.edu.au/p-10/aciq/version-9/learning-areas/p-10-mathematics)).
- **Senior years** are entirely state-specific (HSC, VCE, QCE, WACE, SACE), and all of them feed the ATAR, which is a **rank**, not a score ([UAC](https://uac.edu.au/index.php/future-applicants/atar/how-your-atar-is-calculated)).

Mathletics handles this by publishing per-framework alignment documents for AC v9, the NSW syllabus and individual states ([Mathletics AC v9](https://west.cdn.mathletics.com/CurriculumAlignmentDocs/Australia/Australian%20Curriculum%20v9%20years%20F%20-%206%20Activities%20(Courses)%20&%20Skill%20Quests.pdf); [NSW ES1–S3](https://west.cdn.mathletics.com/CurriculumAlignmentDocs/Australia/NSW/NEW%20NSW%20Syllabus%20ES1%20-%20S3%20Activities%20(Courses).pdf)). The codebase's `curriculumCode` is a free-text string whose own examples are v8-style (`ACELA1470`, `ACMNA023`). The required model is a `CurriculumFramework` → `CurriculumOutcome` catalogue with many-to-many tags on lessons, exercises and questions. AC v9 comes first (P1). NSW and VC 2.0 crosswalks and senior syllabus dot-points follow (P2).

The age-based ladder (5.1 to 18.12, with 25 lessons per level per subject) deserves an honest critique. It works as a **motivating, fine-grained mastery ladder** in the Kumon tradition, where placement is deliberately independent of age or grade ([Kumon starting point](https://www.kumon.com/resources/the-kumon-starting-point-building-confidence-from-day-one/)). The promotion-test and history tables give a clean growth story. As the parent-facing measure, though, it fails on four counts:

- **Psychometrics.** Pearson says age and grade equivalents "should not be used for making diagnostic or placement decisions" and cannot be averaged ([Pearson](https://www.pearsonassessments.com/pai/ca/RelatedInfo/InterpretationAgeGradeEquivalents.htm)). ACER's PAT deliberately does not report reading age ([ACER PAT](https://schoolsupport.acer.org/hc/en-au/articles/10560078708111)). UK guidance is blunt: "Don't use the reading age if you can avoid it" ([TES](https://www.tes.com/magazine/article/teachers-should-be-wary-taking-reading-age-read)).
- **Uneven profiles.** The national learning progressions' levels **do not align across sub-elements** ([ACARA literacy progression](https://australiancurriculum.edu.au/resources/national-literacy-and-numeracy-learning-progressions/national-literacy-learning-progression/how-is-the-literacy-progression-structured)), so one age per subject hides profiles such as strong number but weak measurement.
- **Vocabulary.** Australian parents think in Year levels, Stages, A–E grades and NAPLAN proficiency.
- **Senior years and content load.** The 17.x and 18.x levels are meaningless for Years 11–12, and 168 levels × 25 lessons per subject is an enormous authoring burden.

The recommendation is to keep `AssessmentAge` as the internal ladder and make `australianYear` (or the NSW Stage) mandatory. Show "working at Year 3, Term 2 level (about 6 months behind current Year 4)" as the primary label. Record a per-strand diagnostic. Replace the ladder with syllabus units for senior years.

**NAPLAN** belongs in P2 as a product hook rather than a core. It is an online adaptive test in Years 3, 5, 7 and 9 each March. Since the 2023 scale reset it reports four proficiency levels per domain (**Exceeding, Strong, Developing, Needs additional support**), and results from 2023 onward are not comparable with earlier years ([NAP results](https://www.nap.edu.au/naplan/results-and-reports)). The 2027 window is 10–22 March ([NESA key dates](https://www.nsw.gov.au/education-and-training/nesa/key-dates/naplan)). Three hooks follow from this:

- an intake form where parents enter their child's Individual Student Report levels to seed placement
- parent reports that use the four official labels for literacy and numeracy, without predicting a score
- a Term 4 to Term 1 prep mode with adaptive practice and a rubric-marked writing task

### Parent reporting fills the gap A–E grades leave

Under Regulation 59 of the Australian Education Regulations 2023, schools must give parents plain-language written reports **at least twice a year**, with A–E or equivalent grades for Years 1–10 ([Commonwealth reporting guide](https://schools.education.gov.au/schoolshub/help/files/2025.Compliance.Certificate.Reporting.Guide); [NSW reporting](https://curriculum.nsw.edu.au/assessment-and-reporting/reporting-and-using-grades)). ACER reports that parents and teachers agree A–E grades "don't sufficiently show student progress" ([ACER](https://www.acer.org/gb/news/article/report-cards-report-card-showing-potential-but-with-room-for-improvement)). Frequent, evidence-backed growth reporting is the tutoring centre's value proposition. Cluey sends a tutor report after every session covering topics, strengths, areas needing help and progress ([Cluey FAQ](https://clueylearning.com.au/faq/)). Kip promises "regular progress reports".

The cadence should have three tiers:

- **Per session:** a short shared note, produced by the P0 close form.
- **Weekly:** a digest per child (P1).
- **Termly:** a growth report aligned to school terms (P1), showing start-to-now on the Year-level scale, outcomes mastered by AC v9 code in plain English, and next goals. A NAPLAN-style dot-and-band visual suits it.

Google Classroom's guardian summaries are a good template for the digest: daily or weekly, skipped when there is no activity, unsubscribable, and listing missing and upcoming work ([Classroom guardian summaries](https://support.google.com/edu/classroom/answer/6386354?hl=en)).

The codebase supports none of this delivery yet. Notifications are in-app only, polled every 30 seconds, with no email, SMS or push dependency. Five parent sub-pages redirect to the dashboard. `User.parentId` allows **only one parent account per child**, which breaks separated-household and two-guardian families and needs a guardian join table (P1) ([NotificationProvider](../../components/NotificationProvider.tsx); [next.config](../../next.config.ts)). Parents are mostly on phones, and Mandarin, Arabic, Vietnamese, Cantonese and Punjabi are the top non-English home languages ([ABS Census 2021](https://www.abs.gov.au/statistics/people/people-and-communities/cultural-diversity-census/2021)). The digest should therefore be mobile-first, written at about a Year 6–7 reading level, and translated (P2, including right-to-left layout for Arabic). Tutor free text should be machine-translated with a clear label.

### Compliance: build to APP grade even where centres are exempt

Most tutoring centres (turnover of $3m or less) sit inside the small-business exemption, which the 2024 amendments did not remove ([Digital Rights Watch](https://digitalrightswatch.org.au/2025/06/09/2025-privacy-reform-explainer/)). A multi-centre platform should still meet APP-grade standards, for three reasons:

- The **statutory privacy tort** (in force by June 2025) appears to reach small businesses ([Coleman Greig](https://colemangreig.com.au/insights/publications/concerns-for-business-under-the-privacy-and-other-legislation-amendment-act-2024/)).
- The **Children's Online Privacy Code** must be registered by **10 Dec 2026**. Its draft restricts direct marketing, nudge techniques and location tracking and weighs children's best interests ([OAIC COP Code](https://www.oaic.gov.au/privacy/privacy-registers/privacy-codes/childrens-online-privacy-code); [Allens](https://www.allens.com.au/insights-news/insights/2026/04/draft-childrens-online-privacy-code-proposed-protections-to-have-material-impact-on-online-services/)).
- The **Notifiable Data Breaches** scheme requires breaches to be assessed within 30 days and notified promptly where serious harm is likely ([OAIC NDB](https://www.oaic.gov.au/privacy/privacy-guidance-for-organisations-and-government-agencies/preventing-preparing-for-and-responding-to-data-breaches/data-breach-preparation-and-response/part-4-notifiable-data-breach-ndb-scheme)).

Whether the final code covers tutoring platforms, and whether the vendor itself exceeds the exemption threshold, remain open questions to check after registration.

**Child safety** is where software can enforce policy:

- **WWCC.** Tutoring is child-related work, and NSW and Victoria require a Working With Children Check ([NSW OCG](https://ocg.nsw.gov.au/working-children-check/who-needs-check); [vic.gov.au](https://www.vic.gov.au/WWC-Check-explained)). From **19 Oct 2026** Victorian organisations must notify the regulator of engaged workers through "WWC Connect" ([vic.gov.au Oct 2026](https://www.vic.gov.au/early-childhood-update-october-2026/changes-working-children-check)). Store check number, state, type, expiry, verifier and WWC Connect flag, with expiry alerts and a scheduling block on lapsed checks (P1). Rules for Queensland (blue card), WA, SA, ACT, Tasmania and the NT were not verified and need state-by-state confirmation.
- **Standards.** Victoria's 11 Child Safe Standards require child-focused complaint processes (Standard 7) and documented policies (Standard 11). NSW Standard 8 requires online environments to follow the code of conduct ([CCYP](https://ccyp.vic.gov.au/child-safe-standards/new-child-safe-standards-now-apply); [NSW OCG guide](https://ocg.nsw.gov.au/sites/default/files/2021-12/g_CSS_GuidetotheStandards.pdf)).
- **Software features** (P1, extending the existing ticket and audit models):
  - messaging only within enrolment relationships, parent-visible, with no deletion by tutors and a report button
  - an incident and complaint register usable by children
  - versioned policy acknowledgements for staff

The under-16 social media minimum age law (in effect 10 Dec 2025) **excludes services whose primary purpose is education, and excludes messaging** ([Dept of Infrastructure](https://www.infrastructure.gov.au/department/media/news/new-social-media-minimum-age-rules)). Avoiding public profiles, follower graphs and open discovery keeps the platform outside it.

**Retention** should be configurable per record class (P1):

- financial records: at least 5 years under the ATO rule (not verified this session)
- voucher-funded financial records: 7 years ([Service NSW T&Cs](https://www.service.nsw.gov.au/terms-and-conditions/active-and-creative-kids-voucher-providers))
- child-safety and incident records: long-term (the Royal Commission recommended 45 years; not verified this session)

Records should be archived rather than deleted, which matches the codebase's existing ARCHIVED soft-delete convention.

### Billing: per-session, GST-inclusive, credit-aware

Individual private tutoring is generally **not GST-free**, because the GST-free adult and community education categories exclude individual private tuition ([ATO ACE](https://www.ato.gov.au/businesses-and-organisations/gst-excise-and-indirect-taxes/gst/in-detail/your-industry/gst-and-adult-and-community-education-courses)). GST-registered centres therefore need tax invoices showing the ABN and 10% GST. Today the codebase accepts an arbitrary manual `tax` value and defaults currency to USD ([invoices route](../../app/api/finance/invoices/route.ts)). Per-centre GST settings and an AUD default are P1.

The Kip-equivalent model is **per-session charges generated from attendance status**, paid by direct debit or card on a payment plan, with make-ups. The established make-up mechanism is a **credit issued at attendance time** under a notice-deadline rule. Notice before the deadline earns a credit. Notice after it is billed as "Absent, No Make-Up". Credits can be partial, expire and be capped, and tutors can override with an audit trail ([TutorBird](https://www.tutorbird.com/?p=14313); [My Music Staff](https://www.mymusicstaff.com/?p=5385)). Make-ups must book only into sessions with spare capacity, which is why P0 row 1 matters.

The current `CatchUpPackage` is a self-study resource pack, not a rescheduled lesson or a credit. It should stay as the "work you missed" companion while a separate make-up credit model handles the booking. Cancellation and forfeiture terms carry unfair-contract-terms risk under the regime enacted from 9 Nov 2023 ([ACCC](https://www.accc.gov.au/business/selling-products-and-services/small-business-toolkit/unfair-contract-terms/types-of-terms-that-may-be-unfair)), so terms should be versioned and accepted at enrolment.

**Vouchers are low priority.** NSW Active and Creative Kids explicitly lists academic tutoring as ineligible ([Service NSW](https://www.service.nsw.gov.au/terms-and-conditions/active-and-creative-kids-voucher-providers)). NSW Small Group Tuition and Victoria's tutoring programs are run by schools employing tutors directly, not as vouchers for private centres ([NSW SGT](https://education.nsw.gov.au/teaching-and-learning/curriculum/small-group-tuition); [Vic TLI](https://www2.education.vic.gov.au/pal/tutor-learning-initiative)).

### Consolidated P1 and P2 catalogue

| Area | P1 | P2 |
|---|---|---|
| Scheduling | School-term calendar with state holidays (rule generation currently creates sessions in holidays); rooms; tutor availability; double-booking checks | Waitlists |
| Attendance | Make-up credits plus self-booking into spare capacity; parent sign-out / authorised collectors; Teams and Zoom attendance import | Kiosk or QR check-in |
| Time and pay | Rate cards; tutor pay from delivered sessions; timesheet approval (uses existing `PAYROLL_EXCEPTION` approval) | Payroll / Xero export |
| Homework | Comment bank; voice feedback; recurring sets (about twice weekly) | Peer review |
| Paper | Per-page QR booklets | Template ink extraction, answer grouping, OCR ID matching |
| Curriculum | AC v9 outcome catalogue and tags; Year-level primary labels; per-strand diagnostic; assessment booking → parent results meeting → agreed goals | NSW Stage and VC 2.0 crosswalks; senior syllabus units; NAPLAN intake and prep; spaced review of mastered outcomes at 1, 7 and 30 days ([spacing meta-analysis](https://pmc.ncbi.nlm.nih.gov/articles/PMC10368606)) |
| Parents | Weekly digest via email/SMS; termly report; guardian join table (multiple guardians); parent–tutor messaging | Translations for the top 5 languages, right-to-left support |
| Compliance | WWCC register and scheduling block; incident and complaint register; retention policies; NDB breach log with 30-day timer; versioned terms acceptance | Data-export self-service |
| Billing | AUD and GST tax invoices with ABN; invoices generated from attendance; card and direct-debit gateway; credits; sibling discounts | Voucher redemption method; franchise and centre roll-up reporting |
| UX | Age-tier presentation profile from the user record; tap alternative for every drag; reading-support settings; gamification defaults revised | Offline PWA with background sync; i18n |

## UX patterns for five-year-olds, teenagers, tutors and parents

Child UX differs by band, and the research is firmer for under-12s than for teenagers. NN/g's work with children aged 3–12 recommends:

- **touch targets of at least 2 cm** for young children, four times the adult size
- a tap alternative to every drag
- shallow navigation that auto-advances to the next item
- spoken or visual instructions that show the goal first

Motor skills reach adult range by about 11, but "mental development still calls for simpler interfaces" ([NN/g physical](https://www.nngroup.com/articles/children-ux-physical-development/); [NN/g cognition](https://www.nngroup.com/articles/kids-cognition/)). Audio must supplement visuals, never replace them, because browsers block autoplay. WCAG 2.2 AA is the defensible baseline. Its child-relevant criteria are 2.5.8 target size (at least 24 px), **2.5.7 dragging alternatives** and **3.3.8 accessible authentication** (no memory test without an alternative) ([W3C WCAG 2.2](https://www.w3.org/WAI/standards-guidelines/wcag/new-in-22/)).

For dyslexia, **spacing and size matter more than special fonts**. OpenDyslexic did not improve reading, and Dyslexie's advantage vanished once Arial's spacing was matched ([Kuster et al. 2017](https://link.springer.com/article/10.1007%2Fs11881-017-0154-6); [Marinus et al. 2016](https://pubmed.ncbi.nlm.nih.gov/27194598/)). The existing "dyslexia" accessibility mode should therefore change spacing and size, not just the typeface. The existing `User.ageTier` should drive layout from the database, not from localStorage as it does today ([ThemeContext](../../contexts/ThemeContext.tsx)). It should be set by the tutor from age and reading level, so a 10-year-old with low reading gets the read-aloud defaults.

Sign-in on shared centre devices is a P0 UX issue, because the current email-and-password login fails 3.3.8 for young children. Clever Badges show QR sign-in works at scale for more than 4 million K–3 students. But the QR contains the credential, so anyone holding an image can sign in ([Clever](https://clever.com/products/badges); [Clever blog](https://clever.com/blog/2019/12/safer-ways-to-share-clever-badges)). The safer pattern is **device trust**: simple login (tap your photo, then a picture-PIN) is allowed only on admin-registered centre devices, and full credentials or magic links are required from home. Pair it with tutor-initiated sign-in and sign-out from the console, idle logout with a large "Are you still there?" prompt, and an "I'm finished" button. ChromeOS Managed Guest Sessions can add OS-level idle exit and data wipe ([Google MGS](https://support.google.com/chrome/a/answer/3017014)).

Offline support is a P2 PWA. The cheap P0 version is making submissions **append-only events with client-generated IDs** that the server deduplicates. That makes later Workbox Background Sync safe ([Workbox](https://developer.chrome.com/docs/workbox/modules/workbox-background-sync)). iPad Safari lacks Background Sync, so the client must also retry on `online` and focus events.

Gamification needs its defaults reset rather than new features. Meta-analyses find learning gains: g = 0.82 across 41 studies, and a smaller g = 0.26 in another ([ETR&D 2023](https://link.springer.com/article/10.1007/s11423-023-10337-7); [Sailer & Homner](https://link.springer.com/article/10.1007/s10648-019-09498-w)). Expected tangible rewards undermine intrinsic motivation, more so in children ([PMC8037535](https://pmc.ncbi.nlm.nih.gov/articles/PMC8037535)), and public leaderboards demotivate low performers ([IJSG](https://journal.seriousgamessociety.org/index.php/IJSG/article/download/794/569)). The ICO Children's Code targets features that exploit "reward, anticipatory and pleasure seeking behaviours" ([ICO Standard 5](https://ico.org.uk/for-organisations/uk-gdpr-guidance-and-resources/childrens-information/childrens-code-guidance-and-resources/age-appropriate-design-a-code-of-practice-for-online-services/5-detrimental-use-of-data/)), and the OAIC draft code aims at nudges. The codebase's award shop, where XP buys physical prizes from a price list, is the highest overjustification risk. Make prizes occasional and unexpected. Keep leaderboards off (already the default) or cooperative. Frame streaks as "days practised this week", with automatic freezes and no loss-framed warnings. Never show a ranked list of named children on a shared screen.

## Competitor benchmark: borrow mechanics, not brands

| Product | Model | Borrow | Source |
|---|---|---|---|
| Kip McGrath (KipLearn, Parent Portal) | Teacher-led small group, individual programs, computer + written rotation, 60 min AU, per-session billing | The core operating model, auto-generated plans, homework review, reschedule and payment plans in the parent portal (functionally only) | [KME FY2026](https://announcements.asx.com.au/asxpdf/20260828/pdf/073d80b716cd02.pdf); [Belconnen](https://www.kipmcgrath.com.au/belconnen) |
| Kumon / Kumon Connect | Self-paced worksheet ladder, placement independent of age, daily packs, correction loop, stylus tablets identical to paper | Session state machine, correct-only-wrong-items loop, paper fallback when devices fail | [Kumon instructors](https://www.kumongroup.com/eng/about-kumon/method/instructor/role/); [Kumon UK Connect](https://www.kumon.co.uk/kumon-connect) |
| Cluey Learning | Online 1:1 and small group, every session recorded, per-session tutor report | Structured per-session parent report; recordings in the family portal (with consent) | [Cluey FAQ](https://clueylearning.com.au/faq/) |
| Teachworks | Tutoring business software: status drives cost and wage, dual notes, mandatory completion | Attendance-to-billing and pay mapping; custom statuses mapped to billing effects | [Teachworks statuses](https://intercom.help/teachworks-e2d272c6e669/en/articles/11472096-lesson-statuses); [custom statuses](https://teachworks.com/addons/custom-lesson-statuses) |
| TutorBird / My Music Staff | Make-up credits, deadline-based cancellation, partial and expiring credits | Make-up credit engine | [TutorBird](https://www.tutorbird.com/?p=4620); [MMS](https://www.mymusicstaff.com/?p=5385) |
| Seesaw | K–6 portfolio; QR sign-in; draw, voice and photo responses; QR printouts; voice feedback | Young-child login and response tools; QR paper bridge; annotation marking | [Seesaw sign-in](https://help.seesaw.me/hc/de/articles/203495019); [print](https://help.seesaw.me/hc/en-us/articles/360055982572) |
| Crowdmark / Gradescope | Per-page QR booklets; template ink extraction; grouped rubric marking | Auto-routing scans (P0 lite), grouped marking (P2) | [Crowdmark](https://crowdmark.com/help/administered-assessment-cheat-sheet/); [Gradescope](https://guides.gradescope.com/hc/en-us/articles/24838908062093) |
| Mathletics / Matific / Education Perfect | Live class views, per-framework curriculum alignment, late windows | Live-view conventions, AC v9 + NSW alignment approach, 7-day late window | [Matific](https://help.matific.com/hc/en-us/articles/16659149273873-Live-Classroom); [EP](https://help.educationperfect.com/article/1991-assigning-a-task) |
| Google Classroom | Missing / excused / late, resubmission, draft-then-return, guardian digests | Homework status model and parent digest | [Classroom](https://support.google.com/edu/classroom/answer/9093530); [guardians](https://support.google.com/edu/classroom/answer/6386354?hl=en) |
| Lumilo (research) | Real-time stuck/idle indicators for teachers | The evidence case for the tutor console | [Holstein et al.](https://par.nsf.gov/servlets/purl/10113028) |

No competitor is documented as offering what the user describes as a whole. Business tools (Teachworks, TutorBird) record attendance and money but nothing about learning. Learning tools (Mathletics, EP, Seesaw) record work but not the tutoring room, billing or duty of care. Kip's KipLearn presumably joins them, but its tutor interface is not publicly documented. A platform that joins the console, the per-student plan, paper capture, attendance-driven billing and consent-gated recording in one record has a real gap to fill.

## Gap analysis and build order for the P0 core

| Domain | Already built (reuse) | P0 gap |
|---|---|---|
| Session model | `Session` with mode, provider, meeting link, Daily room; `StudentSessionEnrollment` per student with lesson, content, time fields | Capacity on session; typed per-student activity plan |
| Live console | `LiveSessionDashboard`, `StudentGridView`, `HelpRequestPanel`, `StudentDetailSidebar`, `StudentSessionActivity` statuses | Need-sorted tiles, idle/stuck derivation, rotation tracker, workspace mirror |
| Student workspace | Exercise player, start/submit APIs, help page, `ChatMessage` | Session-scoped "my plan" view; heartbeat client; private tutor nudges |
| Time | Presence API with 120 s gap rule; `activeMs`, `ExerciseAttempt.timeSpent` | Heartbeat client; per-activity timing; tutor session hours |
| Attendance | `AttendanceRecord`, bulk marking, `ensureCatchUpForAbsence()` | Billing-effect statuses; arrival/departure timestamps; reconcile legacy `SessionAttendance` |
| Homework | `HomeworkAssignment` + `HomeworkExercise`, tracker, marking queue, `gradeAnswers` | Late/missing/excused, correction loop, issue-at-close |
| Paper | `PhysicalWorkUpload` schema with QR format and annotations | Storage, upload API, camera capture, PDF+QR generation, annotation UI |
| Record of work | `AgeLessonCompletion`, attempts, `TutorNote` visibility | Wire `ActivityLog` as the append-only event stream |
| Audit | `AuditEvent`, `lib/audit.ts`, governance viewer, approvals | Call sites for attendance, marking, uploads, recording access, child-record exports |
| Recording | Daily cloud recording, `VideoRecording` | Consent ledger, gate, retention, access audit |
| Login | NextAuth credentials; `ageTier`; accessibility modes | Device trust, picture-PIN, tutor sign-in, idle logout |

The build order below is sequenced so that each step makes the next one useful, and so that the earliest steps reuse the most existing code.

| Step | Build | Reuses | Unlocks |
|---|---|---|---|
| 1 | **Centre settings and session capacity**: `Center.settings` keys for default group size, hard ceiling, lesson length; capacity on Session, enforced in the session-students and manage routes with the same atomic pattern as cohort members | `Center.settings` JSON, cohort capacity pattern | Configurable groups; safe make-ups later |
| 2 | **Heartbeat client and activity events**: a small hook in the student layout posting HEARTBEAT and focus/blur; wire `ActivityLog` as the append-only event table with client UUIDs | Presence route, `SessionPresenceLog`, `ActivityLog` schema | Real `activeMs`, idle detection, the unified work record |
| 3 | **Per-student plan and student workspace**: typed activity list on the enrolment (TUTOR_LED / COMPUTER / WRITTEN), pre-filled from next-content; a "my session" page showing only that child's plan | `StudentSessionEnrollment.exerciseContent`, next-content API, exercise player | The Kip lesson shape |
| 4 | **Console upgrade and focus mode**: need-sorted tiles from activity and help status, rotation tracker, read-only workspace mirror, one-to-one channel (Daily private room, or Teams/Zoom breakout instruction) | Live dashboard components, `HelpRequest`, Daily service | "See all, focus on one" |
| 5 | **File storage and paper capture**: one S3-compatible store, an upload API with centre-scoped keys, camera capture in focus mode, per-student QR PDF, `PhysicalWorkUpload` wiring, pen-and-score annotation on the marking queue | `PhysicalWorkUpload` schema, marking queue | Paper work marked as the student's own |
| 6 | **Consent ledger and recording gate**: guardian consents (recording, work photos) with versions; Daily recording refuses without consent; retention and audited playback | `VideoRecording`, `AuditEvent` | Lawful recordings |
| 7 | **Attendance with billing effects and timestamps, plus session close**: status-to-billing mapping, arrival/departure, tutor session hours; mandatory close form issuing homework and next plan; shared note to parent | `AttendanceRecord`, catch-ups, `TutorNote`, homework batch API | Time recording, parent notes, homework loop |
| 8 | **Homework statuses and correction loop**: late window, missing/excused, return-for-correction of wrong items only | `HomeworkAssignment`, `gradeAnswers` | Complete homework lifecycle |
| 9 | **Audit coverage and shared-device login**: audit calls on every step above plus child-record views; device registration, picture-PIN, tutor sign-in, idle logout | `lib/audit.ts`, NextAuth | Audit and in-centre usability |

Steps 1–4 are mostly wiring of existing components and should come first. Steps 5 and 6 are the only ones that need new infrastructure: object storage, and possibly a PDF/QR library. P1 work (make-up credits, term calendar, GST invoices from attendance, AC v9 tagging, parent digests, WWCC register) should begin only once step 7 makes attendance the trustworthy source for money and reporting.

## Conclusion

The research changes the question from "what features does a tutoring LMS need?" to "what is the single record everything else hangs from?" The answer is the **student-in-session**: its plan, its time, its work events (on screen and on paper), its attendance status and its consent state. In tutoring software that record drives the tutor console, parent notes, homework, billing, tutor pay, royalties and audit alike. Products that split it are the norm: business tools see money but not learning, and learning tools see work but not the room. Joining it is where AetherLearn can do better than the market rather than merely match it. The existing schema already guessed at most of this (paper uploads with QR codes, whiteboards, activity logs), so the main risk now is breadth, not missing ideas. The temptation is to build curriculum catalogues, NAPLAN modes and GST engines before a tutor can run one 60-minute session of five children with every minute and every worksheet captured.

Two judgement calls deserve explicit decisions from the product owner rather than defaults. The first is how far above 6 to let groups grow: the evidence penalises it, but the business case may justify it with a stronger console. The second is whether "assessment age" stays visible to parents at all. The evidence argues it should become an internal ladder behind Year-level language, and that change is cheaper now than after centres have printed reports built on it. Two compliance dates also land within weeks of this report. The OAIC's Children's Online Privacy Code is due for registration by 10 Dec 2026, and Victoria's WWC Connect notification has applied since 19 Oct 2026. The consent ledger and WWCC register are therefore worth building early, even though neither appears in the user's list of core requirements.

## Product decisions (2026-12-01)

Recorded from the product owner after reading this report:

1. **Group size cap: 25.** Session and cohort capacity is configurable per centre and per session, with a hard ceiling of 25. Admins see a warning whenever a group is set above 6, because the evidence (E4L) shows small-group tuition loses effectiveness beyond 6–7 students.
2. **Parents see Year levels.** Parent-facing screens and reports express a child's level as an Australian Year level (Foundation–Year 12), not as an assessment age.
3. **Tutors and management see the assessment age as well.** The assessment-age ladder (e.g. 8.3) stays visible to tutors, supervisors and admins next to the Year level. Lessons and promotion tests continue to be authored and organised per assessment-age level and subject.
