<!-- produced by repolens 0.3.0 caa2bc821d20 source 8cf541b77cd0 extras sqlglot,tree-sitter -->
# Architecture

Feature groups are route areas named by their first path segment, not business features, and the edges are static evidence, not observed traffic.

5 smaller groups are not drawn; raise `--max-groups` to include them.

```mermaid
flowchart LR
  subgraph frontend["Pages and clients"]
    f0["about: 1 page, 1 file"]
    f1["academic: 0 pages, 10 files"]
    f2["admin: 11 pages, 11 files"]
    f3["assessment-export: 0 pages, 1 file"]
    f6["assessment-levels: 0 pages, 1 file"]
    f7["assessments: 0 pages, 1 file"]
    f8["auth: 0 pages, 1 file"]
    f10["awards: 0 pages, 1 file"]
    f11["catchups: 0 pages, 1 file"]
    f12["contact: 1 page, 1 file"]
    f13["courses: 3 pages, 3 files"]
    f14["dashboard: 62 pages, 62 files"]
    f15["docs: 1 page, 1 file"]
    f16["exercises: 0 pages, 1 file"]
    f17["features: 8 pages, 8 files"]
    f20["gdpr: 1 page, 1 file"]
    f21["governance: 0 pages, 1 file"]
    f23["help-requests: 0 pages, 2 files"]
    f24["home: 1 page, 1 file"]
    f25["homework: 0 pages, 3 files"]
    f26["lesson-builder: 0 pages, 1 file"]
    f27["lesson-marking-queue: 0 pages, 1 file"]
    f28["lessons: 0 pages, 1 file"]
    f29["login: 1 page, 1 file"]
    f30["notifications: 0 pages, 1 file"]
    f31["promotion-tests: 0 pages, 2 files"]
    f32["sessions: 0 pages, 1 file"]
    f33["student-goals: 0 pages, 1 file"]
    f34["student-placements: 0 pages, 3 files"]
    f35["student-traits: 0 pages, 1 file"]
    f36["students: 0 pages, 1 file"]
    f37["tickets: 0 pages, 1 file"]
    f38["tutor-notes: 0 pages, 2 files"]
    f39["users: 0 pages, 1 file"]
  end
  subgraph api["API"]
    a1["academic: 32 endpoints"]
    a3["assessment-export: 1 endpoint"]
    a4["assessment-grid: 1 endpoint"]
    a5["assessment-kpis: 1 endpoint"]
    a6["assessment-levels: 6 endpoints"]
    a7["assessments: 2 endpoints"]
    a8["auth: 2 endpoints"]
    a9["award-redemptions: 3 endpoints"]
    a10["awards: 6 endpoints"]
    a11["catchups: 1 endpoint"]
    a16["exercises: 3 endpoints"]
    a18["finance: 12 endpoints"]
    a19["gamification: 3 endpoints"]
    a21["governance: 3 endpoints"]
    a22["health: 1 endpoint"]
    a23["help-requests: 0 endpoints, 2 unserved"]
    a25["homework: 0 endpoints, 2 unserved"]
    a26["lesson-builder: 1 endpoint"]
    a27["lesson-marking-queue: 1 endpoint"]
    a28["lessons: 2 endpoints"]
    a30["notifications: 7 endpoints"]
    a31["promotion-tests: 6 endpoints"]
    a32["sessions: 5 endpoints"]
    a33["student-goals: 5 endpoints"]
    a34["student-placements: 7 endpoints"]
    a35["student-traits: 2 endpoints"]
    a36["students: 4 endpoints"]
    a37["tickets: 8 endpoints"]
    a38["tutor-notes: 5 endpoints"]
    a39["users: 3 endpoints"]
  end
  subgraph code["Code"]
    c1["academic: 37 files"]
    c2["admin: 6 files"]
    c3["assessment-export: 4 files"]
    c4["assessment-grid: 6 files"]
    c5["assessment-kpis: 4 files"]
    c6["assessment-levels: 10 files"]
    c7["assessments: 4 files"]
    c8["auth: 1 file"]
    c9["award-redemptions: 4 files"]
    c10["awards: 6 files"]
    c11["catchups: 4 files"]
    c13["courses: 2 files"]
    c14["dashboard: 12 files"]
    c16["exercises: 10 files"]
    c18["finance: 11 files"]
    c19["gamification: 7 files"]
    c21["governance: 7 files"]
    c22["health: 1 file"]
    c26["lesson-builder: 4 files"]
    c27["lesson-marking-queue: 4 files"]
    c28["lessons: 8 files"]
    c30["notifications: 6 files"]
    c31["promotion-tests: 10 files"]
    c32["sessions: 9 files"]
    c33["student-goals: 5 files"]
    c34["student-placements: 11 files"]
    c35["student-traits: 3 files"]
    c36["students: 5 files"]
    c37["tickets: 7 files"]
    c38["tutor-notes: 6 files"]
    c39["users: 4 files"]
  end
  subgraph stores["Stores"]
    s0["User (PostgreSQL table)"]
    s1["AuditEvent (PostgreSQL table)"]
    s2["Course (PostgreSQL table)"]
    s3["GamificationProfile (PostgreSQL table)"]
    s4["XPTransaction (PostgreSQL table)"]
    s5["StudentAgeAssessment (PostgreSQL table)"]
    s6["AgeAssessmentLesson (PostgreSQL table)"]
    s7["AssessmentAge (PostgreSQL table)"]
    s8["Exercise (PostgreSQL table)"]
    s9["StudentSessionEnrollment (PostgreSQL table)"]
    s10["AgeLessonCompletion (PostgreSQL table)"]
    s11["ClassCohort (PostgreSQL table)"]
    s12["Enrollment (PostgreSQL table)"]
    s13["ExerciseAttempt (PostgreSQL table)"]
    s14["Lesson (PostgreSQL table)"]
    s15["ActivityLog (PostgreSQL table)"]
    s16["AgeAssessmentHistory (PostgreSQL table)"]
    s17["AgePromotionAttempt (PostgreSQL table)"]
    s18["AgePromotionTest (PostgreSQL table)"]
    s19["Award (PostgreSQL table)"]
    s20["AwardRedemption (PostgreSQL table)"]
    s21["CatchUpPackage (PostgreSQL table)"]
    s22["Center (PostgreSQL table)"]
    s23["HomeworkAssignment (PostgreSQL table)"]
    s24["Invoice (PostgreSQL table)"]
    s25["Notification (PostgreSQL table)"]
    s26["Refund (PostgreSQL table)"]
    s27["Session (PostgreSQL table)"]
    s28["SubjectAssessment (PostgreSQL table)"]
    s29["AcademicProfileLog (PostgreSQL table)"]
    s30["ApprovalRequest (PostgreSQL table)"]
    s31["AttendanceRecord (PostgreSQL table)"]
    s32["FeePlan (PostgreSQL table)"]
    s33["HelpRequest (PostgreSQL table)"]
    s34["Payment (PostgreSQL table)"]
    s35["SessionPlanItem (PostgreSQL table)"]
    s36["StudentAccount (PostgreSQL table)"]
    s37["StudentGoal (PostgreSQL table)"]
    s38["StudentStrengthWeakness (PostgreSQL table)"]
    s39["Ticket (PostgreSQL table)"]
    s40["TutorNote (PostgreSQL table)"]
    s41["VideoParticipant (PostgreSQL table)"]
    s42["AcademicProfile (PostgreSQL table)"]
    s43["AdminLoginLog (PostgreSQL table)"]
    s44["AssessmentRubric (PostgreSQL table)"]
    s45["Badge (PostgreSQL table)"]
    s46["BadgeAward (PostgreSQL table)"]
    s47["ClassMembership (PostgreSQL table)"]
    s48["ClassScheduleRule (PostgreSQL table)"]
    s49["ContentUnit (PostgreSQL table)"]
    s50["GradeLevel (PostgreSQL table)"]
    s51["HomeworkExercise (PostgreSQL table)"]
    s52["LeaderboardOptIn (PostgreSQL table)"]
    s53["LessonPlan (PostgreSQL table)"]
    s54["Module (PostgreSQL table)"]
    s55["SLAConfig (PostgreSQL table)"]
    s56["SessionPresenceLog (PostgreSQL table)"]
    s57["SessionTemplate (PostgreSQL table)"]
    s58["Streak (PostgreSQL table)"]
    s59["TicketComment (PostgreSQL table)"]
  end
  a1 --> c1
  a10 --> c10
  a11 --> c11
  a16 --> c16
  a18 --> c18
  a19 --> c19
  a21 --> c21
  a22 --> c22
  a26 --> c26
  a27 --> c27
  a28 --> c28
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
  f1 --> a27
  f10 --> a10
  f11 --> a11
  f14 --> a1
  f14 --> a10
  f14 --> a11
  f14 --> a16
  f14 --> a21
  f14 --> a23
  f14 --> a25
  f14 --> a26
  f14 --> a27
  f14 --> a3
  f14 --> a31
  f14 --> a32
  f14 --> a33
  f14 --> a34
  f14 --> a35
  f14 --> a36
  f14 --> a37
  f14 --> a38
  f14 --> a39
  f14 --> a7
  f16 --> a16
  f2 --> a1
  f2 --> a31
  f2 --> a6
  f21 --> a21
  f23 --> a23
  f23 --> a25
  f23 --> a32
  f23 --> a36
  f23 --> a38
  f25 --> a23
  f25 --> a25
  f25 --> a32
  f25 --> a36
  f25 --> a38
  f26 --> a26
  f27 --> a1
  f27 --> a27
  f28 --> a28
  f28 --> a31
  f3 --> a3
  f30 --> a30
  f31 --> a28
  f31 --> a31
  f32 --> a23
  f32 --> a25
  f32 --> a32
  f32 --> a36
  f32 --> a38
  f33 --> a33
  f34 --> a34
  f35 --> a35
  f35 --> a38
  f36 --> a23
  f36 --> a25
  f36 --> a32
  f36 --> a36
  f36 --> a38
  f37 --> a37
  f38 --> a23
  f38 --> a25
  f38 --> a32
  f38 --> a35
  f38 --> a36
  f38 --> a38
  f39 --> a39
  f6 --> a6
  f7 --> a7
  f8 --> a8
  c1 --> s0
  c1 --> s1
  c1 --> s11
  c1 --> s12
  c1 --> s13
  c1 --> s14
  c1 --> s15
  c1 --> s2
  c1 --> s21
  c1 --> s22
  c1 --> s23
  c1 --> s27
  c1 --> s3
  c1 --> s31
  c1 --> s33
  c1 --> s35
  c1 --> s4
  c1 --> s47
  c1 --> s48
  c1 --> s5
  c1 --> s56
  c1 --> s6
  c1 --> s8
  c1 --> s9
  c10 --> s0
  c10 --> s19
  c10 --> s20
  c10 --> s3
  c10 --> s4
  c11 --> s1
  c11 --> s21
  c13 --> s14
  c13 --> s2
  c14 --> s0
  c14 --> s1
  c14 --> s10
  c14 --> s11
  c14 --> s12
  c14 --> s13
  c14 --> s14
  c14 --> s16
  c14 --> s17
  c14 --> s18
  c14 --> s19
  c14 --> s2
  c14 --> s20
  c14 --> s21
  c14 --> s22
  c14 --> s23
  c14 --> s24
  c14 --> s26
  c14 --> s27
  c14 --> s28
  c14 --> s3
  c14 --> s30
  c14 --> s31
  c14 --> s32
  c14 --> s33
  c14 --> s34
  c14 --> s37
  c14 --> s38
  c14 --> s39
  c14 --> s4
  c14 --> s40
  c14 --> s41
  c14 --> s42
  c14 --> s44
  c14 --> s46
  c14 --> s5
  c14 --> s50
  c14 --> s52
  c14 --> s57
  c14 --> s58
  c14 --> s6
  c14 --> s7
  c14 --> s8
  c14 --> s9
  c16 --> s13
  c16 --> s15
  c16 --> s23
  c16 --> s3
  c16 --> s35
  c16 --> s4
  c16 --> s51
  c16 --> s8
  c16 --> s9
  c18 --> s0
  c18 --> s1
  c18 --> s24
  c18 --> s26
  c18 --> s32
  c18 --> s34
  c18 --> s36
  c19 --> s0
  c19 --> s1
  c19 --> s3
  c19 --> s4
  c19 --> s45
  c2 --> s0
  c2 --> s11
  c2 --> s12
  c2 --> s2
  c2 --> s22
  c2 --> s43
  c2 --> s7
  c21 --> s1
  c21 --> s24
  c21 --> s26
  c21 --> s30
  c21 --> s36
  c26 --> s14
  c26 --> s2
  c26 --> s53
  c26 --> s54
  c27 --> s10
  c28 --> s6
  c28 --> s8
  c3 --> s5
  c30 --> s0
  c30 --> s12
  c30 --> s25
  c30 --> s9
  c31 --> s0
  c31 --> s16
  c31 --> s17
  c31 --> s18
  c31 --> s25
  c31 --> s3
  c31 --> s4
  c31 --> s5
  c31 --> s6
  c31 --> s7
  c32 --> s0
  c32 --> s1
  c32 --> s27
  c32 --> s41
  c33 --> s0
  c33 --> s3
  c33 --> s37
  c33 --> s4
  c34 --> s0
  c34 --> s10
  c34 --> s16
  c34 --> s18
  c34 --> s25
  c34 --> s5
  c34 --> s6
  c34 --> s7
  c35 --> s0
  c35 --> s2
  c35 --> s38
  c36 --> s0
  c36 --> s13
  c36 --> s2
  c36 --> s28
  c36 --> s29
  c36 --> s49
  c37 --> s0
  c37 --> s1
  c37 --> s39
  c37 --> s55
  c37 --> s59
  c38 --> s0
  c38 --> s15
  c38 --> s40
  c38 --> s9
  c39 --> s0
  c4 --> s0
  c4 --> s11
  c4 --> s5
  c5 --> s10
  c5 --> s17
  c5 --> s5
  c5 --> s7
  c6 --> s6
  c6 --> s7
  c6 --> s8
  c7 --> s0
  c7 --> s2
  c7 --> s28
  c7 --> s29
  c9 --> s0
  c9 --> s19
  c9 --> s20
  c9 --> s3
  c9 --> s4
  %% 5 more groups not drawn (--max-groups 40)
%% produced by repolens 0.3.0 caa2bc821d20 source 8cf541b77cd0 extras sqlglot,tree-sitter
```

