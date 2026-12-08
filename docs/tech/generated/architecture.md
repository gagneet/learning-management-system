<!-- produced by repolens 0.3.0 caa2bc821d20 source 8cf541b77cd0 extras sqlglot,tree-sitter -->
# Architecture

Feature groups are route areas named by their first path segment, not business features, and the edges are static evidence, not observed traffic.

11 smaller groups are not drawn; raise `--max-groups` to include them.

```mermaid
flowchart LR
  subgraph frontend["Pages and clients"]
    f0["about: 1 page, 1 file"]
    f1["absences: 0 pages, 1 file"]
    f2["academic: 0 pages, 22 files"]
    f3["admin: 11 pages, 11 files"]
    f7["assessment-levels: 0 pages, 1 file"]
    f8["assessments: 0 pages, 1 file"]
    f9["auth: 0 pages, 1 file"]
    f11["awards: 0 pages, 1 file"]
    f12["catchups: 0 pages, 2 files"]
    f13["consents: 0 pages, 1 file"]
    f14["contact: 1 page, 1 file"]
    f15["courses: 3 pages, 3 files"]
    f16["dashboard: 77 pages, 77 files"]
    f17["docs: 1 page, 1 file"]
    f18["exercises: 0 pages, 1 file"]
    f19["features: 2 pages, 2 files"]
    f22["governance: 0 pages, 1 file"]
    f24["lesson-builder: 0 pages, 1 file"]
    f25["lesson-marking-queue: 0 pages, 1 file"]
    f26["lessons: 0 pages, 1 file"]
    f27["marking-queue: 0 pages, 2 files"]
    f28["notifications: 0 pages, 1 file"]
    f29["promotion-tests: 0 pages, 2 files"]
    f31["student-goals: 0 pages, 1 file"]
    f32["student-placements: 0 pages, 3 files"]
    f33["student-traits: 0 pages, 1 file"]
    f35["supervisor-overview: 0 pages, 1 file"]
    f36["tickets: 0 pages, 1 file"]
    f37["tutor-notes: 0 pages, 2 files"]
    f38["tutor-stars: 0 pages, 1 file"]
    f39["users: 0 pages, 2 files"]
  end
  subgraph api["API"]
    a1["absences: 1 endpoint"]
    a2["academic: 53 endpoints"]
    a4["assessment-export: 1 endpoint"]
    a5["assessment-grid: 1 endpoint"]
    a6["assessment-kpis: 1 endpoint"]
    a7["assessment-levels: 6 endpoints"]
    a8["assessments: 2 endpoints"]
    a9["auth: 2 endpoints"]
    a10["award-redemptions: 3 endpoints"]
    a11["awards: 6 endpoints"]
    a12["catchups: 1 endpoint"]
    a13["consents: 2 endpoints"]
    a18["exercises: 4 endpoints"]
    a20["finance: 12 endpoints"]
    a21["gamification: 2 endpoints"]
    a22["governance: 3 endpoints"]
    a23["group-goals: 1 endpoint"]
    a24["lesson-builder: 1 endpoint"]
    a25["lesson-marking-queue: 1 endpoint"]
    a26["lessons: 2 endpoints"]
    a27["marking-queue: 3 endpoints"]
    a28["notifications: 7 endpoints"]
    a29["promotion-tests: 6 endpoints"]
    a30["sessions: 5 endpoints"]
    a31["student-goals: 5 endpoints"]
    a32["student-placements: 7 endpoints"]
    a33["student-traits: 2 endpoints"]
    a34["students: 4 endpoints"]
    a35["supervisor-overview: 1 endpoint"]
    a36["tickets: 8 endpoints"]
    a37["tutor-notes: 5 endpoints"]
    a38["tutor-stars: 2 endpoints"]
    a39["users: 3 endpoints"]
  end
  subgraph code["Code"]
    c1["absences: 10 files"]
    c2["academic: 77 files"]
    c3["admin: 9 files"]
    c4["assessment-export: 4 files"]
    c5["assessment-grid: 6 files"]
    c6["assessment-kpis: 4 files"]
    c7["assessment-levels: 11 files"]
    c8["assessments: 6 files"]
    c9["auth: 1 file"]
    c10["award-redemptions: 7 files"]
    c11["awards: 10 files"]
    c12["catchups: 4 files"]
    c13["consents: 5 files"]
    c15["courses: 2 files"]
    c16["dashboard: 42 files"]
    c18["exercises: 14 files"]
    c20["finance: 11 files"]
    c21["gamification: 9 files"]
    c22["governance: 7 files"]
    c23["group-goals: 7 files"]
    c24["lesson-builder: 4 files"]
    c25["lesson-marking-queue: 4 files"]
    c26["lessons: 9 files"]
    c27["marking-queue: 25 files"]
    c28["notifications: 8 files"]
    c29["promotion-tests: 13 files"]
    c30["sessions: 19 files"]
    c31["student-goals: 7 files"]
    c32["student-placements: 18 files"]
    c33["student-traits: 4 files"]
    c34["students: 8 files"]
    c35["supervisor-overview: 15 files"]
    c36["tickets: 7 files"]
    c37["tutor-notes: 9 files"]
    c38["tutor-stars: 11 files"]
    c39["users: 4 files"]
  end
  subgraph stores["Stores"]
    s0["AuditEvent (PostgreSQL table)"]
    s1["User (PostgreSQL table)"]
    s2["Center (PostgreSQL table)"]
    s3["GamificationProfile (PostgreSQL table)"]
    s4["StudentAgeAssessment (PostgreSQL table)"]
    s5["StudentSessionEnrollment (PostgreSQL table)"]
    s6["XPTransaction (PostgreSQL table)"]
    s7["Course (PostgreSQL table)"]
    s8["AgeLessonCompletion (PostgreSQL table)"]
    s9["AgeAssessmentLesson (PostgreSQL table)"]
    s10["AssessmentAge (PostgreSQL table)"]
    s11["CatchUpPackage (PostgreSQL table)"]
    s12["ActivityLog (PostgreSQL table)"]
    s13["AttendanceRecord (PostgreSQL table)"]
    s14["ClassCohort (PostgreSQL table)"]
    s15["Exercise (PostgreSQL table)"]
    s16["ExerciseAttempt (PostgreSQL table)"]
    s17["HomeworkAssignment (PostgreSQL table)"]
    s18["Notification (PostgreSQL table)"]
    s19["AgePromotionAttempt (PostgreSQL table)"]
    s20["GuardianConsent (PostgreSQL table)"]
    s21["Invoice (PostgreSQL table)"]
    s22["PaperWork (PostgreSQL table)"]
    s23["Refund (PostgreSQL table)"]
    s24["Session (PostgreSQL table)"]
    s25["WorkMark (PostgreSQL table)"]
    s26["AgeAssessmentHistory (PostgreSQL table)"]
    s27["AgePromotionTest (PostgreSQL table)"]
    s28["Award (PostgreSQL table)"]
    s29["AwardRedemption (PostgreSQL table)"]
    s30["Enrollment (PostgreSQL table)"]
    s31["HelpRequest (PostgreSQL table)"]
    s32["Lesson (PostgreSQL table)"]
    s33["Payment (PostgreSQL table)"]
    s34["PlatformSetting (PostgreSQL table)"]
    s35["StudentAccount (PostgreSQL table)"]
    s36["SubjectAssessment (PostgreSQL table)"]
    s37["TutorStar (PostgreSQL table)"]
    s38["AcademicProfileLog (PostgreSQL table)"]
    s39["ApprovalRequest (PostgreSQL table)"]
    s40["BadgeAward (PostgreSQL table)"]
    s41["BadgeDefinition (PostgreSQL table)"]
    s42["FeePlan (PostgreSQL table)"]
    s43["GroupGoal (PostgreSQL table)"]
    s44["SessionPlanItem (PostgreSQL table)"]
    s45["StudentGoal (PostgreSQL table)"]
    s46["StudentStrengthWeakness (PostgreSQL table)"]
    s47["Ticket (PostgreSQL table)"]
    s48["TutorNote (PostgreSQL table)"]
    s49["VideoParticipant (PostgreSQL table)"]
    s50["AcademicProfile (PostgreSQL table)"]
    s51["AdminLoginLog (PostgreSQL table)"]
    s52["AssessmentRubric (PostgreSQL table)"]
    s53["ClassMembership (PostgreSQL table)"]
    s54["ClassScheduleRule (PostgreSQL table)"]
    s55["ContentUnit (PostgreSQL table)"]
    s56["HomeworkExercise (PostgreSQL table)"]
    s57["LessonPlan (PostgreSQL table)"]
    s58["Module (PostgreSQL table)"]
    s59["SLAConfig (PostgreSQL table)"]
  end
  a1 --> c1
  a10 --> c10
  a11 --> c11
  a12 --> c12
  a13 --> c13
  a18 --> c18
  a2 --> c2
  a20 --> c20
  a21 --> c21
  a22 --> c22
  a23 --> c23
  a24 --> c24
  a25 --> c25
  a26 --> c26
  a27 --> c27
  a28 --> c28
  a29 --> c29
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
  f11 --> a11
  f12 --> a12
  f13 --> a13
  f16 --> a1
  f16 --> a11
  f16 --> a12
  f16 --> a13
  f16 --> a18
  f16 --> a2
  f16 --> a22
  f16 --> a24
  f16 --> a27
  f16 --> a29
  f16 --> a31
  f16 --> a32
  f16 --> a33
  f16 --> a35
  f16 --> a36
  f16 --> a37
  f16 --> a38
  f16 --> a39
  f16 --> a4
  f16 --> a8
  f18 --> a18
  f2 --> a2
  f2 --> a25
  f2 --> a27
  f2 --> a32
  f22 --> a22
  f24 --> a24
  f25 --> a2
  f25 --> a25
  f26 --> a26
  f26 --> a29
  f27 --> a2
  f27 --> a27
  f27 --> a32
  f28 --> a28
  f29 --> a26
  f29 --> a29
  f29 --> a37
  f3 --> a2
  f3 --> a29
  f3 --> a7
  f31 --> a31
  f32 --> a2
  f32 --> a27
  f32 --> a32
  f33 --> a33
  f33 --> a37
  f35 --> a35
  f36 --> a36
  f37 --> a29
  f37 --> a33
  f37 --> a37
  f38 --> a38
  f39 --> a39
  f7 --> a7
  f8 --> a8
  f9 --> a9
  c1 --> s0
  c1 --> s1
  c1 --> s11
  c1 --> s13
  c1 --> s18
  c1 --> s2
  c1 --> s5
  c10 --> s0
  c10 --> s1
  c10 --> s28
  c10 --> s29
  c10 --> s3
  c10 --> s6
  c11 --> s0
  c11 --> s1
  c11 --> s2
  c11 --> s28
  c11 --> s29
  c11 --> s3
  c11 --> s6
  c12 --> s0
  c12 --> s11
  c13 --> s0
  c13 --> s1
  c13 --> s20
  c15 --> s32
  c15 --> s7
  c16 --> s0
  c16 --> s1
  c16 --> s10
  c16 --> s11
  c16 --> s12
  c16 --> s13
  c16 --> s14
  c16 --> s15
  c16 --> s16
  c16 --> s17
  c16 --> s19
  c16 --> s2
  c16 --> s20
  c16 --> s21
  c16 --> s22
  c16 --> s23
  c16 --> s24
  c16 --> s25
  c16 --> s26
  c16 --> s27
  c16 --> s28
  c16 --> s29
  c16 --> s3
  c16 --> s30
  c16 --> s31
  c16 --> s33
  c16 --> s34
  c16 --> s35
  c16 --> s36
  c16 --> s37
  c16 --> s39
  c16 --> s4
  c16 --> s40
  c16 --> s41
  c16 --> s42
  c16 --> s43
  c16 --> s45
  c16 --> s46
  c16 --> s47
  c16 --> s48
  c16 --> s49
  c16 --> s5
  c16 --> s50
  c16 --> s52
  c16 --> s7
  c16 --> s8
  c16 --> s9
  c18 --> s12
  c18 --> s15
  c18 --> s16
  c18 --> s17
  c18 --> s44
  c18 --> s5
  c18 --> s56
  c2 --> s0
  c2 --> s1
  c2 --> s11
  c2 --> s12
  c2 --> s13
  c2 --> s14
  c2 --> s15
  c2 --> s16
  c2 --> s17
  c2 --> s18
  c2 --> s2
  c2 --> s20
  c2 --> s22
  c2 --> s24
  c2 --> s25
  c2 --> s3
  c2 --> s31
  c2 --> s32
  c2 --> s34
  c2 --> s37
  c2 --> s4
  c2 --> s44
  c2 --> s5
  c2 --> s53
  c2 --> s54
  c2 --> s6
  c2 --> s7
  c2 --> s8
  c2 --> s9
  c20 --> s0
  c20 --> s1
  c20 --> s21
  c20 --> s23
  c20 --> s33
  c20 --> s35
  c20 --> s42
  c21 --> s0
  c21 --> s1
  c21 --> s2
  c21 --> s3
  c21 --> s40
  c21 --> s41
  c21 --> s6
  c22 --> s0
  c22 --> s21
  c22 --> s23
  c22 --> s35
  c22 --> s39
  c23 --> s0
  c23 --> s14
  c23 --> s43
  c24 --> s32
  c24 --> s57
  c24 --> s58
  c24 --> s7
  c25 --> s8
  c26 --> s0
  c26 --> s15
  c26 --> s9
  c27 --> s0
  c27 --> s1
  c27 --> s12
  c27 --> s16
  c27 --> s17
  c27 --> s19
  c27 --> s2
  c27 --> s22
  c27 --> s25
  c27 --> s3
  c27 --> s4
  c27 --> s5
  c27 --> s6
  c27 --> s8
  c28 --> s1
  c28 --> s18
  c28 --> s30
  c28 --> s5
  c29 --> s0
  c29 --> s1
  c29 --> s10
  c29 --> s18
  c29 --> s19
  c29 --> s26
  c29 --> s27
  c29 --> s3
  c29 --> s4
  c29 --> s6
  c29 --> s9
  c3 --> s1
  c3 --> s10
  c3 --> s14
  c3 --> s2
  c3 --> s30
  c3 --> s34
  c3 --> s51
  c3 --> s7
  c30 --> s0
  c30 --> s1
  c30 --> s11
  c30 --> s13
  c30 --> s2
  c30 --> s20
  c30 --> s24
  c30 --> s31
  c30 --> s49
  c30 --> s5
  c31 --> s0
  c31 --> s1
  c31 --> s3
  c31 --> s45
  c31 --> s6
  c32 --> s0
  c32 --> s1
  c32 --> s10
  c32 --> s18
  c32 --> s2
  c32 --> s25
  c32 --> s26
  c32 --> s27
  c32 --> s3
  c32 --> s4
  c32 --> s6
  c32 --> s8
  c32 --> s9
  c33 --> s0
  c33 --> s1
  c33 --> s46
  c33 --> s7
  c34 --> s0
  c34 --> s1
  c34 --> s16
  c34 --> s36
  c34 --> s38
  c34 --> s55
  c34 --> s7
  c35 --> s1
  c35 --> s11
  c35 --> s13
  c35 --> s17
  c35 --> s2
  c35 --> s21
  c35 --> s22
  c35 --> s23
  c35 --> s24
  c35 --> s33
  c35 --> s4
  c35 --> s5
  c35 --> s8
  c36 --> s0
  c36 --> s1
  c36 --> s47
  c36 --> s59
  c37 --> s0
  c37 --> s1
  c37 --> s12
  c37 --> s48
  c37 --> s5
  c38 --> s0
  c38 --> s1
  c38 --> s2
  c38 --> s3
  c38 --> s37
  c38 --> s6
  c39 --> s1
  c4 --> s4
  c5 --> s1
  c5 --> s14
  c5 --> s4
  c6 --> s10
  c6 --> s19
  c6 --> s4
  c6 --> s8
  c7 --> s0
  c7 --> s10
  c7 --> s15
  c7 --> s9
  c8 --> s0
  c8 --> s1
  c8 --> s36
  c8 --> s38
  c8 --> s7
  %% 11 more groups not drawn (--max-groups 40)
  %% 5 more stores not drawn
%% produced by repolens 0.3.0 caa2bc821d20 source 8cf541b77cd0 extras sqlglot,tree-sitter
```

