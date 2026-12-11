<!-- produced by repolens 0.3.0 caa2bc821d20 source 8cf541b77cd0 extras sqlglot,tree-sitter -->
# Data schema

The ER diagram shows only columns declared in scanned `CREATE TABLE`/`ALTER TABLE` DDL or a PostgreSQL Prisma schema, and relationships declared as foreign keys; MongoDB fields are not inferred. SQL files apply in path order, with `DROP TABLE`, `DROP COLUMN`, `RENAME` and `SET`/`DROP NOT NULL` applied; a dropped constraint is not, and `public.t` and `t` are separate tables.

```mermaid
erDiagram
  e0["AcademicProfile"] {
    text id PK
    double_precision chronologicalAge
    double_precision readingAge
    double_precision numeracyAge
    double_precision comprehensionIndex
    double_precision writingProficiency
    jsonb subjectLevels
    timestamp_3 createdAt
    timestamp_3 updatedAt
    text userId FK
    double_precision spellingAge
    jsonb masteryRules
  }
  e1["AcademicProfileLog"] {
    text id PK
    text studentId FK
    text courseId FK
    text subjectAssessmentId FK
    int previousLevel
    int newLevel
    profileupdatetype updateType
    text reason
    text updatedById FK
    timestamp_3 createdAt
  }
  e2["Achievement"] {
    text id PK
    text title
    text description
    text category
    double_precision value
    timestamp_3 earnedAt
    text profileId FK
  }
  e3["ActivityLog"] {
    text id PK
    text centreId FK
    text enrollmentId FK
    text studentId FK
    text activityType
    text activityId
    jsonb details
    timestamp_3 timestamp
    text clientEventId
  }
  e4["AdminLoginLog"] {
    text id PK
    text userId
    text userName
    text email
    role role
    text centreId
    text ipAddress
    text ipCountry
    text forwardedFor
    text userAgent
    text cfRay
    boolean success
    text failureReason
    timestamp_3 createdAt
  }
  e5["AgeAssessmentHistory"] {
    text id PK
    text studentId
    text placementId
    tuitionsubject subject
    text fromAgeId
    text toAgeId
    text changeType
    text reason
    double_precision testScore
    text changedById
    text centreId
    timestamp_3 createdAt
  }
  e6["AgeAssessmentLesson"] {
    text id PK
    text assessmentAgeId
    tuitionsubject subject
    int lessonNumber
    text title
    text description
    jsonb learningObjectives
    int difficultyScore
    int estimatedMinutes
    text curriculumCode
    text strandArea
    jsonb contentData
    boolean isActive
    timestamp_3 createdAt
    timestamp_3 updatedAt
    text centreId FK
    text skillStepId FK
  }
  e7["AgeLessonCompletion"] {
    text id PK
    text studentId
    text placementId
    text lessonId
    text status
    double_precision score
    double_precision maxScore
    double_precision percentageScore
    timestamp_3 startedAt
    timestamp_3 completedAt
    int timeSpentMinutes
    text feedback
    text gradedById
    timestamp_3 gradedAt
    text sessionId
    text centreId
    timestamp_3 createdAt
    timestamp_3 updatedAt
  }
  e8["AgePromotionAttempt"] {
    text id PK
    text studentId
    text placementId
    text promotionTestId
    jsonb answers
    double_precision score
    double_precision percentageScore
    promotionoutcome outcome
    text promotedToAgeId
    timestamp_3 startedAt
    timestamp_3 submittedAt
    timestamp_3 gradedAt
    text gradedById
    text feedback
    text centreId
    timestamp_3 createdAt
    timestamp_3 updatedAt
  }
  e9["AgePromotionTest"] {
    text id PK
    text assessmentAgeId
    tuitionsubject subject
    text title
    text description
    jsonb questions
    int totalMarks
    int passingScore
    int excellenceScore
    int timeLimit
    boolean isAutoGraded
    boolean isActive
    timestamp_3 createdAt
    timestamp_3 updatedAt
    text centreId FK
  }
  e10["ApprovalRequest"] {
    text id PK
    approvaltype type
    text requestedById FK
    text requestedByName
    approvalstatus status
    text approvedById FK
    text approvedByName
    timestamp_3 approvedAt
    text resourceType
    text resourceId
    jsonb metadata
    text comment
    text centreId FK
    timestamp_3 expiresAt
    timestamp_3 createdAt
    timestamp_3 updatedAt
  }
  e11["AssessmentAge"] {
    text id PK
    int ageYear
    int ageMonth
    text displayLabel
    text australianYear
    text description
    boolean isActive
    timestamp_3 createdAt
  }
  e12["AssessmentRubric"] {
    text id PK
    text courseId FK
    text gradeLevelId FK
    exercisetype exerciseType
    text name
    text description
    jsonb criteria
    int maxScore
    boolean isActive
    timestamp_3 createdAt
    timestamp_3 updatedAt
  }
  e13["AttendanceRecord"] {
    text id PK
    text sessionId FK
    text studentId FK
    attendancestatus status
    timestamp_3 markedAt
    text markedById FK
    text notes
    text centreId
    timestamp_3 createdAt
    timestamp_3 updatedAt
    attendancelocation location
    int lateMinutes
    parentnotice parentNotice
  }
  e14["AuditEvent"] {
    text id PK
    text userId
    text userName
    role userRole
    auditaction action
    text resourceType
    text resourceId
    jsonb beforeState
    jsonb afterState
    text centreId FK
    text ipAddress
    jsonb metadata
    timestamp_3 createdAt
  }
  e15["Award"] {
    text id PK
    text centreId FK
    text name
    text description
    awardtype awardType
    int xpCost
    int stockQuantity
    text imageUrl
    boolean isActive
    timestamp_3 createdAt
    timestamp_3 updatedAt
  }
  e16["AwardRedemption"] {
    text id PK
    text studentId FK
    text awardId FK
    int xpSpent
    redemptionstatus status
    timestamp_3 redeemedAt
    timestamp_3 fulfilledAt
    text notes
  }
  e17["BadgeAward"] {
    text id PK
    text userId FK
    text badgeId FK
    timestamp_3 awardedAt
  }
  e18["BadgeDefinition"] {
    text id PK
    text name
    text description
    badgecategory category
    badgetier tier
    text iconUrl
    int xpValue
    jsonb criteria
    boolean isActive
    timestamp_3 createdAt
    timestamp_3 updatedAt
  }
  e19["CatchUpPackage"] {
    text id PK
    text studentId FK
    text sessionId FK
    text attendanceId FK
    catchupstatus status
    timestamp_3 dueDate
    timestamp_3 slaDueAt
    timestamp_3 completedAt
    jsonb resources
    text notes
    text centreId
    timestamp_3 createdAt
    timestamp_3 updatedAt
  }
  e20["Center"] {
    text id PK
    text name
    text slug
    text description
    text region
    jsonb branding
    jsonb settings
    timestamp_3 createdAt
    timestamp_3 updatedAt
    text timezone
  }
  e21["ClassCohort"] {
    text id PK
    text name
    text subject
    subject subjectEnum
    text description
    timestamp_3 startDate
    timestamp_3 endDate
    int gradeMin
    int gradeMax
    boolean isActive
    int maxCapacity
    int currentEnrollment
    classstatus status
    text teacherId FK
    text centreId FK
    timestamp_3 createdAt
    timestamp_3 updatedAt
  }
  e22["ClassMembership"] {
    text id PK
    text classId FK
    text studentId FK
    membershipstatus status
    timestamp_3 joinedAt
    timestamp_3 leftAt
    text centreId
  }
  e23["ClassScheduleRule"] {
    text id PK
    text centreId
    text classId FK
    recurrencetype recurrence
    timestamp_3 startDate
    timestamp_3 endDate
    int daysOfWeek
    text startTime
    int durationMin
    text timezone
    boolean isActive
    timestamp_3 createdAt
    timestamp_3 updatedAt
  }
  e24["Content"] {
    text id PK
    text title
    contenttype type
    text url
    int duration
    int fileSize
    jsonb metadata
    timestamp_3 createdAt
    timestamp_3 updatedAt
    text lessonId FK
  }
  e25["ContentUnit"] {
    text id PK
    text courseId FK
    text gradeLevelId FK
    int sequenceOrder
    text title
    text description
    boolean isActive
    timestamp_3 createdAt
    timestamp_3 updatedAt
  }
  e26["Course"] {
    text id PK
    text title
    text slug
    text description
    text thumbnail
    coursestatus status
    timestamp_3 createdAt
    timestamp_3 updatedAt
    text centerId FK
    text teacherId FK
  }
  e27["Enquiry"] {
    text id PK
    enquirykind kind
    text name
    text email
    text phone
    int yearLevel
    text location
    text message
    timestamp_3 consentAt
    enquirystatus status
    text ipAddress
    timestamp_3 createdAt
    timestamp_3 updatedAt
  }
  e28["Enrollment"] {
    text id PK
    timestamp_3 enrolledAt
    timestamp_3 completedAt
    double_precision progress
    text userId FK
    text courseId FK
    text tutorId
  }
  e29["Exercise"] {
    text id PK
    text lessonId FK
    text unitId
    int sequenceOrder
    exercisetype exerciseType
    text title
    text instructions
    jsonb questions
    jsonb expectedAnswers
    int maxScore
    int timeLimit
    boolean isAutoGradable
    text difficulty
    boolean isActive
    timestamp_3 createdAt
    timestamp_3 updatedAt
    unknown ageLessonId FK
  }
  e30["ExerciseAttempt"] {
    text id PK
    text studentId FK
    text exerciseId FK
    text sessionEnrollmentId FK
    text homeworkAssignmentId FK
    jsonb answers
    double_precision score
    int maxScore
    attemptstatus status
    timestamp_3 startedAt
    timestamp_3 submittedAt
    boolean autoGraded
    int timeSpent
    jsonb questionTimes
    timestamp_3 createdAt
    timestamp_3 updatedAt
    jsonb firstTry
    jsonb itemSupport
  }
  e31["FeePlan"] {
    text id PK
    text name
    text description
    decimal_10_2 amount
    text currency
    billingfrequency frequency
    jsonb applicableCourses
    jsonb applicableClasses
    feeplanstatus status
    text centreId FK
    timestamp_3 createdAt
    timestamp_3 updatedAt
  }
  e32["GamificationProfile"] {
    text id PK
    int xp
    int level
    timestamp_3 lastActivityAt
    timestamp_3 createdAt
    timestamp_3 updatedAt
    int totalXP
    text userId FK
  }
  e33["GradeLevel"] {
    text id PK
    int level
    text label
  }
  e34["GroupGoal"] {
    text id PK
    text centreId FK
    text classId FK
    text title
    int target
    timestamp_3 weekStart
    text createdById FK
    timestamp_3 createdAt
  }
  e35["GuardianConsent"] {
    text id PK
    text centreId FK
    text studentId FK
    text guardianId FK
    consentkind kind
    boolean granted
    text policyVersion
    text recordedById FK
    timestamp_3 recordedAt
    timestamp_3 withdrawnAt
  }
  e36["HelpRequest"] {
    text id PK
    text studentId FK
    text sessionId FK
    text enrollmentId FK
    text exerciseId FK
    text message
    helprequestpriority priority
    helprequeststatus status
    timestamp_3 createdAt
    timestamp_3 acknowledgedAt
    timestamp_3 resolvedAt
    text resolvedById FK
    text responseText
    timestamp_3 slaDueAt
    text centreId FK
  }
  e37["HomeworkAssignment"] {
    text id PK
    text centreId
    text studentId FK
    text courseId FK
    text exerciseId FK
    text assignedById FK
    text sessionEnrollmentId FK
    timestamp_3 dueDate
    homeworkstatus status
    int totalMaxScore
    double_precision totalScore
    timestamp_3 startedAt
    timestamp_3 submittedAt
    timestamp_3 gradedAt
    text gradedById
    text feedback
    text notes
    timestamp_3 createdAt
    timestamp_3 updatedAt
  }
  e38["HomeworkExercise"] {
    text id PK
    text homeworkId FK
    text exerciseId FK
    int order
    boolean isCompleted
    double_precision score
    timestamp_3 createdAt
  }
  e39["Invitation"] {
    text id PK
    text userId FK
    text centreId FK
    text tokenHash
    timestamp_3 expiresAt
    timestamp_3 usedAt
    text createdById
    timestamp_3 createdAt
  }
  e40["Invoice"] {
    text id PK
    text invoiceNumber
    text studentAccountId FK
    text studentId
    text feePlanId FK
    timestamp_3 issueDate
    timestamp_3 dueDate
    timestamp_3 sentAt
    invoicestatus status
    decimal_10_2 subtotal
    decimal_10_2 tax
    decimal_10_2 total
    decimal_10_2 paidAmount
    decimal_10_2 balance
    text notes
    text centreId FK
    timestamp_3 createdAt
    timestamp_3 updatedAt
  }
  e41["InvoiceLine"] {
    text id PK
    text invoiceId FK
    text description
    int quantity
    decimal_10_2 unitPrice
    decimal_10_2 amount
    int order
    timestamp_3 createdAt
  }
  e42["Lesson"] {
    text id PK
    text title
    text description
    int order
    timestamp_3 createdAt
    timestamp_3 updatedAt
    text moduleId FK
    text unitId FK
  }
  e43["LessonPlan"] {
    text id PK
    text lessonId FK
    lessonplantype planType
    int estimatedDuration
    jsonb objectives
    text overview
    text warmUp
    text directInstruction
    text guidedPractice
    text independentPractice
    text assessment
    text homework
    text resources
    text teacherNotes
    jsonb mathExpressions
    timestamp_3 createdAt
    timestamp_3 updatedAt
  }
  e44["Module"] {
    text id PK
    text title
    text description
    int order
    timestamp_3 createdAt
    timestamp_3 updatedAt
    text courseId FK
  }
  e45["Notification"] {
    text id PK
    text type
    text title
    text message
    text link
    notificationpriority priority
    boolean read
    jsonb data
    text userId FK
    timestamp_3 createdAt
    timestamp_3 updatedAt
    timestamp_3 settledAt
  }
  e46["PaperWork"] {
    text id PK
    text centreId FK
    text enrollmentId FK
    text studentId FK
    text planItemId FK
    text exerciseId FK
    text storageKey
    text mimeType
    int sizeBytes
    text uploadedById FK
    double_precision score
    double_precision maxScore
    text feedback
    text markedById FK
    timestamp_3 markedAt
    timestamp_3 createdAt
  }
  e47["PasswordResetRequest"] {
    text id PK
    text userId
    text ipAddress
    timestamp_3 createdAt
  }
  e48["Payment"] {
    text id PK
    text invoiceId FK
    decimal_10_2 amount
    paymentmethod method
    timestamp_3 paymentDate
    text reference
    text notes
    text recordedById FK
    text centreId
    timestamp_3 createdAt
    timestamp_3 updatedAt
  }
  e49["PlatformSetting"] {
    text key PK
    jsonb value
    timestamp_3 updatedAt
  }
  e50["Progress"] {
    text id PK
    boolean completed
    timestamp_3 startedAt
    timestamp_3 completedAt
    int timeSpent
    text userId FK
    text lessonId FK
  }
  e51["Refund"] {
    text id PK
    text refundNumber
    text paymentId FK
    decimal_10_2 amount
    text reason
    refundstatus status
    text refundMethod
    timestamp_3 processedDate
    text processedReference
    text requestedById FK
    text approvedById FK
    timestamp_3 approvedAt
    text approvalRequestId FK
    text centreId
    timestamp_3 createdAt
    timestamp_3 updatedAt
    text rejectionReason
  }
  e52["SLAConfig"] {
    text id PK
    tickettype ticketType
    ticketpriority priority
    int responseTimeHours
    int resolutionTimeHours
    text centreId FK
    timestamp_3 createdAt
    timestamp_3 updatedAt
  }
  e53["Session"] {
    text id PK
    text title
    text description
    sessionprovider provider
    timestamp_3 startTime
    timestamp_3 endTime
    text timezone
    int duration
    sessionstatus status
    text recordingUrl
    jsonb metadata
    timestamp_3 createdAt
    timestamp_3 updatedAt
    sessionmode sessionMode
    text meetingLink
    text physicalLocation
    videoprovider videoProvider
    text videoRoomId
    text videoRoomUrl
    text tutorId FK
    text centreId FK
    text classId FK
    int maxStudents
  }
  e54["SessionOutcome"] {
    text id PK
    text centreId FK
    text enrollmentId FK
    text ageLessonId FK
    sessionoutcomekind outcome
    sessionoutcomekind suggested
    text reason
    text decidedById FK
    timestamp_3 decidedAt
  }
  e55["SessionPlanItem"] {
    text id PK
    text enrollmentId FK
    text centreId FK
    int order
    planitemkind kind
    text title
    int startMinute
    int plannedMinutes
    planitemstatus status
    text exerciseId FK
    text ageLessonId FK
    timestamp_3 startedAt
    timestamp_3 completedAt
    timestamp_3 createdAt
    timestamp_3 updatedAt
    text carriedFromId FK
  }
  e56["SessionPresenceLog"] {
    text id PK
    text centreId FK
    text sessionId FK
    text studentId FK
    text enrollmentId FK
    text event
    timestamp_3 timestamp
  }
  e57["SessionReport"] {
    text id PK
    text centreId FK
    text enrollmentId FK
    sessionreportstatus status
    jsonb body
    text familyNote
    text releasedById FK
    timestamp_3 releasedAt
    timestamp_3 createdAt
    timestamp_3 updatedAt
  }
  e58["SessionTemplate"] {
    text id PK
    text tutorId FK
    text centreId FK
    dayofweek dayOfWeek
    text startTime
    text endTime
    sessionmode sessionMode
    int maxCapacity
    text title
    text description
    boolean isActive
    timestamp_3 createdAt
    timestamp_3 updatedAt
  }
  e59["SkillCheckResult"] {
    text id PK
    text centreId FK
    text studentId FK
    skillcheckkind kind
    text code
    tuitionsubject subject
    int yearLevel
    jsonb answers
    int score
    int total
    int percent
    jsonb steps
    text gaps
    text recommendation
    text placementId
    text note
    text recordedById FK
    timestamp_3 createdAt
  }
  e60["SkillNode"] {
    text id PK
    tuitionsubject subject
    skillnodekind kind
    text code
    text title
    text description
    text parentId FK
    int sequenceOrder
    boolean isActive
    timestamp_3 createdAt
    timestamp_3 updatedAt
  }
  e61["SkillStep"] {
    text id PK
    text topicId FK
    tuitionsubject subject
    text code
    int yearLevel
    int sequenceOrder
    text title
    text goal
    text curriculumCodes
    text curriculumVersion
    boolean isActive
    timestamp_3 createdAt
    timestamp_3 updatedAt
  }
  e62["StartingPointCheck"] {
    text id PK
    text code
    tuitionsubject subject
    int yearLevel
    text form
    text title
    text instructions
    jsonb questions
    int totalMarks
    int timeLimit
    boolean isActive
    timestamp_3 createdAt
    timestamp_3 updatedAt
  }
  e63["StudentAccount"] {
    text id PK
    text studentId FK
    decimal_10_2 totalBilled
    decimal_10_2 totalPaid
    decimal_10_2 totalRefunded
    decimal_10_2 balance
    text centreId FK
    timestamp_3 createdAt
    timestamp_3 updatedAt
  }
  e64["StudentAgeAssessment"] {
    text id PK
    text studentId
    tuitionsubject subject
    text currentAgeId
    int currentLessonNumber
    int lessonsCompleted
    timestamp_3 placedAt
    text placedById
    text placementMethod
    text placementNotes
    text status
    boolean readyForPromotion
    text initialAgeId
    text centreId
    timestamp_3 createdAt
    timestamp_3 updatedAt
  }
  e65["StudentGoal"] {
    text id PK
    text studentId FK
    text goalText
    text category
    timestamp_3 targetDate
    boolean isAchieved
    timestamp_3 achievedAt
    timestamp_3 createdAt
    timestamp_3 updatedAt
  }
  e66["StudentSessionEnrollment"] {
    text id PK
    text sessionId FK
    text studentId FK
    text courseId FK
    text lessonId FK
    jsonb exerciseContent
    jsonb assessmentData
    boolean completed
    text notes
    text centreId FK
    timestamp_3 joinedAt
    timestamp_3 leftAt
    int activeMs
    timestamp_3 lastActiveAt
    timestamp_3 createdAt
    timestamp_3 updatedAt
    timestamp_3 endedAt
    text endedById FK
    text familyNote
    timestamp_3 wrapUpAt
    text wrapUpById FK
  }
  e67["StudentStrengthWeakness"] {
    text id PK
    text studentId FK
    text courseId FK
    text type
    text description
    text identifiedBy FK
    timestamp_3 createdAt
    timestamp_3 updatedAt
  }
  e68["SubjectAssessment"] {
    text id PK
    text studentId FK
    text courseId FK
    int assessedGradeLevel
    double_precision readingAge
    double_precision numeracyAge
    double_precision comprehensionLevel
    double_precision writingLevel
    timestamp_3 lastAssessedAt
    text assessedById FK
    text notes
    timestamp_3 createdAt
    timestamp_3 updatedAt
    double_precision spellingAge
  }
  e69["Ticket"] {
    text id PK
    text ticketNumber
    tickettype type
    ticketpriority priority
    ticketstatus status
    text subject
    text description
    text createdById FK
    text assignedToId FK
    text resolution
    timestamp_3 slaDueAt
    boolean isOverdue
    text centreId FK
    timestamp_3 createdAt
    timestamp_3 updatedAt
  }
  e70["TicketComment"] {
    text id PK
    text ticketId FK
    text userId FK
    text userName
    text text
    boolean isInternal
    boolean isSystem
    timestamp_3 createdAt
    timestamp_3 updatedAt
  }
  e71["TutorNote"] {
    text id PK
    text enrollmentId FK
    text studentId FK
    text courseId FK
    text tutorId FK
    text content
    notevisibility visibility
    timestamp_3 createdAt
    timestamp_3 updatedAt
  }
  e72["TutorStar"] {
    text id PK
    text centreId FK
    text studentId FK
    text tutorId FK
    text sessionId
    starreason reason
    text note
    timestamp_3 createdAt
  }
  e73["User"] {
    text id PK
    text email
    text name
    text password
    role role
    text avatar
    text bio
    text languagePreference
    jsonb accessibilitySettings
    jsonb specialNeeds
    timestamp_3 createdAt
    timestamp_3 updatedAt
    timestamp_3 dateOfBirth
    agetier ageTier
    themepreference themePreference
    text centerId FK
    text parentId FK
    timestamp_3 deactivatedAt
    int foundationYear
    text phone
    timestamp_3 passwordChangedAt
  }
  e74["VideoParticipant"] {
    text id PK
    text sessionId FK
    text userId FK
    text participantId
    timestamp_3 joinedAt
    timestamp_3 leftAt
    int durationMs
    boolean videoEnabled
    boolean audioEnabled
    boolean screenShareEnabled
  }
  e75["WorkMark"] {
    text id PK
    text centreId FK
    markkind kind
    text itemId
    text studentId
    text markerId FK
    jsonb rubric
    double_precision total
    double_precision maxTotal
    text feedback
    markstatus status
    boolean moderation
    timestamp_3 submittedAt
    timestamp_3 releasedAt
    timestamp_3 createdAt
    timestamp_3 updatedAt
  }
  e76["XPTransaction"] {
    text id PK
    text userId FK
    int amount
    xpsource source
    text sourceId
    text description
    timestamp_3 createdAt
  }
  e77["AcademicProfileLog_assessmentReviewId_fkey"] {
    %% columns not resolved
  }
  e78["AssessmentReview_assessorId_fkey"] {
    %% columns not resolved
  }
  e79["AssessmentReview_exerciseAttemptId_fkey"] {
    %% columns not resolved
  }
  e80["AssessmentReview_physicalWorkUploadId_fkey"] {
    %% columns not resolved
  }
  e81["AssessmentReview_rubricId_fkey"] {
    %% columns not resolved
  }
  e82["Badge_profileId_fkey"] {
    %% columns not resolved
  }
  e83["ChatMessage_recipientId_fkey"] {
    %% columns not resolved
  }
  e84["ChatMessage_senderId_fkey"] {
    %% columns not resolved
  }
  e85["ChatMessage_sessionId_fkey"] {
    %% columns not resolved
  }
  e86["ContentAssignment_courseId_fkey"] {
    %% columns not resolved
  }
  e87["ContentAssignment_exerciseId_fkey"] {
    %% columns not resolved
  }
  e88["ContentAssignment_sessionEnrollmentId_fkey"] {
    %% columns not resolved
  }
  e89["ContentAssignment_studentId_fkey"] {
    %% columns not resolved
  }
  e90["ContentAssignment_tutorId_fkey"] {
    %% columns not resolved
  }
  e91["FinancialTransaction_centerId_fkey"] {
    %% columns not resolved
  }
  e92["FinancialTransaction_userId_fkey"] {
    %% columns not resolved
  }
  e93["GroupGoal_createdById_fkey"] {
    %% columns not resolved
  }
  e94["LeaderboardOptIn_userId_fkey"] {
    %% columns not resolved
  }
  e95["PhysicalWorkUpload_exerciseId_fkey"] {
    %% columns not resolved
  }
  e96["PhysicalWorkUpload_sessionEnrollmentId_fkey"] {
    %% columns not resolved
  }
  e97["PhysicalWorkUpload_studentId_fkey"] {
    %% columns not resolved
  }
  e98["PhysicalWorkUpload_uploadedById_fkey"] {
    %% columns not resolved
  }
  e99["SessionAttendance_sessionId_fkey"] {
    %% columns not resolved
  }
  e100["SessionAttendance_userId_fkey"] {
    %% columns not resolved
  }
  e101["Streak_userId_fkey"] {
    %% columns not resolved
  }
  e102["StudentSessionActivity_enrollmentId_fkey"] {
    %% columns not resolved
  }
  e103["StudentSessionActivity_exerciseId_fkey"] {
    %% columns not resolved
  }
  e104["TicketAttachment_ticketId_fkey"] {
    %% columns not resolved
  }
  e105["TicketAttachment_uploadedById_fkey"] {
    %% columns not resolved
  }
  e106["TutorStar_tutorId_fkey"] {
    %% columns not resolved
  }
  e107["VideoRecording_centreId_fkey"] {
    %% columns not resolved
  }
  e108["VideoRecording_sessionId_fkey"] {
    %% columns not resolved
  }
  e109["WhiteboardState_centreId_fkey"] {
    %% columns not resolved
  }
  e110["WhiteboardState_sessionId_fkey"] {
    %% columns not resolved
  }
  e111["WhiteboardState_studentId_fkey"] {
    %% columns not resolved
  }
  e112["pg_constraint"] {
    %% columns not resolved
  }
  e69 }o--o| e73 : "foreign key"
  e69 }o--|| e20 : "foreign key"
  e17 }o--|| e73 : "foreign key"
  e17 }o--|| e18 : "foreign key"
  e19 }o--|| e13 : "foreign key"
  e19 }o--|| e53 : "foreign key"
  e19 }o--|| e73 : "foreign key"
  e57 }o--o| e73 : "foreign key"
  e57 }o--|| e20 : "foreign key"
  e57 }o--|| e66 : "foreign key"
  e1 }o--|| e73 : "foreign key"
  e1 }o--|| e68 : "foreign key"
  e1 }o--|| e26 : "foreign key"
  e48 }o--|| e73 : "foreign key"
  e48 }o--|| e40 : "foreign key"
  e23 }o--|| e21 : "foreign key"
  e35 }o--o| e73 : "foreign key"
  e35 }o--|| e20 : "foreign key"
  e34 }o--|| e21 : "foreign key"
  e34 }o--o| e73 : "foreign key"
  e34 }o--|| e20 : "foreign key"
  e4 }o--o| e73 : "foreign key"
  e4 }o--|| e20 : "foreign key"
  e54 }o--o| e6 : "foreign key"
  e54 }o--o| e73 : "foreign key"
  e54 }o--|| e20 : "foreign key"
  e54 }o--|| e66 : "foreign key"
  e67 }o--|| e73 : "foreign key"
  e67 }o--o| e26 : "foreign key"
  e25 }o--|| e33 : "foreign key"
  e25 }o--|| e26 : "foreign key"
  e44 }o--|| e26 : "foreign key"
  e8 }o--o| e11 : "foreign key"
  e8 }o--|| e9 : "foreign key"
  e8 }o--o| e73 : "foreign key"
  e8 }o--|| e20 : "foreign key"
  e8 }o--|| e64 : "foreign key"
  e12 }o--|| e33 : "foreign key"
  e12 }o--|| e26 : "foreign key"
  e42 }o--o| e25 : "foreign key"
  e42 }o--|| e44 : "foreign key"
  e32 }o--|| e73 : "foreign key"
  e76 }o--|| e73 : "foreign key"
  e51 }o--|| e48 : "foreign key"
  e51 }o--o| e10 : "foreign key"
  e51 }o--o| e73 : "foreign key"
  e75 }o--|| e73 : "foreign key"
  e75 }o--|| e20 : "foreign key"
  e41 }o--|| e40 : "foreign key"
  e39 }o--|| e73 : "foreign key"
  e39 }o--|| e20 : "foreign key"
  e70 }o--|| e69 : "foreign key"
  e70 }o--|| e73 : "foreign key"
  e13 }o--|| e53 : "foreign key"
  e13 }o--o| e73 : "foreign key"
  e29 }o--o| e42 : "foreign key"
  e29 }o--o| e6 : "foreign key"
  e56 }o--|| e53 : "foreign key"
  e56 }o--|| e73 : "foreign key"
  e56 }o--|| e20 : "foreign key"
  e56 }o--|| e66 : "foreign key"
  e3 }o--|| e73 : "foreign key"
  e3 }o--|| e20 : "foreign key"
  e3 }o--|| e66 : "foreign key"
  e36 }o--o| e29 : "foreign key"
  e36 }o--|| e53 : "foreign key"
  e36 }o--o| e73 : "foreign key"
  e36 }o--|| e20 : "foreign key"
  e36 }o--o| e66 : "foreign key"
  e65 }o--|| e73 : "foreign key"
  e37 }o--|| e29 : "foreign key"
  e37 }o--|| e73 : "foreign key"
  e37 }o--o| e66 : "foreign key"
  e37 }o--o| e26 : "foreign key"
  e52 }o--|| e20 : "foreign key"
  e55 }o--o| e29 : "foreign key"
  e55 }o--o| e55 : "foreign key"
  e55 }o--o| e6 : "foreign key"
  e55 }o--|| e20 : "foreign key"
  e55 }o--|| e66 : "foreign key"
  e9 }o--|| e11 : "foreign key"
  e9 }o--o| e20 : "foreign key"
  e14 }o--|| e20 : "foreign key"
  e21 }o--|| e73 : "foreign key"
  e21 }o--|| e20 : "foreign key"
  e59 }o--|| e73 : "foreign key"
  e59 }o--|| e20 : "foreign key"
  e10 }o--o| e73 : "foreign key"
  e10 }o--|| e20 : "foreign key"
  e50 }o--|| e42 : "foreign key"
  e50 }o--|| e73 : "foreign key"
  e15 }o--|| e20 : "foreign key"
  e6 }o--|| e11 : "foreign key"
  e6 }o--o| e20 : "foreign key"
  e6 }o--o| e61 : "foreign key"
  e53 }o--o| e21 : "foreign key"
  e53 }o--|| e73 : "foreign key"
  e53 }o--|| e20 : "foreign key"
  e38 }o--|| e29 : "foreign key"
  e38 }o--|| e37 : "foreign key"
  e43 }o--|| e42 : "foreign key"
  e16 }o--|| e15 : "foreign key"
  e16 }o--|| e73 : "foreign key"
  e73 }o--o| e73 : "foreign key"
  e73 }o--|| e20 : "foreign key"
  e46 }o--o| e29 : "foreign key"
  e46 }o--o| e55 : "foreign key"
  e46 }o--o| e73 : "foreign key"
  e46 }o--|| e20 : "foreign key"
  e46 }o--|| e66 : "foreign key"
  e2 }o--|| e32 : "foreign key"
  e24 }o--|| e42 : "foreign key"
  e45 }o--|| e73 : "foreign key"
  e30 }o--|| e29 : "foreign key"
  e30 }o--o| e37 : "foreign key"
  e30 }o--|| e73 : "foreign key"
  e30 }o--o| e66 : "foreign key"
  e0 }o--|| e73 : "foreign key"
  e68 }o--|| e73 : "foreign key"
  e68 }o--|| e26 : "foreign key"
  e66 }o--o| e42 : "foreign key"
  e66 }o--|| e53 : "foreign key"
  e66 }o--o| e73 : "foreign key"
  e66 }o--|| e20 : "foreign key"
  e66 }o--o| e26 : "foreign key"
  e61 }o--|| e60 : "foreign key"
  e71 }o--|| e73 : "foreign key"
  e71 }o--o| e66 : "foreign key"
  e71 }o--o| e26 : "foreign key"
  e5 }o--o| e11 : "foreign key"
  e5 }o--|| e73 : "foreign key"
  e5 }o--|| e20 : "foreign key"
  e5 }o--|| e64 : "foreign key"
  e26 }o--|| e73 : "foreign key"
  e26 }o--|| e20 : "foreign key"
  e72 }o--o| e73 : "foreign key"
  e72 }o--|| e20 : "foreign key"
  e60 }o--o| e60 : "foreign key"
  e22 }o--|| e21 : "foreign key"
  e22 }o--|| e73 : "foreign key"
  e7 }o--|| e6 : "foreign key"
  e7 }o--o| e53 : "foreign key"
  e7 }o--o| e73 : "foreign key"
  e7 }o--|| e20 : "foreign key"
  e7 }o--|| e64 : "foreign key"
  e64 }o--o| e11 : "foreign key"
  e64 }o--|| e73 : "foreign key"
  e64 }o--|| e20 : "foreign key"
  e28 }o--|| e73 : "foreign key"
  e28 }o--|| e26 : "foreign key"
  e40 }o--|| e20 : "foreign key"
  e40 }o--|| e63 : "foreign key"
  e40 }o--o| e31 : "foreign key"
  e58 }o--|| e73 : "foreign key"
  e58 }o--|| e20 : "foreign key"
  e63 }o--|| e73 : "foreign key"
  e63 }o--|| e20 : "foreign key"
  e31 }o--|| e20 : "foreign key"
  e74 }o--|| e53 : "foreign key"
  e74 }o--|| e73 : "foreign key"
%% produced by repolens 0.3.0 caa2bc821d20 source 8cf541b77cd0 extras sqlglot,tree-sitter
```

| Store | Kind | Columns | Declared in | Drawn |
|---|---|---|---|---|
| `AcademicProfile` | PostgreSQL table | 12 | prisma/migrations/20260412232000_baseline_existing_schema/migration.sql, prisma/migrations/20261201150000_spelling_age/migration.sql, prisma/migrations/20261209143000_academic_profile_mastery_rules/migration.sql | yes |
| `AcademicProfileLog` | PostgreSQL table | 10 | prisma/migrations/20260412232000_baseline_existing_schema/migration.sql, prisma/migrations/20261201060000_remove_legacy_level_exercises/migration.sql | yes |
| `Achievement` | PostgreSQL table | 7 | prisma/migrations/20260412232000_baseline_existing_schema/migration.sql | yes |
| `ActivityLog` | PostgreSQL table | 9 | prisma/migrations/20260412232000_baseline_existing_schema/migration.sql, prisma/migrations/20261201040000_work_record/migration.sql | yes |
| `AdminLoginLog` | PostgreSQL table | 14 | prisma/migrations/20260413011500_restore_assessment_and_admin_logs/migration.sql | yes |
| `AgeAssessmentHistory` | PostgreSQL table | 12 | prisma/migrations/20260413011500_restore_assessment_and_admin_logs/migration.sql | yes |
| `AgeAssessmentLesson` | PostgreSQL table | 17 | prisma/migrations/20260413011500_restore_assessment_and_admin_logs/migration.sql, prisma/migrations/20261201020000_centre_curriculum_timezone_decimal_amounts/migration.sql, prisma/migrations/20261201060000_remove_legacy_level_exercises/migration.sql, prisma/migrations/20261209150000_skill_map/migration.sql | yes |
| `AgeLessonCompletion` | PostgreSQL table | 18 | prisma/migrations/20260413011500_restore_assessment_and_admin_logs/migration.sql | yes |
| `AgePromotionAttempt` | PostgreSQL table | 17 | prisma/migrations/20260413011500_restore_assessment_and_admin_logs/migration.sql | yes |
| `AgePromotionTest` | PostgreSQL table | 15 | prisma/migrations/20260413011500_restore_assessment_and_admin_logs/migration.sql, prisma/migrations/20261201020000_centre_curriculum_timezone_decimal_amounts/migration.sql | yes |
| `ApprovalRequest` | PostgreSQL table | 16 | prisma/migrations/20260412232000_baseline_existing_schema/migration.sql | yes |
| `AssessmentAge` | PostgreSQL table | 8 | prisma/migrations/20260413011500_restore_assessment_and_admin_logs/migration.sql | yes |
| `AssessmentRubric` | PostgreSQL table | 11 | prisma/migrations/20260412232000_baseline_existing_schema/migration.sql | yes |
| `AttendanceRecord` | PostgreSQL table | 13 | prisma/migrations/20260412232000_baseline_existing_schema/migration.sql, prisma/migrations/20261209130000_attendance_location/migration.sql, prisma/migrations/20261209140000_attendance_parent_notice/migration.sql | yes |
| `AuditEvent` | PostgreSQL table | 13 | prisma/migrations/20260412232000_baseline_existing_schema/migration.sql | yes |
| `Award` | PostgreSQL table | 11 | prisma/migrations/20260412232000_baseline_existing_schema/migration.sql | yes |
| `AwardRedemption` | PostgreSQL table | 8 | prisma/migrations/20260412232000_baseline_existing_schema/migration.sql | yes |
| `BadgeAward` | PostgreSQL table | 4 | prisma/migrations/20260412232000_baseline_existing_schema/migration.sql | yes |
| `BadgeDefinition` | PostgreSQL table | 11 | prisma/migrations/20260412232000_baseline_existing_schema/migration.sql | yes |
| `CatchUpPackage` | PostgreSQL table | 13 | prisma/migrations/20260412232000_baseline_existing_schema/migration.sql | yes |
| `Center` | PostgreSQL table | 10 | prisma/migrations/20260412232000_baseline_existing_schema/migration.sql, prisma/migrations/20261201020000_centre_curriculum_timezone_decimal_amounts/migration.sql | yes |
| `ClassCohort` | PostgreSQL table | 17 | prisma/migrations/20260412232000_baseline_existing_schema/migration.sql, prisma/migrations/20261201030000_tutoring_group_size/migration.sql | yes |
| `ClassMembership` | PostgreSQL table | 7 | prisma/migrations/20260412232000_baseline_existing_schema/migration.sql | yes |
| `ClassScheduleRule` | PostgreSQL table | 13 | prisma/migrations/20260412232000_baseline_existing_schema/migration.sql | yes |
| `Content` | PostgreSQL table | 10 | prisma/migrations/20260412232000_baseline_existing_schema/migration.sql | yes |
| `ContentUnit` | PostgreSQL table | 9 | prisma/migrations/20260412232000_baseline_existing_schema/migration.sql | yes |
| `Course` | PostgreSQL table | 10 | prisma/migrations/20260412232000_baseline_existing_schema/migration.sql | yes |
| `Enquiry` | PostgreSQL table | 13 | prisma/migrations/20261213100000_enquiries/migration.sql | yes |
| `Enrollment` | PostgreSQL table | 7 | prisma/migrations/20260412232000_baseline_existing_schema/migration.sql | yes |
| `Exercise` | PostgreSQL table | 17 | prisma/migrations/20260412232000_baseline_existing_schema/migration.sql, prisma/migrations/20261201060000_remove_legacy_level_exercises/migration.sql | yes |
| `ExerciseAttempt` | PostgreSQL table | 18 | prisma/migrations/20260412232000_baseline_existing_schema/migration.sql, prisma/migrations/20261208170000_attempt_first_try/migration.sql, prisma/migrations/20261209160000_skill_checks/migration.sql | yes |
| `FeePlan` | PostgreSQL table | 12 | prisma/migrations/20260412232000_baseline_existing_schema/migration.sql, prisma/migrations/20261209120000_fee_plan_currency_aud/migration.sql | yes |
| `GamificationProfile` | PostgreSQL table | 8 | prisma/migrations/20260412232000_baseline_existing_schema/migration.sql, prisma/migrations/20261202090000_gamification_consolidate/migration.sql | yes |
| `GradeLevel` | PostgreSQL table | 3 | prisma/migrations/20260412232000_baseline_existing_schema/migration.sql | yes |
| `GroupGoal` | PostgreSQL table | 8 | prisma/migrations/20261202150000_rewards_mastery/migration.sql, prisma/migrations/20261202170000_rewards_keep_history/migration.sql | yes |
| `GuardianConsent` | PostgreSQL table | 10 | prisma/migrations/20261201120000_guardian_consent/migration.sql | yes |
| `HelpRequest` | PostgreSQL table | 15 | prisma/migrations/20260412232000_baseline_existing_schema/migration.sql | yes |
| `HomeworkAssignment` | PostgreSQL table | 19 | prisma/migrations/20260412232000_baseline_existing_schema/migration.sql, prisma/migrations/20261201060000_remove_legacy_level_exercises/migration.sql | yes |
| `HomeworkExercise` | PostgreSQL table | 7 | prisma/migrations/20260412232000_baseline_existing_schema/migration.sql | yes |
| `Invitation` | PostgreSQL table | 8 | prisma/migrations/20261211100000_invitations/migration.sql | yes |
| `Invoice` | PostgreSQL table | 18 | prisma/migrations/20260412232000_baseline_existing_schema/migration.sql | yes |
| `InvoiceLine` | PostgreSQL table | 8 | prisma/migrations/20260412232000_baseline_existing_schema/migration.sql | yes |
| `Lesson` | PostgreSQL table | 8 | prisma/migrations/20260412232000_baseline_existing_schema/migration.sql | yes |
| `LessonPlan` | PostgreSQL table | 17 | prisma/migrations/20260412233000_add_lesson_plans/migration.sql | yes |
| `Module` | PostgreSQL table | 7 | prisma/migrations/20260412232000_baseline_existing_schema/migration.sql | yes |
| `Notification` | PostgreSQL table | 12 | prisma/migrations/20260412232000_baseline_existing_schema/migration.sql, prisma/migrations/20261216090000_notification_settled_at/migration.sql | yes |
| `PaperWork` | PostgreSQL table | 16 | prisma/migrations/20261201090000_paper_work/migration.sql | yes |
| `PasswordResetRequest` | PostgreSQL table | 4 | prisma/migrations/20261214090000_forgot_password/migration.sql | yes |
| `Payment` | PostgreSQL table | 11 | prisma/migrations/20260412232000_baseline_existing_schema/migration.sql | yes |
| `PlatformSetting` | PostgreSQL table | 3 | prisma/migrations/20261208140000_session_wrap_up/migration.sql | yes |
| `Progress` | PostgreSQL table | 7 | prisma/migrations/20260412232000_baseline_existing_schema/migration.sql | yes |
| `Refund` | PostgreSQL table | 17 | prisma/migrations/20260412232000_baseline_existing_schema/migration.sql, prisma/migrations/20261212090000_refund_rejection_reason/migration.sql | yes |
| `SLAConfig` | PostgreSQL table | 8 | prisma/migrations/20260412232000_baseline_existing_schema/migration.sql | yes |
| `Session` | PostgreSQL table | 23 | prisma/migrations/20260412232000_baseline_existing_schema/migration.sql, prisma/migrations/20261201030000_tutoring_group_size/migration.sql, prisma/migrations/20261201060000_remove_legacy_level_exercises/migration.sql | yes |
| `SessionOutcome` | PostgreSQL table | 9 | prisma/migrations/20261208140000_session_wrap_up/migration.sql | yes |
| `SessionPlanItem` | PostgreSQL table | 16 | prisma/migrations/20261201050000_session_plan/migration.sql, prisma/migrations/20261208160000_plan_item_carry_over/migration.sql | yes |
| `SessionPresenceLog` | PostgreSQL table | 7 | prisma/migrations/20260412232000_baseline_existing_schema/migration.sql | yes |
| `SessionReport` | PostgreSQL table | 10 | prisma/migrations/20261208180000_session_report/migration.sql | yes |
| `SessionTemplate` | PostgreSQL table | 13 | prisma/migrations/20260412232000_baseline_existing_schema/migration.sql, prisma/migrations/20261201030000_tutoring_group_size/migration.sql | yes |
| `SkillCheckResult` | PostgreSQL table | 18 | prisma/migrations/20261209160000_skill_checks/migration.sql | yes |
| `SkillNode` | PostgreSQL table | 11 | prisma/migrations/20261209150000_skill_map/migration.sql | yes |
| `SkillStep` | PostgreSQL table | 13 | prisma/migrations/20261209150000_skill_map/migration.sql | yes |
| `StartingPointCheck` | PostgreSQL table | 13 | prisma/migrations/20261209150000_skill_map/migration.sql | yes |
| `StudentAccount` | PostgreSQL table | 9 | prisma/migrations/20260412232000_baseline_existing_schema/migration.sql | yes |
| `StudentAgeAssessment` | PostgreSQL table | 16 | prisma/migrations/20260413011500_restore_assessment_and_admin_logs/migration.sql | yes |
| `StudentGoal` | PostgreSQL table | 9 | prisma/migrations/20260412232000_baseline_existing_schema/migration.sql | yes |
| `StudentSessionEnrollment` | PostgreSQL table | 21 | prisma/migrations/20260412232000_baseline_existing_schema/migration.sql, prisma/migrations/20261208120000_enrollment_ended/migration.sql, prisma/migrations/20261208140000_session_wrap_up/migration.sql | yes |
| `StudentStrengthWeakness` | PostgreSQL table | 8 | prisma/migrations/20260412232000_baseline_existing_schema/migration.sql | yes |
| `SubjectAssessment` | PostgreSQL table | 14 | prisma/migrations/20260412232000_baseline_existing_schema/migration.sql, prisma/migrations/20261201150000_spelling_age/migration.sql | yes |
| `Ticket` | PostgreSQL table | 15 | prisma/migrations/20260412232000_baseline_existing_schema/migration.sql | yes |
| `TicketComment` | PostgreSQL table | 9 | prisma/migrations/20260412232000_baseline_existing_schema/migration.sql | yes |
| `TutorNote` | PostgreSQL table | 9 | prisma/migrations/20260412232000_baseline_existing_schema/migration.sql | yes |
| `TutorStar` | PostgreSQL table | 8 | prisma/migrations/20261202150000_rewards_mastery/migration.sql, prisma/migrations/20261202170000_rewards_keep_history/migration.sql | yes |
| `User` | PostgreSQL table | 21 | prisma/migrations/20260412232000_baseline_existing_schema/migration.sql, prisma/migrations/20261210100000_people_management/migration.sql, prisma/migrations/20261214090000_forgot_password/migration.sql | yes |
| `VideoParticipant` | PostgreSQL table | 10 | prisma/migrations/20260412232000_baseline_existing_schema/migration.sql | yes |
| `WorkMark` | PostgreSQL table | 16 | prisma/migrations/20261202120000_assessor_role/migration.sql | yes |
| `XPTransaction` | PostgreSQL table | 7 | prisma/migrations/20260412232000_baseline_existing_schema/migration.sql | yes |
| `AcademicProfileLog_assessmentReviewId_fkey` | PostgreSQL table | not resolved |  | yes |
| `AssessmentReview_assessorId_fkey` | PostgreSQL table | not resolved |  | yes |
| `AssessmentReview_exerciseAttemptId_fkey` | PostgreSQL table | not resolved |  | yes |
| `AssessmentReview_physicalWorkUploadId_fkey` | PostgreSQL table | not resolved |  | yes |
| `AssessmentReview_rubricId_fkey` | PostgreSQL table | not resolved |  | yes |
| `Badge_profileId_fkey` | PostgreSQL table | not resolved |  | yes |
| `ChatMessage_recipientId_fkey` | PostgreSQL table | not resolved |  | yes |
| `ChatMessage_senderId_fkey` | PostgreSQL table | not resolved |  | yes |
| `ChatMessage_sessionId_fkey` | PostgreSQL table | not resolved |  | yes |
| `ContentAssignment_courseId_fkey` | PostgreSQL table | not resolved |  | yes |
| `ContentAssignment_exerciseId_fkey` | PostgreSQL table | not resolved |  | yes |
| `ContentAssignment_sessionEnrollmentId_fkey` | PostgreSQL table | not resolved |  | yes |
| `ContentAssignment_studentId_fkey` | PostgreSQL table | not resolved |  | yes |
| `ContentAssignment_tutorId_fkey` | PostgreSQL table | not resolved |  | yes |
| `FinancialTransaction_centerId_fkey` | PostgreSQL table | not resolved |  | yes |
| `FinancialTransaction_userId_fkey` | PostgreSQL table | not resolved |  | yes |
| `GroupGoal_createdById_fkey` | PostgreSQL table | not resolved |  | yes |
| `LeaderboardOptIn_userId_fkey` | PostgreSQL table | not resolved |  | yes |
| `PhysicalWorkUpload_exerciseId_fkey` | PostgreSQL table | not resolved |  | yes |
| `PhysicalWorkUpload_sessionEnrollmentId_fkey` | PostgreSQL table | not resolved |  | yes |
| `PhysicalWorkUpload_studentId_fkey` | PostgreSQL table | not resolved |  | yes |
| `PhysicalWorkUpload_uploadedById_fkey` | PostgreSQL table | not resolved |  | yes |
| `SessionAttendance_sessionId_fkey` | PostgreSQL table | not resolved |  | yes |
| `SessionAttendance_userId_fkey` | PostgreSQL table | not resolved |  | yes |
| `Streak_userId_fkey` | PostgreSQL table | not resolved |  | yes |
| `StudentSessionActivity_enrollmentId_fkey` | PostgreSQL table | not resolved |  | yes |
| `StudentSessionActivity_exerciseId_fkey` | PostgreSQL table | not resolved |  | yes |
| `TicketAttachment_ticketId_fkey` | PostgreSQL table | not resolved |  | yes |
| `TicketAttachment_uploadedById_fkey` | PostgreSQL table | not resolved |  | yes |
| `TutorStar_tutorId_fkey` | PostgreSQL table | not resolved |  | yes |
| `VideoRecording_centreId_fkey` | PostgreSQL table | not resolved |  | yes |
| `VideoRecording_sessionId_fkey` | PostgreSQL table | not resolved |  | yes |
| `WhiteboardState_centreId_fkey` | PostgreSQL table | not resolved |  | yes |
| `WhiteboardState_sessionId_fkey` | PostgreSQL table | not resolved |  | yes |
| `WhiteboardState_studentId_fkey` | PostgreSQL table | not resolved |  | yes |
| `pg_constraint` | PostgreSQL table | not resolved |  | yes |

## Tables the scanned DDL removes

Named elsewhere in the source, but a later statement drops or renames them, so they are not drawn.

| Table | What happened |
|---|---|
| `AssessmentReview` | dropped in prisma/migrations/20261201060000_remove_legacy_level_exercises/migration.sql |
| `Badge` | dropped in prisma/migrations/20261202090000_gamification_consolidate/migration.sql |
| `ChatMessage` | dropped in prisma/migrations/20261201060000_remove_legacy_level_exercises/migration.sql |
| `ContentAssignment` | dropped in prisma/migrations/20261201060000_remove_legacy_level_exercises/migration.sql |
| `FinancialTransaction` | dropped in prisma/migrations/20261201060000_remove_legacy_level_exercises/migration.sql |
| `LeaderboardOptIn` | dropped in prisma/migrations/20261202090000_gamification_consolidate/migration.sql |
| `PhysicalWorkUpload` | dropped in prisma/migrations/20261201060000_remove_legacy_level_exercises/migration.sql |
| `SessionAttendance` | dropped in prisma/migrations/20261201060000_remove_legacy_level_exercises/migration.sql |
| `Streak` | dropped in prisma/migrations/20261202090000_gamification_consolidate/migration.sql |
| `StudentSessionActivity` | dropped in prisma/migrations/20261201050000_session_plan/migration.sql |
| `TicketAttachment` | dropped in prisma/migrations/20261201060000_remove_legacy_level_exercises/migration.sql |
| `VideoRecording` | dropped in prisma/migrations/20261201060000_remove_legacy_level_exercises/migration.sql |
| `WhiteboardState` | dropped in prisma/migrations/20261201060000_remove_legacy_level_exercises/migration.sql |
