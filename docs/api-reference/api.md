# API Documentation

## Authentication

All API endpoints require authentication via NextAuth.js session cookies, except for the authentication endpoints themselves.

## Endpoints

### Authentication

#### POST /api/auth/[...nextauth]
NextAuth.js authentication handler for login/logout.

**Login Request:**
```json
{
  "email": "user@example.com",
  "password": "password123"
}
```

**Response:** Session cookie

---

### Gamification

#### GET /api/gamification/[userId]
Get gamification profile for a user.

**Authorization:**
- Students: Can view their own profile only
- Others: Can view profiles in their center

**Response:**
```json
{
  "id": "profile_id",
  "userId": "user_id",
  "xp": 1250,
  "level": 13,
  "streak": 7,
  "lastActivityAt": "2024-01-15T00:00:00.000Z",
  "badges": [
    {
      "id": "badge_id",
      "name": "First Course Completed",
      "description": "Completed your first course",
      "type": "COMPLETION",
      "iconUrl": "🏆",
      "earnedAt": "2024-01-10T00:00:00.000Z"
    }
  ],
  "achievements": [
    {
      "id": "achievement_id",
      "title": "Reading Master",
      "description": "Achieved 100% in reading comprehension",
      "category": "reading",
      "value": 100,
      "earnedAt": "2024-01-12T00:00:00.000Z"
    }
  ]
}
```

#### POST /api/gamification/award-xp
Award XP points to a user.

**Authorization:**
- TEACHER, CENTER_SUPERVISOR, CENTER_ADMIN, SUPER_ADMIN roles

**Request Body:**
```json
{
  "userId": "user_id",
  "xp": 50,
  "reason": "Completed quiz with 100% score"
}
```

**Response:**
```json
{
  "profile": {
    "id": "profile_id",
    "xp": 1300,
    "level": 14,
    "streak": 7
  },
  "awarded": {
    "xp": 50,
    "reason": "Completed quiz with 100% score",
    "levelUp": true
  }
}
```

#### POST /api/gamification/award-badge
Award a badge to a user.

**Authorization:**
- TEACHER, CENTER_SUPERVISOR, CENTER_ADMIN, SUPER_ADMIN roles

**Request Body:**
```json
{
  "userId": "user_id",
  "name": "Perfect Attendance",
  "description": "Attended all sessions for a month",
  "type": "PARTICIPATION",
  "iconUrl": "🎖️"
}
```

---

### Live Sessions

Sessions are created with per-student plans by `POST /api/academic/sessions/manage` (see
`docs/tutoring-core/README.md`, TC-5); plan items are updated with `PATCH /api/academic/plan-items/[id]`.
Support tickets use `/api/tickets` and `/api/tickets/[id]`; invoices, payments and refunds use `/api/finance/*`.

#### GET /api/sessions/[sessionId]
Get session details.

**Authorization:**
- Users in the same center as the session

**Response:**
```json
{
  "id": "session_id",
  "title": "Introduction to Algebra",
  "provider": "TEAMS",
  "providerMeetingId": "meeting_123",
  "joinUrl": "https://teams.microsoft.com/...",
  "startTime": "2024-01-20T10:00:00.000Z",
  "endTime": "2024-01-20T11:00:00.000Z",
  "status": "LIVE",
  "recordingUrl": null,
  "transcriptUrl": null,
  "attendance": [
    {
      "id": "attendance_id",
      "userId": "user_id",
      "joinedAt": "2024-01-20T10:02:00.000Z",
      "leftAt": null,
      "attended": true,
      "user": {
        "id": "user_id",
        "name": "Student Name",
        "email": "student@example.com"
      }
    }
  ]
}
```

#### PUT /api/sessions/[sessionId]
Update session details.

**Authorization:**
- TEACHER, CENTER_SUPERVISOR, CENTER_ADMIN, SUPER_ADMIN roles

**Request Body:**
```json
{
  "title": "Updated Session Title",
  "status": "COMPLETED",
  "recordingUrl": "https://recordings.example.com/session123",
  "transcriptUrl": "https://transcripts.example.com/session123"
}
```

**Session Status:**
- `SCHEDULED`: Session is scheduled
- `LIVE`: Session is currently active
- `COMPLETED`: Session has ended
- `CANCELLED`: Session was cancelled

---

## Data Models

### User Roles
```
- **SUPER_ADMIN**: Full system access across all centers
- **CENTER_ADMIN**: Administrative control within a specific center
- **CENTER_SUPERVISOR**: Supervisory access within a specific center
- **TEACHER**: Course creation and student management
- **STUDENT**: Course enrollment and learning activities

### Course Status

- **DRAFT**: Course is being created, not visible to students
- **PUBLISHED**: Course is live and available for enrollment
- **ARCHIVED**: Course is no longer active but still accessible

### Content Types

- **DOCUMENT**: PDF, Word documents, etc.
- **VIDEO**: MP4, WebM video files
- **SCORM**: SCORM packages for e-learning
- **XAPI**: xAPI/TinCan learning content
- **EMBED**: Embedded content (YouTube, Vimeo, etc.)
- **QUIZ**: Quizzes and assessments

---

## Error Responses

All API endpoints return appropriate HTTP status codes:

- **200 OK**: Request successful
- **201 Created**: Resource created successfully
- **400 Bad Request**: Invalid request data
- **401 Unauthorized**: Authentication required
- **403 Forbidden**: Insufficient permissions
- **404 Not Found**: Resource not found
- **500 Internal Server Error**: Server error

Error response format:
```json
{
  "error": "Error message description"
}
```

---

## Multi-Tenancy

The system supports multiple centers (tenants) under one instance:

- Each user belongs to one center
- Data is isolated per center (except for Super Admins)
- Course slugs are unique within a center, not globally
- Users can only access resources within their center (except Super Admins)

---

## Security

- All passwords are hashed using bcrypt with 10 salt rounds
- Authentication via NextAuth.js with secure session cookies
- Role-based authorization on all API endpoints
- SQL injection prevention via Prisma ORM
- CSRF protection via NextAuth.js

---

## Phase 1 v1 API Endpoints

### Assessments

#### POST /api/v1/assessments
Record or update a subject-level assessment for a student.

**Authorization:** TEACHER, CENTER_ADMIN, CENTER_SUPERVISOR, SUPER_ADMIN

**Request Body:**
```json
{
  "studentId": "student_id",
  "courseId": "course_id",
  "assessedGradeLevel": 4,
  "readingAge": 8.5,
  "numeracyAge": 9.0,
  "comprehensionLevel": 75.0,
  "writingLevel": 70.0,
  "notes": "Student progressing well at Grade 4 level"
}
```

**Response (201):**
```json
{
  "assessment": {
    "id": "assessment_id",
    "studentId": "student_id",
    "courseId": "course_id",
    "assessedGradeLevel": 4,
    "readingAge": 8.5,
    "lastAssessedAt": "2026-02-20T00:00:00.000Z"
  }
}
```

**Notes:**
- Upserts based on `[studentId, courseId]` unique pair
- Automatically creates an `AcademicProfileLog` entry on level changes
- Multi-tenant: validates student belongs to caller's center

---

### Student Traits

#### POST /api/v1/student-traits
Create a strength or weakness record for a student.

**Authorization:** TEACHER, CENTER_ADMIN, CENTER_SUPERVISOR, SUPER_ADMIN

**Request Body:**
```json
{
  "studentId": "student_id",
  "courseId": "course_id",
  "type": "STRENGTH",
  "description": "Excellent reading comprehension"
}
```

**Response (201):**
```json
{
  "trait": {
    "id": "trait_id",
    "studentId": "student_id",
    "type": "STRENGTH",
    "description": "Excellent reading comprehension",
    "createdAt": "2026-02-20T00:00:00.000Z"
  }
}
```

**Values for `type`:** `STRENGTH`, `WEAKNESS`

#### GET /api/v1/student-traits
List all student traits visible to the caller.

**Authorization:** All authenticated roles

**Query Parameters:**
- `studentId` (optional): Filter by student
- `type` (optional): Filter by `STRENGTH` or `WEAKNESS`

**Response (200):**
```json
{
  "traits": [...]
}
```

---
