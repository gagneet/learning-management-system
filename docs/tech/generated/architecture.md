<!-- produced by repolens 0.3.0 caa2bc821d20 source 8cf541b77cd0 extras sqlglot,tree-sitter -->
# Architecture

Feature groups are route areas named by their first path segment, not business features, and the edges are static evidence, not observed traffic.

10 smaller groups are not drawn; raise `--max-groups` to include them.

```mermaid
flowchart LR
  subgraph frontend["Pages and clients"]
    f0["about: 1 page, 1 file"]
    f1["absences: 0 pages, 1 file"]
    f2["academic: 0 pages, 17 files"]
    f3["admin: 11 pages, 11 files"]
    f7["assessment-levels: 0 pages, 1 file"]
    f8["assessments: 0 pages, 1 file"]
    f9["auth: 0 pages, 1 file"]
    f11["awards: 0 pages, 1 file"]
    f12["catchups: 0 pages, 2 files"]
    f13["consents: 0 pages, 1 file"]
    f14["contact: 1 page, 1 file"]
    f15["courses: 3 pages, 3 files"]
    f16["dashboard: 75 pages, 75 files"]
    f17["docs: 1 page, 1 file"]
    f18["exercises: 0 pages, 1 file"]
    f19["features: 2 pages, 2 files"]
    f22["gdpr: 1 page, 1 file"]
    f23["governance: 0 pages, 1 file"]
    f25["lesson-builder: 0 pages, 1 file"]
    f26["lesson-marking-queue: 0 pages, 1 file"]
    f27["lessons: 0 pages, 1 file"]
    f28["marking-queue: 0 pages, 1 file"]
    f29["notifications: 0 pages, 1 file"]
    f30["promotion-tests: 0 pages, 2 files"]
    f32["student-goals: 0 pages, 1 file"]
    f33["student-placements: 0 pages, 3 files"]
    f34["student-traits: 0 pages, 1 file"]
    f36["tickets: 0 pages, 1 file"]
    f37["tutor-notes: 0 pages, 2 files"]
    f38["tutor-stars: 0 pages, 1 file"]
    f39["users: 0 pages, 2 files"]
  end
  subgraph api["API"]
    a1["absences: 1 endpoint"]
    a2["academic: 42 endpoints"]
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
    a23["governance: 3 endpoints"]
    a24["group-goals: 1 endpoint"]
    a25["lesson-builder: 1 endpoint"]
    a26["lesson-marking-queue: 1 endpoint"]
    a27["lessons: 2 endpoints"]
    a28["marking-queue: 2 endpoints"]
    a29["notifications: 7 endpoints"]
    a30["promotion-tests: 6 endpoints"]
    a31["sessions: 5 endpoints"]
    a32["student-goals: 5 endpoints"]
    a33["student-placements: 7 endpoints"]
    a34["student-traits: 2 endpoints"]
    a35["students: 4 endpoints"]
    a36["tickets: 8 endpoints"]
    a37["tutor-notes: 5 endpoints"]
    a38["tutor-stars: 2 endpoints"]
    a39["users: 3 endpoints"]
  end
  subgraph code["Code"]
    c1["absences: 7 files"]
    c2["academic: 50 files"]
    c3["admin: 7 files"]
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
    c16["dashboard: 31 files"]
    c18["exercises: 10 files"]
    c20["finance: 11 files"]
    c21["gamification: 9 files"]
    c23["governance: 7 files"]
    c24["group-goals: 7 files"]
    c25["lesson-builder: 4 files"]
    c26["lesson-marking-queue: 4 files"]
    c27["lessons: 9 files"]
    c28["marking-queue: 19 files"]
    c29["notifications: 6 files"]
    c30["promotion-tests: 13 files"]
    c31["sessions: 11 files"]
    c32["student-goals: 7 files"]
    c33["student-placements: 16 files"]
    c34["student-traits: 4 files"]
    c35["students: 7 files"]
    c36["tickets: 7 files"]
    c37["tutor-notes: 7 files"]
    c38["tutor-stars: 11 files"]
    c39["users: 4 files"]
  end
  subgraph stores["Stores"]
    s0["AuditEvent (PostgreSQL table)"]
    s1["User (PostgreSQL table)"]
    s2["GamificationProfile (PostgreSQL table)"]
    s3["Center (PostgreSQL table)"]
    s4["XPTransaction (PostgreSQL table)"]
    s5["Course (PostgreSQL table)"]
    s6["StudentAgeAssessment (PostgreSQL table)"]
    s7["StudentSessionEnrollment (PostgreSQL table)"]
    s8["AgeAssessmentLesson (PostgreSQL table)"]
    s9["AssessmentAge (PostgreSQL table)"]
    s10["ActivityLog (PostgreSQL table)"]
    s11["AgeLessonCompletion (PostgreSQL table)"]
    s12["ClassCohort (PostgreSQL table)"]
    s13["Exercise (PostgreSQL table)"]
    s14["Notification (PostgreSQL table)"]
    s15["AgePromotionAttempt (PostgreSQL table)"]
    s16["CatchUpPackage (PostgreSQL table)"]
    s17["Enrollment (PostgreSQL table)"]
    s18["ExerciseAttempt (PostgreSQL table)"]
    s19["GuardianConsent (PostgreSQL table)"]
    s20["HomeworkAssignment (PostgreSQL table)"]
    s21["AgeAssessmentHistory (PostgreSQL table)"]
    s22["AgePromotionTest (PostgreSQL table)"]
    s23["AttendanceRecord (PostgreSQL table)"]
    s24["Award (PostgreSQL table)"]
    s25["AwardRedemption (PostgreSQL table)"]
    s26["Invoice (PostgreSQL table)"]
    s27["Lesson (PostgreSQL table)"]
    s28["PaperWork (PostgreSQL table)"]
    s29["Refund (PostgreSQL table)"]
    s30["Session (PostgreSQL table)"]
    s31["StudentAccount (PostgreSQL table)"]
    s32["SubjectAssessment (PostgreSQL table)"]
    s33["AcademicProfileLog (PostgreSQL table)"]
    s34["ApprovalRequest (PostgreSQL table)"]
    s35["BadgeAward (PostgreSQL table)"]
    s36["BadgeDefinition (PostgreSQL table)"]
    s37["FeePlan (PostgreSQL table)"]
    s38["GroupGoal (PostgreSQL table)"]
    s39["HelpRequest (PostgreSQL table)"]
    s40["Payment (PostgreSQL table)"]
    s41["SessionPlanItem (PostgreSQL table)"]
    s42["StudentGoal (PostgreSQL table)"]
    s43["StudentStrengthWeakness (PostgreSQL table)"]
    s44["Ticket (PostgreSQL table)"]
    s45["TutorNote (PostgreSQL table)"]
    s46["TutorStar (PostgreSQL table)"]
    s47["VideoParticipant (PostgreSQL table)"]
    s48["WorkMark (PostgreSQL table)"]
    s49["AcademicProfile (PostgreSQL table)"]
    s50["AdminLoginLog (PostgreSQL table)"]
    s51["AssessmentRubric (PostgreSQL table)"]
    s52["ClassMembership (PostgreSQL table)"]
    s53["ClassScheduleRule (PostgreSQL table)"]
    s54["ContentUnit (PostgreSQL table)"]
    s55["HomeworkExercise (PostgreSQL table)"]
    s56["LessonPlan (PostgreSQL table)"]
    s57["Module (PostgreSQL table)"]
    s58["SLAConfig (PostgreSQL table)"]
    s59["SessionPresenceLog (PostgreSQL table)"]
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
  f16 --> a23
  f16 --> a25
  f16 --> a28
  f16 --> a30
  f16 --> a32
  f16 --> a33
  f16 --> a34
  f16 --> a36
  f16 --> a37
  f16 --> a38
  f16 --> a39
  f16 --> a4
  f16 --> a8
  f18 --> a18
  f2 --> a2
  f2 --> a26
  f2 --> a33
  f23 --> a23
  f25 --> a25
  f26 --> a2
  f26 --> a26
  f27 --> a27
  f27 --> a30
  f28 --> a28
  f29 --> a29
  f3 --> a2
  f3 --> a30
  f3 --> a7
  f30 --> a27
  f30 --> a30
  f30 --> a37
  f32 --> a32
  f33 --> a2
  f33 --> a33
  f34 --> a34
  f34 --> a37
  f36 --> a36
  f37 --> a30
  f37 --> a34
  f37 --> a37
  f38 --> a38
  f39 --> a39
  f7 --> a7
  f8 --> a8
  f9 --> a9
  c1 --> s0
  c1 --> s1
  c1 --> s14
  c1 --> s16
  c1 --> s23
  c1 --> s3
  c1 --> s7
  c10 --> s0
  c10 --> s1
  c10 --> s2
  c10 --> s24
  c10 --> s25
  c10 --> s4
  c11 --> s0
  c11 --> s1
  c11 --> s2
  c11 --> s24
  c11 --> s25
  c11 --> s3
  c11 --> s4
  c12 --> s0
  c12 --> s16
  c13 --> s0
  c13 --> s1
  c13 --> s19
  c15 --> s27
  c15 --> s5
  c16 --> s0
  c16 --> s1
  c16 --> s10
  c16 --> s11
  c16 --> s12
  c16 --> s13
  c16 --> s15
  c16 --> s16
  c16 --> s17
  c16 --> s18
  c16 --> s19
  c16 --> s2
  c16 --> s20
  c16 --> s21
  c16 --> s22
  c16 --> s23
  c16 --> s24
  c16 --> s25
  c16 --> s26
  c16 --> s28
  c16 --> s29
  c16 --> s3
  c16 --> s30
  c16 --> s31
  c16 --> s32
  c16 --> s34
  c16 --> s35
  c16 --> s36
  c16 --> s37
  c16 --> s38
  c16 --> s39
  c16 --> s40
  c16 --> s42
  c16 --> s43
  c16 --> s44
  c16 --> s45
  c16 --> s46
  c16 --> s47
  c16 --> s48
  c16 --> s49
  c16 --> s5
  c16 --> s51
  c16 --> s6
  c16 --> s7
  c16 --> s8
  c16 --> s9
  c18 --> s10
  c18 --> s13
  c18 --> s18
  c18 --> s20
  c18 --> s41
  c18 --> s55
  c18 --> s7
  c2 --> s0
  c2 --> s1
  c2 --> s10
  c2 --> s12
  c2 --> s13
  c2 --> s14
  c2 --> s16
  c2 --> s17
  c2 --> s18
  c2 --> s19
  c2 --> s2
  c2 --> s20
  c2 --> s23
  c2 --> s27
  c2 --> s28
  c2 --> s3
  c2 --> s30
  c2 --> s39
  c2 --> s4
  c2 --> s41
  c2 --> s5
  c2 --> s52
  c2 --> s53
  c2 --> s59
  c2 --> s6
  c2 --> s7
  c2 --> s8
  c20 --> s0
  c20 --> s1
  c20 --> s26
  c20 --> s29
  c20 --> s31
  c20 --> s37
  c20 --> s40
  c21 --> s0
  c21 --> s1
  c21 --> s2
  c21 --> s3
  c21 --> s35
  c21 --> s36
  c21 --> s4
  c23 --> s0
  c23 --> s26
  c23 --> s29
  c23 --> s31
  c23 --> s34
  c24 --> s0
  c24 --> s12
  c24 --> s38
  c25 --> s27
  c25 --> s5
  c25 --> s56
  c25 --> s57
  c26 --> s11
  c27 --> s0
  c27 --> s13
  c27 --> s8
  c28 --> s0
  c28 --> s1
  c28 --> s10
  c28 --> s11
  c28 --> s15
  c28 --> s2
  c28 --> s20
  c28 --> s28
  c28 --> s3
  c28 --> s4
  c28 --> s48
  c28 --> s6
  c28 --> s7
  c29 --> s1
  c29 --> s14
  c29 --> s17
  c29 --> s7
  c3 --> s1
  c3 --> s12
  c3 --> s17
  c3 --> s3
  c3 --> s5
  c3 --> s50
  c3 --> s9
  c30 --> s0
  c30 --> s1
  c30 --> s14
  c30 --> s15
  c30 --> s2
  c30 --> s21
  c30 --> s22
  c30 --> s4
  c30 --> s6
  c30 --> s8
  c30 --> s9
  c31 --> s0
  c31 --> s1
  c31 --> s19
  c31 --> s30
  c31 --> s47
  c32 --> s0
  c32 --> s1
  c32 --> s2
  c32 --> s4
  c32 --> s42
  c33 --> s0
  c33 --> s1
  c33 --> s11
  c33 --> s14
  c33 --> s2
  c33 --> s21
  c33 --> s22
  c33 --> s3
  c33 --> s4
  c33 --> s6
  c33 --> s8
  c33 --> s9
  c34 --> s0
  c34 --> s1
  c34 --> s43
  c34 --> s5
  c35 --> s0
  c35 --> s1
  c35 --> s18
  c35 --> s32
  c35 --> s33
  c35 --> s5
  c35 --> s54
  c36 --> s0
  c36 --> s1
  c36 --> s44
  c36 --> s58
  c37 --> s0
  c37 --> s1
  c37 --> s10
  c37 --> s45
  c37 --> s7
  c38 --> s0
  c38 --> s1
  c38 --> s2
  c38 --> s3
  c38 --> s4
  c38 --> s46
  c39 --> s1
  c4 --> s6
  c5 --> s1
  c5 --> s12
  c5 --> s6
  c6 --> s11
  c6 --> s15
  c6 --> s6
  c6 --> s9
  c7 --> s0
  c7 --> s13
  c7 --> s8
  c7 --> s9
  c8 --> s0
  c8 --> s1
  c8 --> s32
  c8 --> s33
  c8 --> s5
  %% 10 more groups not drawn (--max-groups 40)
  %% 2 more stores not drawn
%% produced by repolens 0.3.0 caa2bc821d20 source 8cf541b77cd0 extras sqlglot,tree-sitter
```

