# In-Session Workflows, Tutor Consoles, Attendance and Time Recording (Australian tutoring, in-centre + online)

Scope note: ~20 tool calls. Most product detail comes from vendor help centres/blogs (self-described behaviour). Several requested sources (Oases Online docs, Kip McGrath AU session format, Compass, Victorian codes, Seesaw/Google Classroom live views) could not be retrieved; these are listed under Gaps rather than filled from memory.

## 1. Tutor "console" / live-class dashboard patterns

### Takeaway
Classroom ed-tech products expose a "who's online + what activity are they on" live view (Matific Live Classroom, Education Perfect Who's Online / Monitor tab, Mathletics teacher console with colour-coded progress). Centre-based tutoring (Kumon, Kip McGrath) runs a one-tutor/many-students room where each child works an individual program and the tutor rotates between them, but their internal tooling is not publicly documented. No public source found describes stuck/idle detection or a help-request queue as a first-class feature in these products.

### Cited Findings
- Matific "Live Classroom" gives teachers real-time visibility during a lesson: which students are currently online and which activity each is working on; includes a quick-login option from within Live Classroom — [Matific Help: Live Classroom](https://help.matific.com/hc/en-us/articles/16659149273873-Live-Classroom)
- Education Perfect (NZ/AU product): "Who's Online" shows all students logged in at a given moment (via View Manage Classes); a Monitor tab on assigned Tasks/Assessments shows completion rates, current status and an activity timeline "to monitor the work students are doing in real-time". EP notes its teacher interface is being updated, so paths may change — [EP Help: How do I know students are focusing](https://intercom.help/education-perfect/en/articles/14792765-how-do-i-know-students-are-focusing-on-their-work-in-class); [EP Help: what have my students been working on](https://intercom.help/education-perfect/en/articles/14792853-what-have-my-students-been-working-on-recently)
- Education Perfect also documents using EP to manage student absence (assigning work to absent students) — [EP Help: Using EP to manage student absence](https://help.educationperfect.com/en/articles/14793026-using-ep-to-manage-student-absence)
- Mathletics (3P Learning, Australian): teacher console shows overall class progress and per-student insight; progress is represented with colour-coded visuals — [Wikipedia: Mathletics](https://en.wikipedia.org/wiki/Mathletics_(educational_software)); [Mathletics Teacher Console Map](https://knowledgebase.mathletics.com/mathletics-teacher-console-map-and-summary)
- Mathletics: teacher can filter reports by class / group / student; "Student view" lets a teacher impersonate a student, and activity in that view writes real data to the student's record (a UX caution) — [Mathletics: Where do I see results for Live Mathletics](https://knowledgebase.mathletics.com/where-do-i-see-results-for-live-mathletics); [Mathletics: Check out the student view](https://knowledgebase.mathletics.com/what-are-my-first-steps/step-2-check-out-the-student-view)
- Comparable US products use a similar pattern: Zearn "LiveView Report", IXL "Live Classroom", Pear Assessment "Live Class Board", Learnosity "live progress" — [Zearn LiveView](https://help.zearn.org/hc/en-us/articles/41582158077975-LiveView-Report); [IXL Live Classroom guide (US)](https://www.ixl.com/materials/us/i_guides/IXL_for_Classroom_Engagement_-_Live_Classroom.pdf); [Pear Deck blog](https://www.peardeck.com/blog/unleashing-classroom-potential-with-pear-assessment-live-class-board-feature); [Learnosity live progress](https://learnosity.com/build/analytics/live-progress/)
- Kumon centre flow (worksheet model): student enters, picks up folder, exchanges completed homework for new homework, corrects mistakes from last homework, completes classwork in centre, checks out — [Kumon Parents Guide (US)](https://www.kumon.com/assets/us-en/pdfs/KUMON_PARENTS_GUIDE.pdf); step list also in a Scribd-hosted parent guide of uncertain provenance — [Scribd Parent Guide](https://www.scribd.com/document/444089199/Parent-Guide)
- Kumon: every worksheet is graded (typically by centre assistants, immediately after completion) and students correct until 100%; the Instructor then reviews results, praises, and issues home worksheets with advice; centre visits let the Instructor observe students to plan and decide readiness for new concepts — [Kumon: Role of the Center Assistant](https://www.kumon.com/resources/the-role-of-the-center-assistant/); [Kumon Group: Role of Instructors](https://www.kumongroup.com/eng/about-kumon/method/instructor/role/)
- Kumon Connect (digital worksheets) uses the same materials/method, with instructor feedback; availability varies by centre; Kumon also runs virtual classes — [Kumon: How Kumon Connect works](https://www.kumon.com/resources/how-kumon-connect-works/); [Kumon Virtual Classes](https://kumon.com/virtual-classes)
- Kip McGrath (founded in Australia; UK site used as source): student starts at a level matching current ability; lessons combine one-on-one time with the tutor and then independent tasks; online lessons are live with the same materials as the centre via interactive software — [Kip McGrath UK: How does tutoring work](https://www.kipmcgrath.co.uk/insights/how-does-tutoring-work); [Kip McGrath UK: Online tutoring](https://kipmcgrath.co.uk/online-tutoring); [Kip McGrath UK: Online vs in-centre](https://www.kipmcgrath.co.uk/insights/online-tutoring-vs-in-centre)

### Inferences
- The tutoring-centre model differs from a video LMS in that the session unit is a *room-time-slot with a roster*, and each roster member has a *different* item of work. A console needs a per-student tile showing: current exercise/worksheet, time on current item, last activity timestamp, score so far, and a help flag. The classroom tools above give "online + current activity" only; tutoring-specific additions (help queue, "time since last answer" idle cue, rotation tracker of when the tutor last visited each child) are a differentiation opportunity rather than an established standard.
- Kumon's "exchange homework → correct last mistakes → classwork → graded → instructor review → issue homework" is a concrete session state machine worth modelling (arrive, corrections, new work, marking, tutor review, homework issued, departed).
- Mathletics' "student view writes real data" is a pitfall to avoid: any tutor impersonation/preview mode should be read-only or sandboxed.

### Gaps
- No public documentation found on Kip McGrath's or Kumon's internal tutor software (e.g. Kip's centre management system) or on session length/ratio in AU centres.
- Did not retrieve Seesaw, Google Classroom or Cluey tutor-side live views; Google Classroom has no native live per-student activity view as far as found (unverified).
- No source found for automated stuck/idle detection in any of these tools.

## 2. Check-in and attendance (in-person vs online; Australian school codes)

### Takeaway
Tutoring business software models attendance as a per-student lesson status that drives billing and wages (Teachworks: Scheduled → Attended / Cancelled / Missed; TutorBird: Unrecorded is billable until marked; makeup-credit statuses). Kiosk check-in/check-out exists in centre software (Oases "Check-In Check-Out Mode", iClassPro kiosks) but is poorly documented publicly. NSW schools must use the Minister's register codes; tutoring centres are not bound by these, but using compatible semantics helps parents/schools.

### Cited Findings
- Teachworks lesson statuses: Scheduled (on booking); Attended; Cancelled (student gave enough notice under company policy — wage set to zero, cost set to zero, admins can override cost); Missed (no adequate notice — "wage and cost will remain at the original amounts", admin can adjust per missed-lesson policy) — [Teachworks Help: Lesson statuses](https://intercom.help/teachworks-e2d272c6e669/en/articles/11472096-lesson-statuses)
- Teachworks: group lessons hold per-student statuses; Custom Lesson Statuses add-on lets centres define named statuses each mapped to Attended/Missed/Cancelled, inheriting their cost/wage effects — [Teachworks Custom Lesson Statuses](https://teachworks.com/addons/custom-lesson-statuses); [Teachworks blog](https://blog.teachworks.com/2024/05/stay-organized-with-custom-lesson-statuses/)
- Teachworks Enhanced Lesson Completion add-on: bulk-update attendance for group lessons; can require notes and/or a non-Scheduled status before saving; can hide note fields — [Teachworks Help: Enhanced lesson completion](https://intercom.help/teachworks-e2d272c6e669/en/articles/15555872-enhanced-lesson-completion-add-on)
- TutorBird: default attendance status "Unrecorded" counts as billable until marked; statuses include "Absent, Use Make-Up Credit"; group lessons save individual student statuses — [TutorBird: Calendar & Attendance](https://www.tutorbird.com/?p=4620); [TutorBird: Attendance Improvements](https://www.tutorbird.com/?p=19693)
- Oases Online (US tutoring-company software) announced a "Check-In Check-Out Mode"; details only via demo — [Oases: Check-In Check-Out Mode](https://oasesonline.com/?p=3207); attendance and schedules are listed features — [Oases: Student Schedules & Attendance](https://oasesonline.com/?p=12646)
- iClassPro (US activity-centre software, comparator): kiosk check-ins; makeup tokens auto-created 30 minutes after class ends for absences; not issued for event/appointment absences — [iClassPro: Record attendance](https://support.iclasspro.com/hc/en-us/articles/227266388-How-Do-I-Record-Attendance-in-the-Office-Portal)
- Synergetic (used by many AU independent schools) offers an Attendance Kiosk for late arrival / early departure sign-in — [Synergetic Attendance Kiosk](https://synergetic.help.tes.com/support/solutions/articles/75000140846-synergetic-attendance-kiosk)
- NSW: schools must use only the Minister's attendance register codes to record absence explanations / variations; Department procedures require roll marking with appropriate codes — [NSW DoE register codes (2015)](https://education.nsw.gov.au/content/dam/main-education/policy-library/public/related-documents/reg_codes.pdf); [NSW Student attendance procedures](https://education.nsw.gov.au/policy-library/policies/pd-2005-0259-02.html)
- NSW codes confirmed from sources: M = exempt (Certificate of Exemption, counted as variation not absence); F = flexible timetable (not required at school); E = suspended; A = unjustified (per a school's code sheet); whole-day vs partial absence distinction (W / P in manual registers) — [CSNSW copy of 2015 codes](https://www.csnsw.catholic.edu.au/wp-content/uploads/2018/03/Register-Codes-4a1.pdf); [Fairvale PS code sheet](https://fairvale-p.schools.nsw.gov.au/content/dam/doe/sws/schools/f/fairvale-p/Attendance_codes.pdf)
- NSW schools enter explanations via codes in Sentral; parents typically notify by ~9:30am via Sentral Parent Portal, email or phone (one school's policy) — [Fairvale / school policy results e.g. 2025 Blaxland East PS](https://blaxlande-p.schools.nsw.gov.au/content/dam/doe/sws/schools/b/blaxlande-p/policies/2025_BEPS_Attendance.pdf)

### Inferences
- A tutoring platform needs two layers: (a) a *business* status per student per session that drives billing/payroll (Attended / Late / Absent-notified / Absent-no-notice / Cancelled-by-centre / Makeup-used), and (b) *physical presence* timestamps (arrived, departed, collected-by) for duty of care of minors. Teachworks/TutorBird only cover (a).
- For online sessions, presence can be derived from Teams/Zoom join/leave reports (see Q5) while the business status is still set by the tutor.
- Using school-code semantics (justified/unjustified, partial absence) is optional; a short custom code list mapped to billing effects (Teachworks' model) is the proven pattern.

### Gaps
- No source found on parent sign-out/pickup verification (authorised collector lists) in tutoring software; this is standard in childcare (e.g. Kinderm8 kiosk) but not documented for tutoring centres.
- Could not retrieve the current NSW "School Attendance Register Codes Guide" full table, Victorian (Compass) attendance codes, or Compass kiosk docs. ISNSW page returned 403.
- Did not confirm L/S/J/U code meanings; one search premise ("L = late") was contradicted (Fairvale lists L as approved leave).

## 3. Time recording: time on task, tutor timesheets, billable minutes, lesson notes

### Takeaway
In tutoring business software the completed lesson record is the single source for billing, wages and notes: marking attendance fixes the charge and the tutor's pay for that lesson, and the same form captures internal vs parent-visible notes. Per-student time-on-task is a learning-platform metric (Teams/Zoom durations, EP activity timeline), not something the business tools capture.

### Cited Findings
- Teachworks: completing a lesson = set attendance + enter internal notes (hidden from clients) + shared notes (visible to parents/students); a background timestamp is recorded on each status change; Lesson History shows lessons with notes not yet emailed — [Teachworks Help: lesson statuses](https://intercom.help/teachworks-e2d272c6e669/en/articles/11472096-lesson-statuses); [Teachworks Help: Lesson history by student](https://intercom.help/teachworks-e2d272c6e669/en/articles/15362575-lesson-history-by-student-table)
- Teachworks: status drives wages and lesson cost (Cancelled zeroes both; Missed keeps both) — [Teachworks Help: Lesson statuses](https://intercom.help/teachworks-e2d272c6e669/en/articles/11472096-lesson-statuses)
- Teachworks automates invoicing, payments and payroll with rule-based billing (aggregator description; reviews mention occasional automation glitches) — [GetApp: Teachworks](https://www.getapp.com/education-childcare-software/a/teachworks); [Capterra review](https://www.capterra.com/p/233485/Teachworks/reviews/3022066/)
- A tutoring provider's tutor guide (third party using a tutor platform in AU) says total hours and wages are automatically calculated once attendance is marked — [lg-lim tutor KB: How to mark your attendance](https://lg-lim.squarespace.com/au/how-to-mark-your-attendance-4tutors)
- TutorBird: lesson notes recorded while taking attendance; parents/students see recent notes on Student Portal home; separate private notes for tutor — [TutorBird: Calendar & Attendance](https://www.tutorbird.com/?p=4620); [TutorBird: Lesson Notes and Attendance](https://www.tutorbird.com/?p=78948)
- Teams post-meeting attendance CSV includes name, join time, leave time, duration and role; in-meeting list has join/leave but no duration — [Microsoft Learn: meeting attendance report](https://learn.microsoft.com/en-AU/MicrosoftTeams/teams-analytics-and-reports/meeting-attendance-report)
- Zoom participant report lists name, email (if signed in), join and leave times; multiple rows if a participant rejoins ("Show unique users" collapses) — [Monash: Attendance report in Zoom](https://www.monash.edu/learning-teaching/teachhq/learning-technologies/zoom/how-to/attendance-report-in-zoom); [UW-Madison KB](https://kb.wisc.edu/luwmad/144132)

### Inferences
- Billable minutes ≠ attended minutes: TutorBird bills "Unrecorded" by default and Teachworks bills "Missed"; the charge is driven by policy status, not measured time. Payroll in these tools is per-lesson (scheduled duration × rate), adjusted by status, rather than clock-in/out timesheets.
- For a centre with one tutor and many students, tutor pay attaches to the *session* (room slot), while billing attaches to each *student-in-session*; data model should keep these separate.
- Per-student time-on-task (start/finish per exercise, active vs idle) must come from the learning layer and is a differentiator for parent reporting.

### Gaps
- Did not find Teachworks/TutorBird docs on tutor clock-in/out timesheets for non-teaching hours, or Australian award (Educational Services) considerations for tutor pay.
- Teachworks "Completing lessons" tutorial page had no text (video only).

## 4. Scheduling: recurring term timetables, ratios, makeups/credits, cancellation enforcement

### Takeaway
Make-up credits and cancellation-deadline automation are the established mechanism: a cancellation before the deadline removes the student (and may issue a credit), after the deadline marks "Absent, No Make-Up" and bills. Credits are configurable per lesson category, can be partial, expire, and can be capped; tutors can override.

### Cited Findings
- My Music Staff: cancellation-policy settings only apply to students cancelling via the portal; "Before Deadline" default removes student from attendee list and emails teacher; "After Deadline" default sets "Absent, No Make-Up" and bills; teachers can override, waive fees or grant credits — [My Music Staff blog](https://www.mymusicstaff.com/?p=5385)
- My Music Staff: cap on automatic make-up credits issued after a set date; override via "Absent, Give Make-Up" — [My Music Staff blog](https://www.mymusicstaff.com/?p=5385)
- Studio policies seen on MMS sites: 24-hour notice required to earn a credit; caps of 2–3 makeups per term; credit expiry from 30 to 365 days (studio-specific, US) — [Melody Makers make-up policy](https://melodymakers.mymusicstaff.com/Make-up-Lesson-Policy); [JAM School cancellation policy](https://jamschool.mymusicstaff.com/CANCELLATION-POLICY)
- TutorBird: make-up credits enabled per lesson category; issued while taking attendance; students self-book makeups via Student Portal or have a credit applied at attendance; partial credits (one 60-min lesson → two 30-min makeups); credits can have expiry dates — [TutorBird: Calendar & Attendance](https://www.tutorbird.com/?p=4620); [TutorBird blog](https://www.tutorbird.com/?p=14313)
- iClassPro auto-issues makeup tokens for absences 30 min after class end (comparator) — [iClassPro help](https://support.iclasspro.com/hc/en-us/articles/227266388-How-Do-I-Record-Attendance-in-the-Office-Portal)
- Oases Online lists student & tutor scheduling as a core feature (no detail public) — [Oases: Student & Tutor Scheduling](https://oasesonline.com/?p=10855)

### Inferences
- Australian centres run on school terms (4 terms/year); recurring rules should be term-bounded with holiday exclusion, and makeups should be bookable only into slots with spare capacity under the room/tutor ratio.
- Policy enforcement should be automatic at status time (deadline-based) with an audited manual override, matching MMS/TutorBird.

### Gaps
- No public source found on AU tutoring-centre tutor:student ratios (e.g. Kip McGrath group size) or room/table allocation features.
- No AU-specific scheduling platform docs (all of Teachworks/TutorBird/MMS/Oases are North American, though used in AU).

## 5. Hybrid: Teams/Zoom integration, attendance from meeting reports, recording minors

### Takeaway
Both Teams and Zoom export join/leave/duration per participant, which can be ingested as presence evidence, but with caveats (organizer-only access, rejoin duplicates, lobby non-admits missing, guest emails hidden, limited retention of details). Recording requires informed consent under Australian surveillance/privacy law; online tutors such as Cluey record every session and expose recordings to families.

### Cited Findings
- Teams report: who attended, join/leave times, duration, engagement (unmute, camera, reactions); education tenants can use it for class roll; admins can restrict to show only who attended; attendees left in lobby don't appear; >120 participants partial in-meeting; attendee details available 24h after meeting (per summary of docs) — [Microsoft Learn: attendance report](https://learn.microsoft.com/en-AU/MicrosoftTeams/teams-analytics-and-reports/meeting-attendance-report); [Microsoft Support: Manage attendance reports](https://support.microsoft.com/en-US/teams/meetings/manage-meeting-attendance-reports-in-microsoft-teams)
- Zoom: only the meeting creator can generate the participant report; guest emails hidden unless provided in advance — [UNC Zoom attendance KB](https://tdx.unc.edu/TDClient/33/Portal/KB/PrintArticle?ID=54); [UTS: Running reports on Zoom](https://educationexpress.uts.edu.au/collections/using-zoom-for-teaching/resources/running-reports-on-zoom/)
- Australian legal guidance (Uni of Adelaide): surveillance and privacy laws place the onus on anyone recording to obtain informed consent; state the purpose at start of recording — [Uni Adelaide Legal & Risk](https://www.adelaide.edu.au/legalandrisk/news/list/2020/05/25/hosting-a-zoom-meeting-pause-before-you-record); UTS policy: hosts must inform participants that recording is occurring — [UTS Zoom recording policy](https://www.uts.edu.au/vi/for-students/current-students/managing-your-course/using-uts-systems/software-available-students/zoom/zoom-recording-sessions-policy)
- Zoom can prompt attendees for recording consent, and a report of consenting attendees can be produced (US university source) — [SJU: Consent to be recorded](https://sju.teamdynamix.com/TDClient/1942/Portal/KB/Article/80663/Consent-to-be-Recorded)
- Cluey Learning (AU online tutoring): sessions recorded; students/parents can access recordings and progress reports anytime in the portal; one Trustpilot reviewer reported problems obtaining recordings — [Cluey FAQ](https://clueylearning.com.au/faq/); [ProductReview](https://www.productreview.com.au/reviews/63ae6d17-dc66-45d3-bb56-2642331e70ef); [Trustpilot](https://ca.trustpilot.com/review/clueylearning.com.au)
- Kip McGrath online lessons are live in proprietary interactive software (not generic Teams/Zoom per their description) using centre materials — [Kip McGrath UK: Online tutoring](https://kipmcgrath.co.uk/online-tutoring)

### Inferences
- "One source of truth" pattern: the LMS session record owns the roster and attendance status; meeting links are attached to the session; post-meeting, the meeting report is pulled (Graph API / Zoom API) and matched to roster by email to pre-fill arrived/departed times, leaving the tutor to confirm. Unmatched guests and lobby non-admits need manual reconciliation.
- For minors, recording should be off by default, enabled per enrolment with parental consent captured in the platform, with a retention period and access limited to the family and centre staff.

### Gaps
- No source found specific to recording children in AU private tutoring (state child-safe standards, OAIC guidance on minors' consent). Needs separate legal research.
- Did not verify the Teams "24 hours" detail against the primary doc text (came from search summary).

## 6. Session-end workflows: tutor notes, parent summary, homework, next-session planning

### Takeaway
The established pattern is a lesson-completion form with dual notes (internal vs shared), automatic or batched emailing of the shared note to parents, and (in centre models) homework issued at the end of each visit. Cluey formalises a structured parent report (topics covered, strengths, help needed, progress) ~24h after the session.

### Cited Findings
- Teachworks: completion form with internal notes and shared notes; Lesson History flags shared notes not yet emailed to clients; add-on can make notes mandatory before save — [Teachworks Help: Lesson history by student](https://intercom.help/teachworks-e2d272c6e669/en/articles/15362575-lesson-history-by-student-table); [Teachworks Enhanced completion](https://intercom.help/teachworks-e2d272c6e669/en/articles/15555872-enhanced-lesson-completion-add-on); Lesson Summary report — [Teachworks Help](https://intercom.help/teachworks-e2d272c6e669/en/articles/15564232-lesson-summary-report)
- TutorBird: lesson notes taken alongside attendance, displayed on Student Portal home; private notes separate — [TutorBird: Calendar & Attendance](https://www.tutorbird.com/?p=4620)
- Cluey: after each session the tutor shares a report on topics covered, what the child did well, where they needed extra help, and overall progress; emailed ~24 hours post-session (Cluey-hosted claim) — [Cluey FAQ](https://clueylearning.com.au/faq/); [Cluey reviews page](https://clueylearning.com.au/reviews)
- Kumon: Instructor reviews graded classwork, praises, then issues home worksheets with advice on approach — [Kumon Group: Role of Instructors](https://www.kumongroup.com/eng/about-kumon/method/instructor/role/)
- Kip McGrath: lessons pair tutor time with independent tasks; level set by initial assessment — [Kip McGrath UK: How does tutoring work](https://www.kipmcgrath.co.uk/insights/how-does-tutoring-work)

### Inferences
- A good session-close step for a multi-student console: for each student, one screen to confirm attendance status, auto-filled time-on-task and exercises completed, tutor's shared note (structured: covered / did well / needs help), internal note, homework assigned (pre-suggested next items), and "plan for next session" carried into the next session's planner. Mandatory-before-close enforcement (Teachworks add-on) prevents missing notes.
- Parent summary should be queued and sent in a batch (Teachworks "not yet emailed" pattern) so tutors can edit before release.

### Gaps
- No public detail found on Kip McGrath or Kumon parent-report formats in Australia, or on how next-session planning is captured in these tools.
