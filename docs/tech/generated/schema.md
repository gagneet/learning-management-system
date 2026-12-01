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
    text assessmentReviewId FK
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
    text exerciseIds
    jsonb contentData
    boolean isActive
    timestamp_3 createdAt
    timestamp_3 updatedAt
    text centreId FK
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
  e12["AssessmentReview"] {
    text id PK
    text assessorId FK
    text exerciseAttemptId FK
    text physicalWorkUploadId FK
    text rubricId FK
    jsonb criteriaScores
    double_precision overallScore
    double_precision maxScore
    text feedback
    assessmentstatus status
    timestamp_3 reviewedAt
    timestamp_3 createdAt
    timestamp_3 updatedAt
  }
  e13["AssessmentRubric"] {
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
  e14["AttendanceRecord"] {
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
  }
  e15["AuditEvent"] {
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
  e16["Award"] {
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
  e17["AwardRedemption"] {
    text id PK
    text studentId FK
    text awardId FK
    int xpSpent
    redemptionstatus status
    timestamp_3 redeemedAt
    timestamp_3 fulfilledAt
    text notes
  }
  e18["Badge"] {
    text id PK
    text name
    text description
    badgetype type
    text iconUrl
    timestamp_3 earnedAt
    text profileId FK
  }
  e19["BadgeAward"] {
    text id PK
    text userId FK
    text badgeId FK
    timestamp_3 awardedAt
  }
  e20["BadgeDefinition"] {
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
  e21["CatchUpPackage"] {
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
  e22["Center"] {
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
  e23["ChatMessage"] {
    text id PK
    text sessionId FK
    text senderId FK
    text recipientId FK
    chatmessagetype messageType
    text content
    text attachmentUrls
    boolean isRead
    timestamp_3 createdAt
  }
  e24["ClassCohort"] {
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
  e25["ClassMembership"] {
    text id PK
    text classId FK
    text studentId FK
    membershipstatus status
    timestamp_3 joinedAt
    timestamp_3 leftAt
    text centreId
  }
  e26["ClassScheduleRule"] {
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
  e27["Content"] {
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
  e28["ContentAssignment"] {
    text id PK
    text tutorId FK
    text studentId FK
    text courseId FK
    text sessionEnrollmentId FK
    text exerciseId FK
    boolean overridesAutoSequence
    text reason
    boolean isActive
    timestamp_3 assignedAt
  }
  e29["ContentUnit"] {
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
  e30["Course"] {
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
  e31["Enrollment"] {
    text id PK
    timestamp_3 enrolledAt
    timestamp_3 completedAt
    double_precision progress
    text userId FK
    text courseId FK
    text tutorId
  }
  e32["Exercise"] {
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
  }
  e33["ExerciseAttempt"] {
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
  }
  e34["FeePlan"] {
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
  e35["FinancialTransaction"] {
    text id PK
    double_precision amount
    transactiontype type
    text description
    text status
    jsonb metadata
    timestamp_3 createdAt
    timestamp_3 updatedAt
    text userId FK
    text centerId FK
  }
  e36["GamificationProfile"] {
    text id PK
    int xp
    int level
    int streak
    timestamp_3 lastActivityAt
    timestamp_3 createdAt
    timestamp_3 updatedAt
    int totalXP
    int nextLevelXP
    text userId FK
  }
  e37["GradeLevel"] {
    text id PK
    int level
    text label
  }
  e38["HelpRequest"] {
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
  e39["HomeworkAssignment"] {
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
  e40["HomeworkExercise"] {
    text id PK
    text homeworkId FK
    text exerciseId FK
    int order
    boolean isCompleted
    double_precision score
    timestamp_3 createdAt
  }
  e41["Invoice"] {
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
  e42["InvoiceLine"] {
    text id PK
    text invoiceId FK
    text description
    int quantity
    decimal_10_2 unitPrice
    decimal_10_2 amount
    int order
    timestamp_3 createdAt
  }
  e43["LeaderboardOptIn"] {
    text id PK
    text userId FK
    boolean enabled
    text scope
    timestamp_3 createdAt
    timestamp_3 updatedAt
  }
  e44["Lesson"] {
    text id PK
    text title
    text description
    int order
    timestamp_3 createdAt
    timestamp_3 updatedAt
    text moduleId FK
    text unitId FK
  }
  e45["LessonPlan"] {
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
  e46["Module"] {
    text id PK
    text title
    text description
    int order
    timestamp_3 createdAt
    timestamp_3 updatedAt
    text courseId FK
  }
  e47["Notification"] {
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
  e49["PhysicalWorkUpload"] {
    text id PK
    text studentId FK
    text exerciseId FK
    text sessionEnrollmentId FK
    text imageUrls
    text qrCodeIdentifier
    jsonb annotations
    text uploadedById FK
    text notes
    timestamp_3 createdAt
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
    text providerMeetingId
    text joinUrl
    timestamp_3 startTime
    timestamp_3 endTime
    text timezone
    int duration
    sessionstatus status
    text recordingUrl
    text transcriptUrl
    jsonb metadata
    timestamp_3 createdAt
    timestamp_3 updatedAt
    sessionmode sessionMode
    text meetingLink
    text physicalLocation
    videoprovider videoProvider
    text videoRoomId
    text videoRoomUrl
    timestamp_3 recordingStartedAt
    text tutorId FK
    text centreId FK
    text classId FK
    int maxStudents
  }
  e54["SessionAttendance"] {
    text id PK
    timestamp_3 joinedAt
    timestamp_3 leftAt
    boolean attended
    text sessionId FK
    text userId FK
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
  e57["SessionTemplate"] {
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
  e58["Streak"] {
    text id PK
    text userId FK
    streaktype type
    int currentStreak
    int longestStreak
    timestamp_3 lastActivityAt
    int freezesAvailable
    timestamp_3 createdAt
    timestamp_3 updatedAt
  }
  e59["StudentAccount"] {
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
  e60["StudentAgeAssessment"] {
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
  e61["StudentGoal"] {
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
  e62["StudentSessionEnrollment"] {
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
  }
  e63["StudentStrengthWeakness"] {
    text id PK
    text studentId FK
    text courseId FK
    text type
    text description
    text identifiedBy FK
    timestamp_3 createdAt
    timestamp_3 updatedAt
  }
  e64["SubjectAssessment"] {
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
  }
  e65["Ticket"] {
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
  e66["TicketAttachment"] {
    text id PK
    text ticketId FK
    text filename
    text url
    text mimeType
    int size
    text uploadedById FK
    timestamp_3 createdAt
  }
  e67["TicketComment"] {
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
  e68["TutorNote"] {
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
  e69["User"] {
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
  }
  e70["VideoParticipant"] {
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
  e71["VideoRecording"] {
    text id PK
    text sessionId FK
    text recordingId
    timestamp_3 startedAt
    timestamp_3 endedAt
    int durationMs
    text downloadUrl
    text streamUrl
    text transcriptionUrl
    recordingstatus status
    text centreId FK
  }
  e72["WhiteboardState"] {
    text id PK
    text centreId FK
    text sessionId FK
    text studentId FK
    text exerciseId
    jsonb stateJson
    timestamp_3 createdAt
    timestamp_3 updatedAt
  }
  e73["XPTransaction"] {
    text id PK
    text userId FK
    int amount
    xpsource source
    text sourceId
    text description
    timestamp_3 createdAt
  }
  e74["StudentSessionActivity_enrollmentId_fkey"] {
    %% columns not resolved
  }
  e75["StudentSessionActivity_exerciseId_fkey"] {
    %% columns not resolved
  }
  e76["pg_constraint"] {
    %% columns not resolved
  }
  e65 }o--o| e69 : "foreign key"
  e65 }o--|| e22 : "foreign key"
  e19 }o--|| e69 : "foreign key"
  e19 }o--|| e20 : "foreign key"
  e21 }o--|| e14 : "foreign key"
  e21 }o--|| e53 : "foreign key"
  e21 }o--|| e69 : "foreign key"
  e1 }o--o| e12 : "foreign key"
  e1 }o--|| e69 : "foreign key"
  e1 }o--|| e64 : "foreign key"
  e1 }o--|| e30 : "foreign key"
  e48 }o--|| e69 : "foreign key"
  e48 }o--|| e41 : "foreign key"
  e43 }o--|| e69 : "foreign key"
  e26 }o--|| e24 : "foreign key"
  e4 }o--o| e69 : "foreign key"
  e4 }o--|| e22 : "foreign key"
  e71 }o--|| e53 : "foreign key"
  e71 }o--|| e22 : "foreign key"
  e49 }o--o| e32 : "foreign key"
  e49 }o--|| e69 : "foreign key"
  e49 }o--o| e62 : "foreign key"
  e63 }o--|| e69 : "foreign key"
  e63 }o--o| e30 : "foreign key"
  e29 }o--|| e37 : "foreign key"
  e29 }o--|| e30 : "foreign key"
  e46 }o--|| e30 : "foreign key"
  e8 }o--o| e11 : "foreign key"
  e8 }o--|| e9 : "foreign key"
  e8 }o--o| e69 : "foreign key"
  e8 }o--|| e22 : "foreign key"
  e8 }o--|| e60 : "foreign key"
  e13 }o--|| e37 : "foreign key"
  e13 }o--|| e30 : "foreign key"
  e44 }o--o| e29 : "foreign key"
  e44 }o--|| e46 : "foreign key"
  e36 }o--|| e69 : "foreign key"
  e73 }o--|| e69 : "foreign key"
  e51 }o--|| e48 : "foreign key"
  e51 }o--o| e10 : "foreign key"
  e51 }o--o| e69 : "foreign key"
  e42 }o--|| e41 : "foreign key"
  e67 }o--|| e65 : "foreign key"
  e67 }o--|| e69 : "foreign key"
  e14 }o--|| e53 : "foreign key"
  e14 }o--o| e69 : "foreign key"
  e32 }o--|| e44 : "foreign key"
  e56 }o--|| e53 : "foreign key"
  e56 }o--|| e69 : "foreign key"
  e56 }o--|| e22 : "foreign key"
  e56 }o--|| e62 : "foreign key"
  e3 }o--|| e69 : "foreign key"
  e3 }o--|| e22 : "foreign key"
  e3 }o--|| e62 : "foreign key"
  e38 }o--o| e32 : "foreign key"
  e38 }o--|| e53 : "foreign key"
  e38 }o--o| e69 : "foreign key"
  e38 }o--|| e22 : "foreign key"
  e38 }o--o| e62 : "foreign key"
  e61 }o--|| e69 : "foreign key"
  e23 }o--|| e53 : "foreign key"
  e23 }o--o| e69 : "foreign key"
  e58 }o--|| e69 : "foreign key"
  e39 }o--|| e32 : "foreign key"
  e39 }o--|| e69 : "foreign key"
  e39 }o--o| e62 : "foreign key"
  e39 }o--|| e30 : "foreign key"
  e52 }o--|| e22 : "foreign key"
  e55 }o--o| e32 : "foreign key"
  e55 }o--o| e6 : "foreign key"
  e55 }o--|| e22 : "foreign key"
  e55 }o--|| e62 : "foreign key"
  e9 }o--|| e11 : "foreign key"
  e9 }o--o| e22 : "foreign key"
  e15 }o--|| e22 : "foreign key"
  e24 }o--|| e69 : "foreign key"
  e24 }o--|| e22 : "foreign key"
  e10 }o--o| e69 : "foreign key"
  e10 }o--|| e22 : "foreign key"
  e50 }o--|| e44 : "foreign key"
  e50 }o--|| e69 : "foreign key"
  e16 }o--|| e22 : "foreign key"
  e6 }o--|| e11 : "foreign key"
  e6 }o--o| e22 : "foreign key"
  e18 }o--|| e36 : "foreign key"
  e53 }o--o| e24 : "foreign key"
  e53 }o--|| e69 : "foreign key"
  e53 }o--|| e22 : "foreign key"
  e40 }o--|| e32 : "foreign key"
  e40 }o--|| e39 : "foreign key"
  e12 }o--o| e49 : "foreign key"
  e12 }o--o| e13 : "foreign key"
  e12 }o--|| e69 : "foreign key"
  e12 }o--o| e33 : "foreign key"
  e45 }o--|| e44 : "foreign key"
  e17 }o--|| e16 : "foreign key"
  e17 }o--|| e69 : "foreign key"
  e35 }o--|| e69 : "foreign key"
  e35 }o--|| e22 : "foreign key"
  e69 }o--o| e69 : "foreign key"
  e69 }o--|| e22 : "foreign key"
  e2 }o--|| e36 : "foreign key"
  e27 }o--|| e44 : "foreign key"
  e47 }o--|| e69 : "foreign key"
  e33 }o--|| e32 : "foreign key"
  e33 }o--o| e39 : "foreign key"
  e33 }o--|| e69 : "foreign key"
  e33 }o--o| e62 : "foreign key"
  e28 }o--o| e32 : "foreign key"
  e28 }o--|| e69 : "foreign key"
  e28 }o--o| e62 : "foreign key"
  e28 }o--|| e30 : "foreign key"
  e66 }o--|| e65 : "foreign key"
  e66 }o--|| e69 : "foreign key"
  e0 }o--|| e69 : "foreign key"
  e64 }o--|| e69 : "foreign key"
  e64 }o--|| e30 : "foreign key"
  e62 }o--o| e44 : "foreign key"
  e62 }o--|| e53 : "foreign key"
  e62 }o--|| e69 : "foreign key"
  e62 }o--|| e22 : "foreign key"
  e62 }o--o| e30 : "foreign key"
  e54 }o--|| e53 : "foreign key"
  e54 }o--|| e69 : "foreign key"
  e68 }o--|| e69 : "foreign key"
  e68 }o--o| e62 : "foreign key"
  e68 }o--o| e30 : "foreign key"
  e5 }o--o| e11 : "foreign key"
  e5 }o--|| e69 : "foreign key"
  e5 }o--|| e22 : "foreign key"
  e5 }o--|| e60 : "foreign key"
  e72 }o--|| e53 : "foreign key"
  e72 }o--|| e69 : "foreign key"
  e72 }o--|| e22 : "foreign key"
  e30 }o--|| e69 : "foreign key"
  e30 }o--|| e22 : "foreign key"
  e25 }o--|| e24 : "foreign key"
  e25 }o--|| e69 : "foreign key"
  e7 }o--|| e6 : "foreign key"
  e7 }o--o| e53 : "foreign key"
  e7 }o--o| e69 : "foreign key"
  e7 }o--|| e22 : "foreign key"
  e7 }o--|| e60 : "foreign key"
  e60 }o--o| e11 : "foreign key"
  e60 }o--|| e69 : "foreign key"
  e60 }o--|| e22 : "foreign key"
  e31 }o--|| e69 : "foreign key"
  e31 }o--|| e30 : "foreign key"
  e41 }o--|| e22 : "foreign key"
  e41 }o--|| e59 : "foreign key"
  e41 }o--o| e34 : "foreign key"
  e57 }o--|| e69 : "foreign key"
  e57 }o--|| e22 : "foreign key"
  e59 }o--|| e69 : "foreign key"
  e59 }o--|| e22 : "foreign key"
  e34 }o--|| e22 : "foreign key"
  e70 }o--|| e53 : "foreign key"
  e70 }o--|| e69 : "foreign key"
%% produced by repolens 0.3.0 caa2bc821d20 source 8cf541b77cd0 extras sqlglot,tree-sitter
```

| Store | Kind | Columns | Declared in | Drawn |
|---|---|---|---|---|
| `AcademicProfile` | PostgreSQL table | 10 | prisma/migrations/20260412232000_baseline_existing_schema/migration.sql | yes |
| `AcademicProfileLog` | PostgreSQL table | 11 | prisma/migrations/20260412232000_baseline_existing_schema/migration.sql | yes |
| `Achievement` | PostgreSQL table | 7 | prisma/migrations/20260412232000_baseline_existing_schema/migration.sql | yes |
| `ActivityLog` | PostgreSQL table | 9 | prisma/migrations/20260412232000_baseline_existing_schema/migration.sql, prisma/migrations/20261201040000_work_record/migration.sql | yes |
| `AdminLoginLog` | PostgreSQL table | 14 | prisma/migrations/20260413011500_restore_assessment_and_admin_logs/migration.sql | yes |
| `AgeAssessmentHistory` | PostgreSQL table | 12 | prisma/migrations/20260413011500_restore_assessment_and_admin_logs/migration.sql | yes |
| `AgeAssessmentLesson` | PostgreSQL table | 17 | prisma/migrations/20260413011500_restore_assessment_and_admin_logs/migration.sql, prisma/migrations/20261201020000_centre_curriculum_timezone_decimal_amounts/migration.sql | yes |
| `AgeLessonCompletion` | PostgreSQL table | 18 | prisma/migrations/20260413011500_restore_assessment_and_admin_logs/migration.sql | yes |
| `AgePromotionAttempt` | PostgreSQL table | 17 | prisma/migrations/20260413011500_restore_assessment_and_admin_logs/migration.sql | yes |
| `AgePromotionTest` | PostgreSQL table | 15 | prisma/migrations/20260413011500_restore_assessment_and_admin_logs/migration.sql, prisma/migrations/20261201020000_centre_curriculum_timezone_decimal_amounts/migration.sql | yes |
| `ApprovalRequest` | PostgreSQL table | 16 | prisma/migrations/20260412232000_baseline_existing_schema/migration.sql | yes |
| `AssessmentAge` | PostgreSQL table | 8 | prisma/migrations/20260413011500_restore_assessment_and_admin_logs/migration.sql | yes |
| `AssessmentReview` | PostgreSQL table | 13 | prisma/migrations/20260412232000_baseline_existing_schema/migration.sql | yes |
| `AssessmentRubric` | PostgreSQL table | 11 | prisma/migrations/20260412232000_baseline_existing_schema/migration.sql | yes |
| `AttendanceRecord` | PostgreSQL table | 10 | prisma/migrations/20260412232000_baseline_existing_schema/migration.sql | yes |
| `AuditEvent` | PostgreSQL table | 13 | prisma/migrations/20260412232000_baseline_existing_schema/migration.sql | yes |
| `Award` | PostgreSQL table | 11 | prisma/migrations/20260412232000_baseline_existing_schema/migration.sql | yes |
| `AwardRedemption` | PostgreSQL table | 8 | prisma/migrations/20260412232000_baseline_existing_schema/migration.sql | yes |
| `Badge` | PostgreSQL table | 7 | prisma/migrations/20260412232000_baseline_existing_schema/migration.sql | yes |
| `BadgeAward` | PostgreSQL table | 4 | prisma/migrations/20260412232000_baseline_existing_schema/migration.sql | yes |
| `BadgeDefinition` | PostgreSQL table | 11 | prisma/migrations/20260412232000_baseline_existing_schema/migration.sql | yes |
| `CatchUpPackage` | PostgreSQL table | 13 | prisma/migrations/20260412232000_baseline_existing_schema/migration.sql | yes |
| `Center` | PostgreSQL table | 10 | prisma/migrations/20260412232000_baseline_existing_schema/migration.sql, prisma/migrations/20261201020000_centre_curriculum_timezone_decimal_amounts/migration.sql | yes |
| `ChatMessage` | PostgreSQL table | 9 | prisma/migrations/20260412232000_baseline_existing_schema/migration.sql | yes |
| `ClassCohort` | PostgreSQL table | 17 | prisma/migrations/20260412232000_baseline_existing_schema/migration.sql, prisma/migrations/20261201030000_tutoring_group_size/migration.sql | yes |
| `ClassMembership` | PostgreSQL table | 7 | prisma/migrations/20260412232000_baseline_existing_schema/migration.sql | yes |
| `ClassScheduleRule` | PostgreSQL table | 13 | prisma/migrations/20260412232000_baseline_existing_schema/migration.sql | yes |
| `Content` | PostgreSQL table | 10 | prisma/migrations/20260412232000_baseline_existing_schema/migration.sql | yes |
| `ContentAssignment` | PostgreSQL table | 10 | prisma/migrations/20260412232000_baseline_existing_schema/migration.sql | yes |
| `ContentUnit` | PostgreSQL table | 9 | prisma/migrations/20260412232000_baseline_existing_schema/migration.sql | yes |
| `Course` | PostgreSQL table | 10 | prisma/migrations/20260412232000_baseline_existing_schema/migration.sql | yes |
| `Enrollment` | PostgreSQL table | 7 | prisma/migrations/20260412232000_baseline_existing_schema/migration.sql | yes |
| `Exercise` | PostgreSQL table | 16 | prisma/migrations/20260412232000_baseline_existing_schema/migration.sql | yes |
| `ExerciseAttempt` | PostgreSQL table | 16 | prisma/migrations/20260412232000_baseline_existing_schema/migration.sql | yes |
| `FeePlan` | PostgreSQL table | 12 | prisma/migrations/20260412232000_baseline_existing_schema/migration.sql | yes |
| `FinancialTransaction` | PostgreSQL table | 10 | prisma/migrations/20260412232000_baseline_existing_schema/migration.sql, prisma/migrations/20261201020000_centre_curriculum_timezone_decimal_amounts/migration.sql | yes |
| `GamificationProfile` | PostgreSQL table | 10 | prisma/migrations/20260412232000_baseline_existing_schema/migration.sql | yes |
| `GradeLevel` | PostgreSQL table | 3 | prisma/migrations/20260412232000_baseline_existing_schema/migration.sql | yes |
| `HelpRequest` | PostgreSQL table | 15 | prisma/migrations/20260412232000_baseline_existing_schema/migration.sql | yes |
| `HomeworkAssignment` | PostgreSQL table | 19 | prisma/migrations/20260412232000_baseline_existing_schema/migration.sql | yes |
| `HomeworkExercise` | PostgreSQL table | 7 | prisma/migrations/20260412232000_baseline_existing_schema/migration.sql | yes |
| `Invoice` | PostgreSQL table | 18 | prisma/migrations/20260412232000_baseline_existing_schema/migration.sql | yes |
| `InvoiceLine` | PostgreSQL table | 8 | prisma/migrations/20260412232000_baseline_existing_schema/migration.sql | yes |
| `LeaderboardOptIn` | PostgreSQL table | 6 | prisma/migrations/20260412232000_baseline_existing_schema/migration.sql | yes |
| `Lesson` | PostgreSQL table | 8 | prisma/migrations/20260412232000_baseline_existing_schema/migration.sql | yes |
| `LessonPlan` | PostgreSQL table | 17 | prisma/migrations/20260412233000_add_lesson_plans/migration.sql | yes |
| `Module` | PostgreSQL table | 7 | prisma/migrations/20260412232000_baseline_existing_schema/migration.sql | yes |
| `Notification` | PostgreSQL table | 11 | prisma/migrations/20260412232000_baseline_existing_schema/migration.sql | yes |
| `Payment` | PostgreSQL table | 11 | prisma/migrations/20260412232000_baseline_existing_schema/migration.sql | yes |
| `PhysicalWorkUpload` | PostgreSQL table | 11 | prisma/migrations/20260412232000_baseline_existing_schema/migration.sql | yes |
| `Progress` | PostgreSQL table | 7 | prisma/migrations/20260412232000_baseline_existing_schema/migration.sql | yes |
| `Refund` | PostgreSQL table | 16 | prisma/migrations/20260412232000_baseline_existing_schema/migration.sql | yes |
| `SLAConfig` | PostgreSQL table | 8 | prisma/migrations/20260412232000_baseline_existing_schema/migration.sql | yes |
| `Session` | PostgreSQL table | 27 | prisma/migrations/20260412232000_baseline_existing_schema/migration.sql, prisma/migrations/20261201030000_tutoring_group_size/migration.sql | yes |
| `SessionAttendance` | PostgreSQL table | 6 | prisma/migrations/20260412232000_baseline_existing_schema/migration.sql | yes |
| `SessionPlanItem` | PostgreSQL table | 15 | prisma/migrations/20261201050000_session_plan/migration.sql | yes |
| `SessionPresenceLog` | PostgreSQL table | 7 | prisma/migrations/20260412232000_baseline_existing_schema/migration.sql | yes |
| `SessionTemplate` | PostgreSQL table | 13 | prisma/migrations/20260412232000_baseline_existing_schema/migration.sql, prisma/migrations/20261201030000_tutoring_group_size/migration.sql | yes |
| `Streak` | PostgreSQL table | 9 | prisma/migrations/20260412232000_baseline_existing_schema/migration.sql | yes |
| `StudentAccount` | PostgreSQL table | 9 | prisma/migrations/20260412232000_baseline_existing_schema/migration.sql | yes |
| `StudentAgeAssessment` | PostgreSQL table | 16 | prisma/migrations/20260413011500_restore_assessment_and_admin_logs/migration.sql | yes |
| `StudentGoal` | PostgreSQL table | 9 | prisma/migrations/20260412232000_baseline_existing_schema/migration.sql | yes |
| `StudentSessionEnrollment` | PostgreSQL table | 16 | prisma/migrations/20260412232000_baseline_existing_schema/migration.sql | yes |
| `StudentStrengthWeakness` | PostgreSQL table | 8 | prisma/migrations/20260412232000_baseline_existing_schema/migration.sql | yes |
| `SubjectAssessment` | PostgreSQL table | 13 | prisma/migrations/20260412232000_baseline_existing_schema/migration.sql | yes |
| `Ticket` | PostgreSQL table | 15 | prisma/migrations/20260412232000_baseline_existing_schema/migration.sql | yes |
| `TicketAttachment` | PostgreSQL table | 8 | prisma/migrations/20260412232000_baseline_existing_schema/migration.sql | yes |
| `TicketComment` | PostgreSQL table | 9 | prisma/migrations/20260412232000_baseline_existing_schema/migration.sql | yes |
| `TutorNote` | PostgreSQL table | 9 | prisma/migrations/20260412232000_baseline_existing_schema/migration.sql | yes |
| `User` | PostgreSQL table | 17 | prisma/migrations/20260412232000_baseline_existing_schema/migration.sql | yes |
| `VideoParticipant` | PostgreSQL table | 10 | prisma/migrations/20260412232000_baseline_existing_schema/migration.sql | yes |
| `VideoRecording` | PostgreSQL table | 11 | prisma/migrations/20260412232000_baseline_existing_schema/migration.sql | yes |
| `WhiteboardState` | PostgreSQL table | 8 | prisma/migrations/20260412232000_baseline_existing_schema/migration.sql | yes |
| `XPTransaction` | PostgreSQL table | 7 | prisma/migrations/20260412232000_baseline_existing_schema/migration.sql | yes |
| `StudentSessionActivity_enrollmentId_fkey` | PostgreSQL table | not resolved |  | yes |
| `StudentSessionActivity_exerciseId_fkey` | PostgreSQL table | not resolved |  | yes |
| `pg_constraint` | PostgreSQL table | not resolved |  | yes |

## Tables the scanned DDL removes

Named elsewhere in the source, but a later statement drops or renames them, so they are not drawn.

| Table | What happened |
|---|---|
| `StudentSessionActivity` | dropped in prisma/migrations/20261201050000_session_plan/migration.sql |
