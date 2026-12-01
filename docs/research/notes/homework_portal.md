# Homework and Assignment Lifecycle and Student Portal UX (K-12, Australian context)

Scope: assign → student views → completes (digital/paper) → submits → teacher marks → feedback → parent visibility; student portal by age; paper-to-digital; marking; parent visibility; evidence. Researched December 2026. Most product sources are vendor help centres (self-described, may change). Several primary pages (EEF, Kumon US) returned HTTP 403, so a few figures come from search-result extracts of those pages and are marked as such.

## Assignment models: one-off vs recurring, individualised vs class-wide, multi-item, due dates, late policy, resubmission

### Takeaway
All the major school platforms (Seesaw, Google Classroom, Education Perfect, Mathletics, Matific, Atomi) use the same basic model: a task made of one or more items is assigned to a class, a group or individual students, with start and due dates. They differ mainly in how they handle late work and resubmission. Tutoring franchises (Kumon) instead use an individualised daily worksheet-pack model with fast turnaround and a correction loop. I found no product with a first-class "recurring homework" scheduler in the sources. Recurrence is implied by Kumon's daily packs.

### Cited Findings
**Seesaw**
- Teachers create an activity and tap Assign to pick class(es), groups or individual students, with start and due dates. Activities can come from the Seesaw Library. — [Seesaw Help: create, edit and assign Activities](https://help.seesaw.me/hc/de/articles/17964278341005); [Seesaw blog](https://seesaw.com/blog/easy-and-powerful-ways-to-create-assign-and-manage-activities-on-seesaw/)
- There are five student-response template types: Creative Canvas, Assessment, Upload Resource, Link Resource and Note. — [Seesaw blog](https://seesaw.com/blog/easy-and-powerful-ways-to-create-assign-and-manage-activities-on-seesaw/)
- Assessment-type activities have a teacher-set feedback mode. Students may or may not see real-time correct/incorrect feedback while working. — [Seesaw Help: Formative Assessment student experience](https://help.seesaw.me/hc/en-us/articles/18122738209677)

**Google Classroom**
- A due date on CourseWork automatically sets a `late` flag on submissions not turned in before that date. Teachers can disable late submissions in settings. — [Google Classroom API: grades](https://developers.google.com/workspace/classroom/guides/key-concepts/grades)
- By default, "Missing"/past-due work gets a draft score of zero. Teachers can change it or mark the work complete or excused. Excused work is removed from overall score calculations. — [Google Classroom API: grades](https://developers.google.com/workspace/classroom/guides/key-concepts/grades); [Classroom Help: gradebook](https://support.google.com/edu/classroom/answer/9199710)
- Resubmission: after work is returned, students can do more work and resubmit, and the teacher can change the grade and return it again. — [Classroom Help: Give feedback on assignments](https://support.google.com/edu/classroom/answer/9093530)
- "Practice sets" are a separate auto-graded assignment type with their own tracking. — [Classroom Help: Grade & track practice set assignments](https://support.google.com/edu/classroom/answer/13457851?hl=en)

**Education Perfect (EP, NZ/AU secondary-focused)**
- Work can be assigned from Course Planner, Discover or the Tasks page, with start and end date/time, to one or more classes or to individual students. — [EP Help: Assigning a Task](https://help.educationperfect.com/article/1991-assigning-a-task)
- Late submission is on by default and lets students keep working up to 7 days past the due date. Work submitted after the due date is flagged as late in Task reporting. — [EP Help: Assigning a Task](https://help.educationperfect.com/article/1991-assigning-a-task)
- With "Assign Specific Sections", teachers can untick parts of a Smart Lesson to cut workload or hold back content not yet taught. In Learning mode, students don't redo work they have already completed. — [EP Help: Assigning a Task](https://help.educationperfect.com/article/1991-assigning-a-task); [EP: differentiating work](https://intercom.help/education-perfect/en/articles/14792752-differentiating-ep-work-assigned-to-your-students)
- EP also offers "Recommended tasks" and a help article on using EP to manage student absence. — [EP: Recommended tasks](https://help.educationperfect.com/article/2160-recommended-tasks-on-education-perfect); [EP: student absence](https://intercom.help/education-perfect/en/articles/14793026-using-ep-to-manage-student-absence)

**Mathletics (3P Learning, Australian)**
- In the Teacher Console, the teacher opens Assign & Review, picks a class and group, selects activities, and sets start and end dates. A Multi-Select tool handles bulk assigning. — [Mathletics KB: assign curriculum content & review results](https://knowledgebase.mathletics.com/en_AU/start-here/assign-curriculum-content-review-results)
- A per-student "Activity report card" shows the number of activities assigned and completed. — [Mathletics KB](https://knowledgebase.mathletics.com/en_AU/start-here/assign-curriculum-content-review-results)

**Matific (K-6 maths)**
- Activities can be assigned to a whole class, groups or individual students, with optional start and end dates. Reports include an Assigned Work Report, a Student Activity Report and a Student Mastery Report. — [Matific Help: Finding and Assigning Activities](https://help.matific.com/hc/en-us/articles/16659140944657); [Matific Help: Educators](https://help.matific.com/en-us/collections/19669900-educators)

**Atomi (Australian secondary video/quiz platform)**
- A "task" asks students to complete work by a set date. The default due date is tomorrow at 8 am. A task bundles videos, lessons and quizzes, and can auto-complete when its Atomi lessons are done. — [Atomi Support: creating a task](https://support.getatomi.com/en/articles/2727178-creating-editing-and-deleting-tasks)
- Lessons can be assigned in bulk or to individual students. — [Atomi Support: assign lessons as a task](https://support.getatomi.com/en/articles/4166281-how-to-assign-atomi-lessons-as-a-task-bulk-or-individual)
- Students get an email notification and the task appears on their Tasks page. Students who haven't finished are reminded as the due date approaches. — [Atomi Support](https://support.getatomi.com/en/articles/2727178-creating-editing-and-deleting-tasks)

**Kumon / Kumon Connect (tutoring franchise, worksheet packs)**
- The digital worksheets are described as identical to the paper ones, including the handwriting component. Homework is submitted for daily grading, and students are notified when corrections are needed. Homework is typically graded within 24 hours by grading centres six days a week. Class work is graded in class by centre staff. — Kumon US resources, via search extract ([Kumon: How Kumon Connect Works](https://www.kumon.com/resources/how-kumon-connect-works/); page returned 403 to direct fetch)
- If a device fails, the instructor hands out paper worksheets until digital access returns. Price is the same as paper. Not all centres offer it. US launch was 1 March 2024, after earlier UK and Malaysia launches. — [Kumon Connect](https://kumon.com/kumon-connect); [franchise.org](https://www.franchise.org/2024/03/kumon-connect-brings-even-more-personalization-to-learning/); [Kumon UK FAQ](https://kumon.co.uk/frequently-asked-questions/kumon-connect)

### Inferences
- The baseline data model across platforms is: Task (title, instructions, start/due datetime, late-allowed flag, late window) → items (exercises/lessons/quizzes, ordered) → per-student assignment record (status: assigned / in progress / turned in / late / missing / excused / returned / resubmitted; score; feedback). The LMS's existing HomeworkAssignment + HomeworkExercise junction already matches the "multi-item" part.
- Useful defaults to copy: EP's 7-day late window with a "late" flag; Google's distinction between "missing", "excused" and zero; Atomi's default due time (next morning) and automatic reminders.
- Tutoring centres (Kumon pattern) need individualised, high-frequency (daily) packs with a correction/re-do loop and short marking SLAs. Classroom platforms are built around class-wide weekly tasks.

### Gaps
- I found no source on Kip McGrath's homework model. Searches returned only generic tutoring-structure material (e.g. [Stanford NSSA session structure](https://nssa.stanford.edu/tutoring/instruction/session-structure), which recommends end-of-session exit tickets).
- I found no explicit "recurring assignment" feature documented for any of these platforms.
- The Atomi results came mostly from help pages; its 2016 blog ([Atomi blog](https://getatomi.com/blog/introducing-classes-and-allocations)) may be outdated.
- Mathletics and Matific resubmission/late policy isn't documented in what I found.

## The student portal: to-do views, calendars, progress indicators, young children vs teens, offline/print

### Takeaway
Young-child portals (Seesaw) reduce sign-in to scanning a QR code and replace typing with drawing, voice and photo tools. Secondary portals (Atomi, EP, Classroom) are task lists with due dates, email reminders and late flags. Printing to paper with a QR code that links back to the digital activity is an established offline route (Seesaw).

### Cited Findings
- Seesaw student sign-in: students scan a class QR code and choose their name from a list, or (in 1:1 mode) scan an individual QR code. Home Learning Codes let students sign in from home and stay valid for one year after activation. — [Seesaw Help: Student sign-in modes](https://help.seesaw.me/hc/de/articles/203495019); [Seesaw Help: Home Learning Codes](https://help.seesaw.me/hc/en-gb/articles/360045960531); [Seesaw Codes](https://help.seesaw.me/hc/en-us/articles/4424230271501-Seesaw-Codes)
- Sources conflict on Home Learning Code length (12 vs 16 digits). — [Seesaw Codes](https://help.seesaw.me/hc/en-us/articles/4424230271501-Seesaw-Codes) vs [NSW school guide (Baulkham Hills North PS)](https://baulkhamn-p.schools.nsw.gov.au/content/dam/doe/sws/schools/b/baulkhamn-p/Remote_Learning_with_Seesaw_FAQs_for_Families.pdf)
- Seesaw's Creative Canvas lets students respond with photos, video, draw+record, voice, drawing and typing, which suits pre-literate Foundation–Year 2 students. — [Seesaw Help: How do students respond to an Activity?](https://help.seesaw.me/hc/en-us/articles/44437621768845-How-do-students-respond-to-an-Activity)
- Seesaw uses separate Class (student) and Family apps. — [NSW school Seesaw FAQ](https://baulkhamn-p.schools.nsw.gov.au/content/dam/doe/sws/schools/b/baulkhamn-p/Remote_Learning_with_Seesaw_FAQs_for_Families.pdf)
- Printing Seesaw activities: printing produces a multipage PDF with the activity's QR code and a copy of the student template. Students scan the QR code, while logged in, to open the assigned activity, so offline paper completion can then be uploaded. Teachers, students and families can print. — [Seesaw Help: download and print student work](https://help.seesaw.me/hc/en-us/articles/360055982572); [Seesaw Help: sharing activities](https://help.seesaw.me/hc/en-us/articles/115005170146-How-do-I-share-activities-)
- Matific worksheets are printable or saveable as PDF from the activity library. — [Matific Help: Worksheets](https://help.matific.com/hc/en-us/articles/16659138891153-Worksheets)
- Atomi students get a Tasks page plus email notifications and pre-due reminders. — [Atomi Support](https://support.getatomi.com/en/articles/2727178-creating-editing-and-deleting-tasks)
- EP students see tasks with a late window, and Learning mode preserves progress so completed sections aren't repeated. — [EP Help: Assigning a Task](https://help.educationperfect.com/article/1991-assigning-a-task)

### Inferences
- Age-tiered portal: F–2 needs QR/picture login, a "today" view with 1–3 large cards, audio instructions, and draw/voice/photo responses. Years 3–6 add a simple to-do list with due dates and a progress or streak indicator. Years 7–12 need a task list sorted by due date, a calendar, late/missing flags and reminders.
- Paper/offline: printable PDFs carrying a per-assignment (ideally per-student) QR code are the proven bridge between paper and digital.

### Gaps
- I couldn't find documentation of Seesaw's or Mathletics' student "today" dashboard or calendar layouts, or of accessibility features such as text-to-speech, in these sources.
- I didn't find Kumon Connect's student-side UI details (the source page returned 403).

## Paper-to-digital: photo/scan, QR worksheets, annotation, stylus handwriting, OCR

### Takeaway
There are three proven patterns. Seesaw uses QR-coded printouts that students re-open and upload to with a photo. Crowdmark prints a unique QR code on every page of a per-student booklet so scans auto-route, with OCR for matching. Gradescope uses fixed templates, extracts the "ink" by comparing against the blank, and AI-groups similar answers for batch marking. Kumon Connect replaces paper with stylus-on-tablet worksheets that look identical to paper.

### Cited Findings
- Crowdmark: each booklet page has a QR code identifying the page, so scanned pages can arrive in any order. Booklets are unique per student and can't be photocopied. Pages without a QR code should be removed before upload, and upload reports any page whose code can't be read. — [Crowdmark: QR-coded assessment cheat sheet](https://crowdmark.com/help/administered-assessment-cheat-sheet/); [McGill: scan and upload Crowdmark](https://teachingkb.mcgill.ca/tlk/scan-and-upload-administered-crowdmark-assessments); [Crowdmark: fixing upload errors](https://www.crowdmark.com/help/fixing-errors-in-assessment-upload)
- Crowdmark matching: OCR reads handwritten names and IDs on the cover page and matches them to the roster. This works best with numeric student IDs. Manual matching and un-matching are available, and the "Exam Matcher" app scans a booklet QR code during attendance. — [Crowdmark: AI-assisted matching](https://www.crowdmark.com/help/using-automated-matching); [Crowdmark: matching booklets](https://www.crowdmark.com/help/matching-booklets-to-students); [Crowdmark: Exam Matcher](https://crowdmark.com/help/what-is-the-exam-matcher-app/)
- Gradescope: AI answer grouping works only on fixed-template PDF assignments. It compares each scan to the blank template to extract the student's ink. Clear, large answer boxes help. Applying a rubric item to a group scores every submission in it. — [Gradescope guide](https://guides.gradescope.com/hc/en-us/articles/24838908062093); [CSU Chico: grouping answers](https://support.csuchico.edu/TDClient/1984/Portal/KB/Article/114632/Grade-Faster-by-Grouping-Similar-Answers-in-Gradescope)
- Gradescope's grouping is not generative AI. Carleton notes there is no published accuracy figure for handwriting recognition. — [Stanford Teaching Commons](https://teachingcommons.stanford.edu/opportunities/gradescope); [Carleton LTC](https://www.carleton.edu/ltc/ltc-archives/news/february-25-2025-gradescope/)
- Gradescope is used in Australian universities (University of Melbourne marking guides, University of Adelaide AI-marking efficiency). — [UniMelb: Marking in Gradescope](https://lms.unimelb.edu.au/staff/guides/gradescope/marking-in-gradescope); [Adelaide](https://adelaide.edu.au/learning/news/list/2022/04/12/increasing-marking-efficiency-using-artificial-intelligence-ai)
- Kumon Connect: a tablet plus a stylus with palm rejection is required (UK), and a stylus is required from level 5A up (US). Worksheets are identical to paper, including handwriting. — [Kumon UK Connect](https://www.kumon.co.uk/kumon-connect); [Kumon UK FAQ](https://kumon.co.uk/frequently-asked-questions/kumon-connect)
- Seesaw: printouts carry an activity QR code. Students upload photos of completed work through Upload/Camera tools. Teachers can annotate with drawing and voice. — [Seesaw Help: print](https://help.seesaw.me/hc/en-us/articles/360055982572); [Seesaw Help: student responses](https://help.seesaw.me/hc/en-us/articles/44437621768845-How-do-students-respond-to-an-Activity)

### Inferences
- For a tutoring centre: generate a per-student, per-assignment printable PDF with a QR code (encoding assignment ID + student ID + page). A phone-camera upload (parent or student) then auto-attaches to the right submission with no manual matching, following the Crowdmark model at small scale. Per-page QR codes allow multi-page photo uploads in any order.
- Annotation (pen + voice over the submitted image) is the expected marking UI for photographed work (Seesaw).
- Gradescope-style ink extraction and answer grouping needs fixed templates. It pays off for centre-wide standard worksheets, not one-off ones. OCR of handwriting is used mainly for name/ID matching, not marking.

### Gaps
- I found no evidence that Seesaw OCRs handwriting or that Kumon Connect auto-marks handwriting. Kumon says grading is done by grading centres and staff, which suggests human marking.
- I didn't find independent accuracy data for handwriting OCR in K-12 products.

## Marking and feedback: auto-marking, rubrics, audio/video feedback, comment banks, queues, re-attempts, mastery

### Takeaway
The common pattern is hybrid marking. Closed items (quiz, short answer, multiple choice) are auto-marked with teacher override. Open items (extended response, uploaded work) go to a manual marking queue with rubrics, a comment bank and annotation or voice feedback. Grades stay as drafts until released.

### Cited Findings
- EP auto-marks Short Answer and Quiz questions, and the teacher can override the marks. Extended Response needs manual marking. Teachers can leave out manually marked sections to reduce marking, and Peer Review lets students mark each other's answers. — [EP: using EP to alleviate marking](https://intercom.help/education-perfect/en/articles/14792824-using-ep-to-alleviate-marking); [EP Help](https://help.educationperfect.com/article/1991-assigning-a-task)
- Google Classroom allows a numeric grade, comment-only feedback, or both. Grades save as drafts until the teacher clicks Return. — [Classroom Help: Give feedback](https://support.google.com/edu/classroom/answer/9093530)
- Google Classroom's comment bank stores reusable comments per teacher, and a prepared list can be pasted in, one per line. — [Classroom Help: Give feedback](https://support.google.com/edu/classroom/answer/9093530)
- Google Classroom rubrics are optional. Students see rubric scores on return, and a rubric can't be edited once grading starts. — [Classroom Help: Create or reuse a rubric](https://support.google.com/edu/classroom/answer/9335069?hl=en)
- Seesaw supports voice comments and drawing/text annotation on student work. Seesaw describes spoken feedback with on-canvas drawing as the most powerful type of feedback. Students see comments from the teacher, family and peers. — [Seesaw Help: student responses](https://help.seesaw.me/hc/en-us/articles/44437621768845-How-do-students-respond-to-an-Activity); [Seesaw Help: Formative Assessment](https://help.seesaw.me/hc/en-us/articles/18122738209677)
- Kumon: correction loop. Students are notified when corrections are needed, with roughly 24-hour grading turnaround. — [Kumon Connect](https://kumon.com/kumon-connect) (via search extract)
- Matific has a Student Mastery Report. Mathletics shows strengths and weaknesses at class and student level. — [Matific Help](https://help.matific.com/en-us/collections/19669900-educators); [Mathletics KB: activity data](https://knowledgebase.mathletics.com/en_AU/take-action-results-reporting/1-activity-data-understanding-stregnths-and-weaknesses)
- Gradescope: rubric applied to answer groups. — [CSU Chico](https://support.csuchico.edu/TDClient/1984/Portal/KB/Article/114632/Grade-Faster-by-Grouping-Similar-Answers-in-Gradescope)

### Inferences
- Minimum marking feature set: an auto-mark plus override for closed items; a queue of submissions awaiting manual marking; per-item score and rubric; a comment bank; image annotation; a voice note; draft-then-release; and "return for correction", where the student re-does only the incorrect items (the Kumon loop, which fits mastery progression).
- Mastery gating (advance to the next level after accuracy and time thresholds) is the Kumon/Matific model and suits tutoring better than class-wide grades.

### Gaps
- Moderation (second-marker checks) wasn't covered in the K-12 sources I found.
- I found no sources on video feedback specifically.
- Mathletics/Matific re-attempt rules weren't documented in what I retrieved.

## Parent visibility of homework

### Takeaway
Parent visibility is usually opt-in, digest-based and limited. Google Classroom sends daily or weekly guardian emails listing missing and upcoming work, without grades. Seesaw gives families a read-only journal through a separate Family app. Tutoring franchises tell families when corrections are due.

### Cited Findings
- Google Classroom guardian email summaries: guardians choose daily (weekdays) or weekly (Fridays). Summaries contain missing work, upcoming work and class activity, but not grades or the class stream. They are off by default per class and need a teacher or admin invite that the guardian accepts. Invites expire after 120 days, guardians can unsubscribe, and no email is sent when there is no activity. — [Classroom Help: About guardian email summaries](https://support.google.com/edu/classroom/answer/6386354?hl=en); [Get Classroom email summaries (guardians)](https://support.google.com/edu/classroom/answer/6388136?hl=en); [Guardian summaries FAQ](https://support.google.com/edu/classroom/answer/7126518?hl=en)
- Seesaw Family: scanning the child's code gives families immediate access to the child's journal without teacher approval, and families can add more children. Families can view work and announcements but can't respond to activities or post. Families can comment on work. — [Seesaw Codes](https://help.seesaw.me/hc/en-us/articles/4424230271501-Seesaw-Codes); [NSW school Seesaw FAQ](https://baulkhamn-p.schools.nsw.gov.au/content/dam/doe/sws/schools/b/baulkhamn-p/Remote_Learning_with_Seesaw_FAQs_for_Families.pdf); [Seesaw Help](https://help.seesaw.me/hc/en-us/articles/18122738209677)
- Kumon Connect: students and families are notified when corrections are needed. — [Kumon Connect](https://kumon.com/kumon-connect) (via search extract)

### Inferences
- Design for the LMS's PARENT role: a weekly digest (completed / missing / upcoming per child), with immediate alerts limited to overdue work and returned work needing correction. Show feedback, not just grades, because Google deliberately leaves grades out. Make the digest skip-if-empty and easy to unsubscribe from. Multi-child households need a child switcher (Seesaw).

### Gaps
- I found no documented homework "completion streak" feature shown to parents in these products. Streaks appear in gamified consumer apps but weren't confirmed here.
- Mathletics' parent reporting for school accounts couldn't be confirmed from the knowledge base results.

## Evidence on homework effectiveness (to inform design)

### Takeaway
Homework averages about +5 months of progress (+3 primary, +5 secondary) at very low cost, but the evidence security is low. Effects are highest when homework is linked to class learning, gets feedback, is set about twice a week in a subject, and prioritises quality over quantity. More time does not mean more impact. Equity barriers mean homework shouldn't be used as a punishment, and homework-club-style support helps.

### Cited Findings
- E4L Toolkit (Australian edition of the EEF Toolkit): +5 months overall, very low cost, low evidence security, 43 studies (many non-RCT and not independently evaluated). — [Evidence for Learning: Homework](https://evidenceforlearning.org.au/education-evidence/teaching-learning-toolkit/homework)
- Secondary +5 months vs primary +3 months. There is little Australian or NZ primary research. — [E4L: Homework](https://evidenceforlearning.org.au/education-evidence/teaching-learning-toolkit/homework)
- Studies with feedback on homework had higher impacts. Homework linked to classroom learning works better. Task quality matters more than quantity. Impact falls as time spent rises. The highest-impact studies set homework about twice a week per subject. Students should understand the purpose of the homework. — [E4L: Homework](https://evidenceforlearning.org.au/education-evidence/teaching-learning-toolkit/homework)
- Digital-technology studies show about +6 months. Peer-collaboration studies also show about +6 months, but there are few of them. — [E4L: Homework](https://evidenceforlearning.org.au/education-evidence/teaching-learning-toolkit/homework); [EEF: Homework](https://educationendowmentfoundation.org.uk/education-evidence/teaching-learning-toolkit/homework) (EEF page via search extract)
- Equity: disadvantaged students may lack a quiet space, a device, internet or parental support. Homework shouldn't be a punishment, and homework clubs help. — [E4L: Homework](https://evidenceforlearning.org.au/education-evidence/teaching-learning-toolkit/homework)
- AERO formative assessment guidance: feedback should be personalised, detailed, specific and actionable, and errors should be followed up. — [AERO Tried and tested guide: Formative assessment (2021)](https://edresearch.edu.au/sites/default/files/2021-02/AERO-Tried-and-tested-guide-Formative-assessment.pdf); [AERO formative assessment topic](https://edresearch.edu.au/topics/formative-assessment)
- E4L partnered with AITSL on feedback resources (including peer feedback). — [AITSL: Feedback](https://aitsl.edu.au/feedback)

### Inferences
- Design implications: keep tutoring homework short and linked to the most recent session's content (auto-suggest from the session plan). Default to about 2 sets a week per subject. Require some feedback on every submission, even auto-generated item-level feedback plus a short tutor comment. Show the "why" (learning goal) on each task. Never impose penalties for non-completion. Offer in-centre completion (a "homework club" slot) as an equity option.
- Primary effects are smaller, so for F–6 favour brief practice and reading over long tasks.

### Gaps
- I found no AERO publication specifically on homework. AERO's guidance here is about formative assessment and feedback generally.
- I found no evidence specific to homework within tutoring programs (as opposed to schools).
- EEF's current UK page couldn't be fetched directly (403), so the EEF figures come from search extracts and agree with E4L.
