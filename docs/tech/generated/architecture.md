<!-- produced by repolens 0.3.0 caa2bc821d20 source 8cf541b77cd0 extras sqlglot,tree-sitter -->
# Architecture

Feature groups are route areas named by their first path segment, not business features, and the edges are static evidence, not observed traffic.

10 smaller groups are not drawn; raise `--max-groups` to include them.

```mermaid
flowchart LR
  subgraph frontend["Pages and clients"]
    f0["about: 1 page, 1 file"]
    f1["academic: 0 pages, 8 files"]
    f3["admin: 12 pages, 12 files"]
    f4["assessment-export: 0 pages, 1 file"]
    f7["assessment-levels: 0 pages, 1 file"]
    f8["assessments: 0 pages, 1 file"]
    f10["auth: 0 pages, 1 file"]
    f12["awards: 0 pages, 1 file"]
    f13["catchups: 0 pages, 1 file"]
    f16["contact: 1 page, 1 file"]
    f17["courses: 4 pages, 4 files"]
    f18["dashboard: 65 pages, 65 files"]
    f19["exercises: 0 pages, 1 file"]
    f20["features: 8 pages, 8 files"]
    f24["governance: 0 pages, 1 file"]
    f25["help-requests: 0 pages, 2 files"]
    f26["homework: 0 pages, 4 files"]
    f27["lesson-builder: 0 pages, 1 file"]
    f28["lesson-marking-queue: 0 pages, 1 file"]
    f29["lessons: 0 pages, 1 file"]
    f30["notifications: 0 pages, 1 file"]
    f31["promotion-tests: 0 pages, 2 files"]
    f32["sessions: 0 pages, 2 files"]
    f33["student-goals: 0 pages, 1 file"]
    f34["student-placements: 0 pages, 3 files"]
    f35["student-traits: 0 pages, 1 file"]
    f36["students: 0 pages, 1 file"]
    f37["tickets: 0 pages, 1 file"]
    f38["tutor-notes: 0 pages, 2 files"]
    f39["users: 0 pages, 1 file"]
  end
  subgraph api["API"]
    a1["academic: 34 endpoints"]
    a2["academic-profile: 2 endpoints"]
    a3["admin: 3 endpoints"]
    a4["assessment-export: 1 endpoint"]
    a5["assessment-grid: 1 endpoint"]
    a6["assessment-kpis: 1 endpoint"]
    a7["assessment-levels: 6 endpoints"]
    a8["assessments: 2 endpoints"]
    a9["attendance: 2 endpoints"]
    a10["auth: 2 endpoints"]
    a11["award-redemptions: 3 endpoints"]
    a12["awards: 6 endpoints"]
    a13["catchups: 2 endpoints"]
    a14["classes: 5 endpoints"]
    a15["cohorts: 5 endpoints"]
    a17["courses: 2 endpoints"]
    a19["exercises: 3 endpoints"]
    a21["finance: 12 endpoints"]
    a22["financial: 3 endpoints"]
    a23["gamification: 3 endpoints"]
    a24["governance: 4 endpoints"]
    a25["help-requests: 0 endpoints, 2 unserved"]
    a26["homework: 0 endpoints, 3 unserved"]
    a27["lesson-builder: 1 endpoint"]
    a28["lesson-marking-queue: 1 endpoint"]
    a29["lessons: 2 endpoints"]
    a30["notifications: 7 endpoints"]
    a31["promotion-tests: 6 endpoints"]
    a32["sessions: 14 endpoints, 1 unserved"]
    a33["student-goals: 5 endpoints"]
    a34["student-placements: 7 endpoints"]
    a35["student-traits: 2 endpoints"]
    a36["students: 4 endpoints"]
    a37["tickets: 9 endpoints"]
    a38["tutor-notes: 5 endpoints"]
    a39["users: 5 endpoints"]
  end
  subgraph code["Code"]
    c1["academic: 31 files"]
    c2["academic-profile: 4 files"]
    c3["admin: 10 files"]
    c4["assessment-export: 4 files"]
    c5["assessment-grid: 6 files"]
    c6["assessment-kpis: 4 files"]
    c7["assessment-levels: 7 files"]
    c8["assessments: 3 files"]
    c9["attendance: 6 files"]
    c10["auth: 1 file"]
    c11["award-redemptions: 4 files"]
    c12["awards: 6 files"]
    c13["catchups: 5 files"]
    c14["classes: 8 files"]
    c15["cohorts: 8 files"]
    c17["courses: 4 files"]
    c18["dashboard: 11 files"]
    c19["exercises: 6 files"]
    c21["finance: 11 files"]
    c22["financial: 6 files"]
    c23["gamification: 7 files"]
    c24["governance: 8 files"]
    c27["lesson-builder: 4 files"]
    c28["lesson-marking-queue: 4 files"]
    c29["lessons: 5 files"]
    c30["notifications: 6 files"]
    c31["promotion-tests: 9 files"]
    c32["sessions: 19 files"]
    c33["student-goals: 5 files"]
    c34["student-placements: 10 files"]
    c35["student-traits: 3 files"]
    c36["students: 4 files"]
    c37["tickets: 8 files"]
    c38["tutor-notes: 4 files"]
    c39["users: 7 files"]
  end
  subgraph stores["Stores"]
    s0["User (PostgreSQL table)"]
    s1["AuditEvent (PostgreSQL table)"]
    s2["Course (PostgreSQL table)"]
    s3["GamificationProfile (PostgreSQL table)"]
    s4["XPTransaction (PostgreSQL table)"]
    s5["Center (PostgreSQL table)"]
    s6["AssessmentAge (PostgreSQL table)"]
    s7["ClassCohort (PostgreSQL table)"]
    s8["StudentAgeAssessment (PostgreSQL table)"]
    s9["StudentSessionEnrollment (PostgreSQL table)"]
    s10["AgeAssessmentLesson (PostgreSQL table)"]
    s11["AttendanceRecord (PostgreSQL table)"]
    s12["CatchUpPackage (PostgreSQL table)"]
    s13["Lesson (PostgreSQL table)"]
    s14["AgeLessonCompletion (PostgreSQL table)"]
    s15["Enrollment (PostgreSQL table)"]
    s16["ExerciseAttempt (PostgreSQL table)"]
    s17["Invoice (PostgreSQL table)"]
    s18["Session (PostgreSQL table)"]
    s19["AcademicProfile (PostgreSQL table)"]
    s20["AgeAssessmentHistory (PostgreSQL table)"]
    s21["AgePromotionAttempt (PostgreSQL table)"]
    s22["AgePromotionTest (PostgreSQL table)"]
    s23["Award (PostgreSQL table)"]
    s24["AwardRedemption (PostgreSQL table)"]
    s25["Exercise (PostgreSQL table)"]
    s26["FinancialTransaction (PostgreSQL table)"]
    s27["HomeworkAssignment (PostgreSQL table)"]
    s28["Notification (PostgreSQL table)"]
    s29["Refund (PostgreSQL table)"]
    s30["SubjectAssessment (PostgreSQL table)"]
    s31["AcademicProfileLog (PostgreSQL table)"]
    s32["ApprovalRequest (PostgreSQL table)"]
    s33["Badge (PostgreSQL table)"]
    s34["ClassMembership (PostgreSQL table)"]
    s35["FeePlan (PostgreSQL table)"]
    s36["HelpRequest (PostgreSQL table)"]
    s37["Payment (PostgreSQL table)"]
    s38["StudentAccount (PostgreSQL table)"]
    s39["StudentGoal (PostgreSQL table)"]
    s40["StudentStrengthWeakness (PostgreSQL table)"]
    s41["Ticket (PostgreSQL table)"]
    s42["TutorNote (PostgreSQL table)"]
    s43["VideoParticipant (PostgreSQL table)"]
    s44["Achievement (PostgreSQL table)"]
    s45["AdminLoginLog (PostgreSQL table)"]
    s46["AssessmentRubric (PostgreSQL table)"]
    s47["BadgeAward (PostgreSQL table)"]
    s48["ChatMessage (PostgreSQL table)"]
    s49["ClassScheduleRule (PostgreSQL table)"]
    s50["ContentUnit (PostgreSQL table)"]
    s51["GradeLevel (PostgreSQL table)"]
    s52["HomeworkExercise (PostgreSQL table)"]
    s53["LeaderboardOptIn (PostgreSQL table)"]
    s54["LessonPlan (PostgreSQL table)"]
    s55["Module (PostgreSQL table)"]
    s56["Progress (PostgreSQL table)"]
    s57["SLAConfig (PostgreSQL table)"]
    s58["SessionAttendance (PostgreSQL table)"]
    s59["SessionPresenceLog (PostgreSQL table)"]
  end
  a1 --> c1
  a10 --> c10
  a11 --> c11
  a12 --> c12
  a13 --> c13
  a14 --> c14
  a15 --> c15
  a17 --> c17
  a19 --> c19
  a2 --> c2
  a21 --> c21
  a22 --> c22
  a23 --> c23
  a24 --> c24
  a27 --> c27
  a28 --> c28
  a29 --> c29
  a3 --> c3
  a30 --> c30
  a31 --> c31
  a32 --> c32
  a33 --> c33
  a34 --> c34
  a35 --> c35
  a36 --> c36
  a37 --> c37
  a38 --> c38
  a39 --> c39
  a4 --> c4
  a5 --> c5
  a6 --> c6
  a7 --> c7
  a8 --> c8
  a9 --> c9
  f1 --> a1
  f1 --> a28
  f10 --> a10
  f12 --> a12
  f13 --> a13
  f18 --> a1
  f18 --> a12
  f18 --> a13
  f18 --> a19
  f18 --> a24
  f18 --> a25
  f18 --> a26
  f18 --> a27
  f18 --> a28
  f18 --> a31
  f18 --> a32
  f18 --> a33
  f18 --> a34
  f18 --> a35
  f18 --> a36
  f18 --> a37
  f18 --> a38
  f18 --> a39
  f18 --> a4
  f18 --> a8
  f19 --> a19
  f24 --> a24
  f25 --> a25
  f25 --> a26
  f25 --> a32
  f25 --> a36
  f25 --> a38
  f26 --> a25
  f26 --> a26
  f26 --> a32
  f26 --> a36
  f26 --> a38
  f27 --> a27
  f28 --> a1
  f28 --> a28
  f29 --> a29
  f29 --> a31
  f3 --> a1
  f3 --> a31
  f3 --> a7
  f30 --> a30
  f31 --> a29
  f31 --> a31
  f32 --> a25
  f32 --> a26
  f32 --> a32
  f32 --> a36
  f32 --> a38
  f33 --> a33
  f34 --> a34
  f35 --> a35
  f35 --> a38
  f36 --> a25
  f36 --> a26
  f36 --> a32
  f36 --> a36
  f36 --> a38
  f37 --> a37
  f38 --> a25
  f38 --> a26
  f38 --> a32
  f38 --> a35
  f38 --> a36
  f38 --> a38
  f39 --> a39
  f4 --> a4
  f7 --> a7
  f8 --> a8
  c1 --> s0
  c1 --> s1
  c1 --> s11
  c1 --> s12
  c1 --> s13
  c1 --> s15
  c1 --> s16
  c1 --> s18
  c1 --> s2
  c1 --> s25
  c1 --> s27
  c1 --> s3
  c1 --> s34
  c1 --> s36
  c1 --> s4
  c1 --> s49
  c1 --> s5
  c1 --> s59
  c1 --> s7
  c1 --> s9
  c11 --> s0
  c11 --> s23
  c11 --> s24
  c11 --> s3
  c11 --> s4
  c12 --> s0
  c12 --> s23
  c12 --> s24
  c12 --> s3
  c12 --> s4
  c13 --> s1
  c13 --> s12
  c14 --> s0
  c14 --> s1
  c14 --> s5
  c14 --> s7
  c15 --> s0
  c15 --> s1
  c15 --> s5
  c15 --> s7
  c17 --> s1
  c17 --> s13
  c17 --> s2
  c18 --> s0
  c18 --> s1
  c18 --> s10
  c18 --> s11
  c18 --> s12
  c18 --> s13
  c18 --> s14
  c18 --> s15
  c18 --> s16
  c18 --> s17
  c18 --> s18
  c18 --> s19
  c18 --> s2
  c18 --> s20
  c18 --> s21
  c18 --> s22
  c18 --> s23
  c18 --> s24
  c18 --> s25
  c18 --> s26
  c18 --> s27
  c18 --> s29
  c18 --> s3
  c18 --> s30
  c18 --> s32
  c18 --> s35
  c18 --> s36
  c18 --> s37
  c18 --> s39
  c18 --> s4
  c18 --> s40
  c18 --> s41
  c18 --> s42
  c18 --> s43
  c18 --> s46
  c18 --> s47
  c18 --> s48
  c18 --> s5
  c18 --> s51
  c18 --> s53
  c18 --> s6
  c18 --> s7
  c18 --> s8
  c18 --> s9
  c19 --> s16
  c19 --> s25
  c19 --> s27
  c19 --> s3
  c19 --> s4
  c19 --> s52
  c19 --> s9
  c2 --> s0
  c2 --> s1
  c2 --> s19
  c21 --> s0
  c21 --> s1
  c21 --> s17
  c21 --> s29
  c21 --> s35
  c21 --> s37
  c21 --> s38
  c22 --> s0
  c22 --> s1
  c22 --> s26
  c23 --> s0
  c23 --> s1
  c23 --> s3
  c23 --> s33
  c23 --> s4
  c24 --> s1
  c24 --> s17
  c24 --> s29
  c24 --> s32
  c24 --> s38
  c27 --> s13
  c27 --> s2
  c27 --> s54
  c27 --> s55
  c28 --> s14
  c29 --> s10
  c3 --> s0
  c3 --> s1
  c3 --> s11
  c3 --> s15
  c3 --> s17
  c3 --> s19
  c3 --> s2
  c3 --> s26
  c3 --> s3
  c3 --> s33
  c3 --> s34
  c3 --> s44
  c3 --> s45
  c3 --> s5
  c3 --> s56
  c3 --> s58
  c3 --> s6
  c3 --> s7
  c30 --> s0
  c30 --> s15
  c30 --> s28
  c30 --> s9
  c31 --> s0
  c31 --> s10
  c31 --> s20
  c31 --> s21
  c31 --> s22
  c31 --> s28
  c31 --> s3
  c31 --> s4
  c31 --> s6
  c31 --> s8
  c32 --> s0
  c32 --> s1
  c32 --> s11
  c32 --> s12
  c32 --> s13
  c32 --> s18
  c32 --> s2
  c32 --> s43
  c32 --> s5
  c32 --> s9
  c33 --> s0
  c33 --> s3
  c33 --> s39
  c33 --> s4
  c34 --> s0
  c34 --> s10
  c34 --> s14
  c34 --> s20
  c34 --> s22
  c34 --> s28
  c34 --> s6
  c34 --> s8
  c35 --> s0
  c35 --> s2
  c35 --> s40
  c36 --> s0
  c36 --> s16
  c36 --> s2
  c36 --> s30
  c36 --> s31
  c36 --> s50
  c37 --> s0
  c37 --> s1
  c37 --> s41
  c37 --> s57
  c38 --> s0
  c38 --> s42
  c38 --> s9
  c39 --> s0
  c39 --> s1
  c39 --> s5
  c4 --> s8
  c5 --> s0
  c5 --> s7
  c5 --> s8
  c6 --> s14
  c6 --> s21
  c6 --> s6
  c6 --> s8
  c7 --> s10
  c7 --> s6
  c8 --> s0
  c8 --> s2
  c8 --> s30
  c8 --> s31
  c9 --> s1
  c9 --> s11
  c9 --> s12
  c9 --> s18
  %% 10 more groups not drawn (--max-groups 40)
  %% 5 more stores not drawn
%% produced by repolens 0.3.0 caa2bc821d20 source 8cf541b77cd0 extras sqlglot,tree-sitter
```

