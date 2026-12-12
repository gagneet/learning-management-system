# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

This is a **Learning Management System (LMS)** built with Next.js 16, React 19, TypeScript 6, Prisma 7, and PostgreSQL 18. The system supports multi-tenancy (multiple learning centers), role-based access control, course management with hierarchical structure, gamification, financial tracking, and live session integration.

**Production URL**: https://lms.gagneet.com

## Engineering Workflow (required)

- **Versioning**: tags `vMAJOR.MINOR.PATCH`; 1.x = original build, 2.x = AetherLearn redesign, signed off as `2.0.0` (2026-12-08; pre-releases were `2.0.0-beta.N`). Fixes ship as `2.0.N`, features as `2.N.0`. The version shown in the app (footers, `/api/health`) comes from `package.json` via `lib/version.ts`. Each tag gets a root `CHANGELOG.md` entry and a matching `package.json` version.
- **FeatureTrace layers**: `frontend`, `router`, `service`, `domain`, `model`, `config`, `seed`, `test`, `script` (others render as "unknown"). Every marker's `Data flow:` names its scope (`centre-scoped` / `global`). After feature work: regenerate `docs/featuretrace/` and run `repolens owners`, `repolens lens` and `repolens docs generate --out docs/tech/generated`.

- **TDD**: write the failing test first. Vitest unit/API tests in `tests/api/` or `tests/db/` (`npx vitest run`; `vi.fn`/`vi.mock`, globals on), Playwright E2E in `tests/*.spec.ts`. All tests live under `tests/`.
- **Strict TypeScript**: `strict: true`; no `any` (`@typescript-eslint/no-explicit-any` is an error in tutoring-core paths, a warning elsewhere — fix warnings in files you touch). Type every exported value; derive types from Prisma (`Prisma.XGetPayload`, `Prisma.XWhereInput`).
- **Function lens** before writing a helper or editing a function you didn't write: `.venv-repolens/bin/repolens lens --lookup <name>` (skill: `function-lens`).
- **FeatureTrace** markers on every file of a 3+ file feature chain; read `repolens featuretrace map <tag> --format tour` before editing (skill: `featuretrace`).
- Research and requirements: `docs/research/` (Australian tutoring platform report + source notes).

## Core Commands

### Development
```bash
npm run dev           # Start development server (localhost:3000)
npm run build         # Build for production
npm start             # Start production server (port 3001 in PM2)
npm run lint          # Run ESLint (uses eslint.config.mjs flat config)
npm run lint:fix      # Auto-fix ESLint issues
```

### Database Operations
```bash
npm run db:generate   # Generate Prisma client (run after schema changes)
npm run db:migrate:dev     # Create a new migration during development
npm run db:migrate:status  # Check migration status
npm run db:migrate:deploy  # Apply committed migrations
npm run db:prod:migrate    # Apply migrations using .env.production
npm run db:archive:legacy  # Archive explicitly named unmanaged production tables before cleanup
npm run db:restore:archive # Replay archived table data back into managed tables when needed
npm run db:push            # Local-only schema sync for throwaway experimentation
npm run db:seed       # Seed database with sample data (prisma db seed → tsx prisma/seed.ts)
npx prisma studio     # Open Prisma Studio for database GUI
```

### Scheduled Jobs (systemd timers, OPS-2)
Units in `deploy/systemd/` (times in Australia/Sydney); `sudo scripts/jobs.sh install|start|stop|uninstall`, `scripts/jobs.sh status|logs`; `~/ubuntu-serverctl.sh start|stop lms --apply` includes them.
```bash
npm run job:escalateTickets        # 01:00 — escalate tickets past SLA
npm run job:generateCatchups       # 02:00 — backfill catch-ups for ABSENT attendance
npm run job:updateOverdueCatchups  # 03:00 — mark past-due catch-ups OVERDUE
npm run job:remindUnresolvedSessions # 08:00 — sessions never started and not resolved: remind the tutor; centre admins/supervisors after 24 h
npm run job:closeExpiredSessions   # every 5 min — LIVE sessions past end + 15 min → COMPLETED (proxy.ts also does this once a minute per process)
```

### Prisma 7 Notes
- Datasource URL and seed command live in `prisma.config.ts` (not `schema.prisma`); it loads `.env` via `dotenv/config`
- Prisma 7 is Rust-free: `PrismaClient` requires the `@prisma/adapter-pg` driver adapter — always import the singleton from `@/lib/prisma`, never `new PrismaClient()`
- Use `Prisma.Decimal` (the old `@prisma/client/runtime/library` path no longer exists)
- npm 12 blocks install scripts by default; `allowScripts` in `package.json` approves `prisma`, `@prisma/engines` and `esbuild`

### Production Deployment
```bash
./scripts/build-and-deploy.sh        # Automated deployment with backup & rollback
./scripts/rollback.sh                # Rollback to previous version
./scripts/rollback.sh latest         # Rollback to latest backup
./scripts/health-check.sh            # Check application health
./scripts/database-setup.sh          # Initial database setup
./scripts/generate-env-production.sh # Generate production .env file
```

### PM2 Process Management
```bash
pm2 start ecosystem.config.cjs --env production  # Start application
pm2 restart lms-nextjs                           # Restart application
pm2 stop lms-nextjs                              # Stop application
pm2 logs lms-nextjs                              # View logs
pm2 monit                                        # Monitor resources
```

**Important:** After running `npm run build`, always restart PM2 to load the new build:
```bash
npm run build && pm2 restart lms-nextjs
```

Or use the automated deployment script which handles this:
```bash
./scripts/build-and-deploy.sh
```

## Architecture

### Multi-Tenancy Model
The system uses a **center-based multi-tenancy** architecture where each center is an isolated tenant:
- All users belong to a center (except SUPER_ADMIN who can access all)
- Courses, enrollments, and most data are scoped to a center
- Course slugs are unique per center, not globally
- API endpoints enforce center-based data isolation

### Authentication & Authorization
- **Authentication**: NextAuth.js v5 with credentials provider
- **Session Storage**: User sessions include `id`, `role`, `centerId`, `centerName`
- **Password Hashing**: bcrypt with 10 salt rounds
- **Auth Configuration**: `lib/auth.ts`

### User Roles (7-tier RBAC)
1. **SUPER_ADMIN**: Full system access across all centers
2. **CENTER_ADMIN**: Administrative control within their center
3. **CENTER_SUPERVISOR**: Supervisory access within their center
4. **FINANCE_ADMIN**: Financial management and billing oversight within their center
5. **TEACHER**: Course creation and student management
5b. **ASSESSOR**: Marks queued work against rubrics at `/dashboard/assessor`; `lib/marking/*`, `WorkMark` (draft/released, moderation flag). Ownership (WF-11, `lib/marking/ownership.ts`): with an assessor in the centre, paper, promotion tests and flagged items are the assessor's, online lessons and homework the tutor's; no assessor → all the tutor's. Opening an item claims it (draft `WorkMark`); guard marking routes with `markBlock()` from `lib/marking/ownership-db.ts`
6. **PARENT**: View their children's progress and academic information
7. **STUDENT**: Course enrollment and learning activities

### Course Hierarchy
```
Course (status: DRAFT/PUBLISHED/ARCHIVED)
  └── Module (ordered sections)
      └── Lesson (ordered lessons)
          ├── Content (DOCUMENT/VIDEO/SCORM/XAPI/EMBED/QUIZ)
          └── Session (Teams/Zoom live sessions)
```

### Database Schema Patterns
- **Prisma Client**: Singleton pattern in `lib/prisma.ts` (pg driver adapter)
- **Catch-up packages**: Always create via `ensureCatchUpForAbsence()` in `lib/catchups.ts`; an absence corrected to Present or Late withdraws its untouched package via `withdrawCatchUpForAttendance()` (same file). Packages: due = session start + 7 days, SLA = start + 48h, tenant from the attendance record; status transitions live in `components/catchups/transitions.ts`
- **Curriculum ownership**: `AgeAssessmentLesson`/`AgePromotionTest.centreId` NULL = platform curriculum (SUPER_ADMIN only); set = centre-authored, supersedes the platform row with the same key for that centre. Always read/resolve/authorise via `lib/academic/curriculum.ts`. `AssessmentAge` levels stay global
- **Promotion readiness** (R2-1): ready for the level test = every active lesson of the level (centre-resolved) mastered at the student's pass mark. Rule in `lib/academic/promotion-readiness.ts` (`isMastered`, `lessonVerdict`, `levelProgress`), lessons per level in `promotion-readiness-db.ts` (`withLessonsRequired`); `StudentAgeAssessment.lessonsCompleted` = mastered, written only by `refreshLessonProgress`. Never hard-code a lesson count
- **Skill Map** (platform curriculum for English and Maths, F–10; global): strand → topic → step in `lib/curriculum/` (`maths.ts`, `english.ts`), names and code formats in `terms.ts` (use `TERMS`, never hard-code "Starting Point Check" etc.), ACARA v9.0 codes in `ac9.ts` (show `AC9_ATTRIBUTION` with any description). `prisma/seed-curriculum.ts` writes `SkillNode`/`SkillStep`/`StartingPointCheck`, the level lessons (`AgeAssessmentLesson.skillStepId`), Quick Checks and Level Tests. Papers and scoring: `lib/curriculum/papers.ts`. Question `hint`/`explanation` are answer-key fields (stripped by `publicQuestions()`); never put them on Level Test questions. Checks: `SkillCheckResult` via `POST /api/v1/skill-checks` (`lib/curriculum/check-results.ts`: `gradeCheck`, `placeFromCheck` places only a student with no level in the subject; Listen-in lists in `listen-in.ts`). Step edits: `PATCH /api/v1/skill-steps/[code]` (SUPER_ADMIN, `validateStepEdit`); read steps for display with `effectiveSteps()` from `step-store.ts`, not `ALL_STEPS`. Help after wrong tries (R2-8): `checkWithSupport` in `lib/exercises.ts`, stored in `ExerciseAttempt.itemSupport`. Design: `docs/curriculum/README.md`; slices: `tasks/curriculum/`
- **People** (R2-5): families via `lib/people.ts` (`personFields`, `FAMILY_MANAGERS`), staff via `lib/staff.ts` (`canAssignRole`, `roleChange`: upward → `ROLE_CHANGE` approval, `roleChangeBlock`) and `lib/staff-db.ts` (`heldWork`, `handOver`, `isLastCentreAdmin`); routes `POST /api/v1/families`, `…/families/[id]/students`, `/api/v1/staff`, `PATCH /api/v1/people/[id]`, `…/handover`. Deactivate = `User.deactivatedAt` (never delete): `signInBlocked()` in `lib/auth.ts`, and pickers filter `deactivatedAt: null`. Staff never set or see passwords
- **Centre timezone**: `Center.timezone` (IANA). Use `centreTimezone()` from `lib/academic/route-helpers.ts` for "today", schedules and date ranges — never hard-code a zone. **Showing** a date or time: `formatInZone(value, timeZone, format)` from `lib/academic/timezone.ts` (client-safe, en-AU, day-first); never `toLocaleString()` / `toLocaleDateString()` / `toLocaleTimeString()` without a `timeZone` (server = UTC, browser = the device's zone). A day as text ("YYYY-MM-DD", date inputs, same-day checks): `dayKeyInZone()` (same file). **Ages**: only `ageInYears` / `decimalAge` / `ageOneDecimal` from `lib/profile-rules.ts` (exact birthday, today in the centre's zone; 29 Feb → 1 Mar); never divide by 365.25
- **Dashboard areas**: `app/dashboard/*/layout.tsx` (student, parent, tutor, supervisor, assessor) call `guardArea(area)` (`lib/area-guard.ts`: sign-in + the area's roles) before the area's `loading.tsx` streams. Never put a `loading.tsx` above an area layout or in `app/dashboard` itself: under it a page's `redirect()` becomes a late client redirect. A page's own narrower role check stays in the page
- **Student reads**: who may read a student's data is decided only in `lib/tutor-student-access.ts`: `studentReadWhere(user)` for lists, `canReadStudent(user, studentId)` / `canReadStudentRecord(user, record)` for one student (self, own child, centre staff, a tutor's own students when the centre switch "Tutors see only their own students" is on); false answers 404. Never hand-write the check
- **Notifications**: write rows only with `notify()` / `notifyAll()` from `lib/notifications-db.ts` (templates, with a required in-app link, in `lib/notifications.ts`); never `prisma.notification.create`. Pattern for alerts, banners and inline messages: `tasks/notifications/README.md`
- **Money**: `Invoice`/`Payment`/`Refund` amounts are `Decimal`; sum with `.plus()`, and convert with `.toNumber()` before passing to client components (Decimal isn't serialisable)
- **SQL-only constraints** (Prisma can't express them; `migrate diff` ignores them): `NULLS NOT DISTINCT` on curriculum unique keys, and the partial unique index `HelpRequest_one_active_per_student_session`
- **Exercises**: belong to a level lesson (`Exercise.ageLessonId`, core curriculum) or a course lesson (`lessonId`, optional add-on). Access via `canUseExercise`/`usableExerciseWhere`, lesson linking via `setLessonExercises`, grading and answer-key stripping via `gradeAnswers`/`publicQuestions` — all in `lib/exercises.ts`; never send `questions` to students without `publicQuestions()`
- **Record lists**: server-side and URL-driven via `lib/list-params.ts` (`parseListParams` whitelist + `listState`, spec in `lib/list-specs.ts`) and `components/list/*` (`ListToolbar`, `Pager`, `EmptyState`, `SortHeader`). Wrap every user search in `escapeLike()`, because Prisma `contains` doesn't escape `%`/`_`
- **Design tokens (AetherLearn redesign)**: `lib/design/tokens.ts` is the single source (paper/ink/line, role tints incl. ASSESSOR, need states, chart series, tier surfaces); Tailwind exposes them as `bg-paper`, `text-ink-2`, `border-line`, `bg-role-tutor`, `text-need-help`, `font-mono` (JetBrains), `font-read` (Atkinson), `rounded-card`. Spec and phase plan: `design_handoff_aetherlearn/README.md`
- **Badges and points** (R2-6): badges are earned automatically only through `awardBadgesFor(studentId, centreId)` (`lib/rewards/badges.ts`; set in `TUTORING_BADGES`, `lib/config/gamification.ts`), never taken back; archived = `BadgeDefinition.isActive` false (hide from lists). Show points as "Mastery points" via `masteryPoints()`; never show a points-derived level
- **Cards**: `components/ui/Card.tsx`, i.e. `LinkCard` (the title is the one stretched link; actions in `actions`), `StatTile` (link only with `href`), `Card` (static). No `hover:-translate`/scale
- **Multi-tenancy**: `centerId` foreign key on most models
- **Parent-Student Relationships**: Self-referential relationship on User model (parentId/children)
- **Soft Deletes**: Use `ARCHIVED` status instead of deletion
- **Cascade Deletes**: Most relationships use `onDelete: Cascade`
- **Indexing**: All foreign keys and frequently queried fields are indexed

### Phase 1 Schema Enhancements (Feb 2026)
**HelpRequest Enhancements:**
- `priority` field (LOW, MEDIUM, HIGH, URGENT) for request prioritization
- `exerciseId` field for exercise-specific help context
- `IN_PROGRESS` status in workflow (PENDING → ACKNOWLEDGED → IN_PROGRESS → RESOLVED)
- `responseText` field for tutor responses

**HomeworkAssignment Multiple Exercises:**
- `HomeworkExercise` junction table enables many-to-many relationship
- Single `exerciseId` maintained for backwards compatibility
- Junction table tracks: order, isCompleted, individual scores
- `totalMaxScore`, `totalScore`, `gradedById`, `feedback` fields added

**AwardRedemption Status Tracking:**
- `RedemptionStatus` enum (PENDING, FULFILLED, REJECTED)
- `status` field with default PENDING
- `fulfilledAt` timestamp preserved for audit trail

## Project Structure

```
app/
├── api/                          # API routes (Next.js route handlers)
│   ├── auth/[...nextauth]/       # NextAuth authentication
│   ├── users/                    # User management
│   ├── sessions/[id]/            # Live session read/update
│   ├── notifications/            # Notifications (polled; no WebSocket)
│   ├── academic/                 # Tutoring core: sessions, attendance, classes, help, plan items, paper work, reports
│   │   └── tutor/my-day/         # Tutor Home data (60 s refresh)
│   ├── catchups/                 # Catch-up packages
│   ├── finance/                  # Finance management
│   ├── governance/               # Audit logs and approvals
│   ├── tickets/                  # Support ticket system
│   ├── health/                   # Health check endpoint
│   └── v1/                       # Tutoring, curriculum, people and rewards APIs
│       ├── awards/, award-redemptions/  # Prize catalogue and redemptions
│       ├── courses/              # Course management
│       ├── exercises/            # Exercise management and submission
│       ├── homework/             # Homework assignments (multi-exercise)
│       ├── help-requests/        # Help requests (with priority)
│       ├── families/, staff/, people/  # People (R2-5)
│       ├── skill-checks/, skill-steps/  # Skill Map
│       ├── student-goals/        # Student goal tracking
│       └── tutor-notes/          # Session notes with visibility controls
├── dashboard/                    # Role-specific dashboards
│   ├── page.tsx                  # Main dashboard (role-based routing)
│   ├── profile/                  # User profile page
│   ├── settings/                 # User settings page
│   ├── student/                  # Student dashboard
│   │   ├── awards/               # Award redemptions
│   │   ├── gamification/         # XP, badges, levels
│   │   ├── goals/                # Student goals
│   │   ├── homework/             # Homework tracker
│   │   └── sessions/             # Student sessions
│   ├── tutor/                    # Teacher/Tutor dashboard
│   │   ├── assessments/create/   # Assessment creation wizard
│   │   ├── attendance/[sessionId]/ # Attendance marking
│   │   ├── content-library/      # Content library management
│   │   ├── courses/              # Teacher's courses
│   │   ├── history/              # Session history
│   │   ├── marking/              # Marking queue
│   │   ├── _home/                # Tutor Home (workload dashboard; page.tsx re-exports it)
│   │   ├── my-day/               # Today's Sessions run-sheet (lib/tutoring/run-sheet*.ts)
│   │   ├── planner/              # Session planner
│   │   ├── resources/            # Teaching resources
│   │   ├── sessions/             # Sessions management
│   │   ├── sessions/[id]/live/   # Live session dashboard
│   │   └── students/[studentId]/ # Student profile view
│   ├── parent/                   # Parent dashboard
│   └── supervisor/               # Supervisor/Admin dashboard
├── admin/                        # Admin pages
│   ├── users/                    # User management UI
│   ├── courses/                  # Course management UI
│   └── analytics/                # Analytics dashboard
├── courses/                      # Public course pages
│   ├── page.tsx                  # Course catalog
│   └── [slug]/                   # Individual course view
├── login/                        # Login page
├── layout.tsx                    # Root layout
└── page.tsx                      # Home page

lib/
├── auth.ts                       # NextAuth configuration
├── audit.ts                      # Audit logging helpers
├── notifications.ts              # Notification types and helpers
├── prisma.ts                     # Prisma client singleton
├── rbac.ts                       # Role-based access control helpers
├── tutor-student-access.ts       # Who may read a student (studentReadWhere / canReadStudent / canReadStudentRecord)
├── tenancy.ts                    # Multi-tenancy helpers (centreId enforcement)
├── config/                       # Configuration files
│   └── gamification.ts           # Gamification rules
└── design/                       # Design system tokens

contexts/
└── ThemeContext.tsx               # Theme/accessibility context provider

components/
├── Header.tsx                    # Top navigation with user menu
├── Footer.tsx                    # Application footer
├── NotificationBell.tsx          # Notification dropdown
├── NotificationProvider.tsx      # Notification context provider
├── ui/Card.tsx                   # Card / LinkCard (stretched title link) / StatTile
├── ThemeToggle.tsx               # Theme switcher (LIGHT/GRAY/DARK)
├── Providers.tsx                 # Root context providers
└── dashboard/
    ├── ActionCardsSection.tsx    # Quick action cards grid
    └── config/
        └── dashboardActions.ts   # Role-based action card config

prisma/
├── schema.prisma                 # Database schema
└── seed.ts                       # Database seeding script

types/
└── next-auth.d.ts                # NextAuth type extensions
```

## Key Implementation Patterns

### API Authorization
All API routes should check user authentication and authorization:
```typescript
import { auth } from "@/lib/auth";

export async function GET(request: Request) {
  const session = await auth();
  if (!session) {
    return new Response("Unauthorized", { status: 401 });
  }

  // For center-scoped resources
  if (session.user.role !== "SUPER_ADMIN") {
    // Filter by session.user.centerId
  }
}
```

### Prisma Queries with Multi-tenancy
Always scope queries by center (except for SUPER_ADMIN):
```typescript
const courses = await prisma.course.findMany({
  where: {
    centerId: session.user.role === "SUPER_ADMIN"
      ? undefined
      : session.user.centerId,
    status: "PUBLISHED"
  },
  include: {
    teacher: { select: { id: true, name: true, email: true } },
    _count: { select: { modules: true, enrollments: true } }
  }
});
```

### Path Aliases
- `@/` maps to the root directory (configured in `tsconfig.json`)
- Example: `import { prisma } from "@/lib/prisma"`

### Environment Variables
- Development: `.env` (not committed)
- Production: `.env.production` (not committed)
- Template: `.env.production.template` (committed)
- Required variables:
  - `DATABASE_URL`: PostgreSQL connection string
  - `NEXTAUTH_URL`: Application URL (must match public URL exactly)
  - `NEXTAUTH_SECRET`: Secret for NextAuth sessions (generate with `openssl rand -base64 32`)
  - `AUTH_TRUST_HOST`: Must be `true` for production (NextAuth v5 requirement)
  - Optional `EMAIL_SERVER_HOST`, `EMAIL_SERVER_PORT`, `EMAIL_SERVER_USER`, `EMAIL_SERVER_PASSWORD`, `EMAIL_FROM`: outgoing email (session reports); without a host, email is skipped

### Governance & Security Helpers

Three critical helper modules enforce security and compliance:

**Audit Logging** (`lib/audit.ts`):
```typescript
import { createAuditLog, auditUpdate, auditApprove } from "@/lib/audit";

// Log privileged actions
await auditUpdate(
  session.user.id,
  session.user.name,
  session.user.role as Role,
  "Invoice",
  invoice.id,
  { status: "PENDING" },
  { status: "PAID" },
  session.user.centerId,
  clientIp(request) // lib/request-ip: proxy-set X-Real-IP only; never read X-Forwarded-For (client-forgeable)
);
```

**RBAC Permissions** (`lib/rbac.ts`):
```typescript
import { hasPermission, Permissions } from "@/lib/rbac";

// Check permissions
if (!hasPermission(session, Permissions.FINANCE_REFUND_APPROVE)) {
  return new Response("Forbidden", { status: 403 });
}
```

**Multi-Tenancy** (`lib/tenancy.ts`):
```typescript
import { getCentreIdForQuery, validateCentreAccess, preventCentreIdInjection } from "@/lib/tenancy";

// Security: Prevent centreId injection from request body
const body = await request.json();
preventCentreIdInjection(body);

// Get centreId (respects SUPER_ADMIN cross-centre access)
const centreId = getCentreIdForQuery(session, searchParams.get("centreId"));

// Validate resource access
validateCentreAccess(session, resource.centreId);
```

**Important**:
- Always log privileged operations (CREATE, UPDATE, DELETE, APPROVE)
- Use RBAC helpers instead of manual role checks
- **CRITICAL**: centreId MUST come from session only, never from request body

## Database Operations

### Schema Changes
1. Edit `prisma/schema.prisma`
2. Run `npm run db:generate` to update Prisma client
3. Create a migration with `npm run db:migrate:dev -- --name your_change_name`
4. Commit the generated files under `prisma/migrations/`
5. Apply in production with `npm run db:prod:migrate` (or `npm run db:migrate:deploy`)

### Migration Safety
- Production schema changes use **Prisma Migrate**, not `db push`
- `db push` is for local experimentation only and must not be used for production deployments
- If legacy unmanaged tables exist in PostgreSQL, archive them first with `npm run db:archive:legacy -- public."OldTableName"`
- `AdminLoginLog` and the Phase 2 assessment tables are active Prisma models and must not be treated as removable legacy drift
- Destructive changes should be handled through reviewed migrations and backups, not interactive prompts during deployment

### Seeding
- Run `npm run db:seed` to populate database with demo data
- The seed deletes every row of about 50 tables first, so it refuses (exit 1, nothing deleted) when any centre is not a demo centre (OPS-14, `prisma/seed-guard.ts`). Demo = `Center.settings.demo: true`, written by the seed; nothing else counts (a centre with no `demo` key is real, whatever its slug). `SEED_ALLOW_REAL_DATA=1` overrides, on a throwaway copy only. `npm run seed:check` lists unmarked centres
- Creates centers, users (all roles), courses, modules, lessons
- Demo credentials are in README.md

### Common Queries
```typescript
// Get user with center
const user = await prisma.user.findUnique({
  where: { email },
  include: { center: true }
});

// Get course with full hierarchy
const course = await prisma.course.findUnique({
  where: { id_centerId: { id: courseId, centerId } },
  include: {
    modules: {
      include: {
        lessons: {
          include: { contents: true }
        }
      },
      orderBy: { order: 'asc' }
    }
  }
});

// Track progress
await prisma.progress.upsert({
  where: { userId_lessonId: { userId, lessonId } },
  update: { completed: true, completedAt: new Date() },
  create: { userId, lessonId, completed: true, completedAt: new Date() }
});
```

## Production Deployment

### Architecture
```
Internet → CloudFlare (SSL/CDN) → CloudFlare Tunnel → Nginx (80/443) → Next.js (3001) → PostgreSQL (5432)
```

### Deployment Process
1. Code changes committed to git
2. Run `./scripts/build-and-deploy.sh`:
   - Creates timestamped backup
   - Installs dependencies
   - Generates Prisma client
   - Builds Next.js application
   - Restarts PM2 processes
   - Runs health checks
   - Auto-rollback on failure

### Rollback Procedure
If deployment fails or issues occur:
```bash
./scripts/rollback.sh              # Interactive selection
./scripts/rollback.sh latest       # Rollback to latest backup
./scripts/rollback.sh backup-name  # Rollback to specific backup
```

### Health Checks
```bash
./scripts/health-check.sh                                    # Local check
./scripts/health-check.sh --verbose                          # Detailed output
./scripts/health-check.sh --url https://lms.gagneet.com/api/health  # Public URL
```

### PM2 Configuration
- Config file: `ecosystem.config.cjs`
- App name: `lms-nextjs`
- Cluster mode: `max` (all CPU cores)
- Port: 3001
- Logs: `./logs/pm2-*.log`
- Auto-restart on crash with exponential backoff

**CRITICAL - Environment Variables:**
- PM2 does NOT automatically load `.env` files - you must explicitly define all critical environment variables in `ecosystem.config.cjs` under `env_production`
- Required variables in PM2 config:
  - `NEXTAUTH_URL`: Must match public production URL exactly (e.g., `https://lms.gagneet.com`)
  - `NEXTAUTH_SECRET`: Production secret for session encryption
  - `AUTH_TRUST_HOST`: Must be `'true'` (string) for NextAuth v5 in production
  - `DATABASE_URL`: PostgreSQL connection string
- Without these in PM2 config, the app may inherit environment variables from system environment, causing incorrect redirects
- After updating `ecosystem.config.cjs`, restart with: `pm2 delete lms-nextjs && pm2 start ecosystem.config.cjs --env production && pm2 save`

## Special Features

### Gamification System
- Mastery points (no points-derived level shown; see "Badges and points" above)
- Badges (`BadgeCategory`: COMPLETION, STREAK, MASTERY, SOCIAL, SPECIAL), earned only via `awardBadgesFor`
- Activity streaks; prizes redeemed for points (`v1/awards`, `v1/award-redemptions`)
- Config: `lib/config/gamification.ts`

### Finance
- Invoices, payments and refunds (with approval) under `/dashboard/supervisor/fees` and `/dashboard/supervisor/transactions`
- The centre overview (`/dashboard/supervisor`) totals outstanding invoices and payments this month; the old `FinancialTransaction` ledger was removed

### Academic Profiles
- Tracks chronological age, reading age, numeracy age
- Comprehension index, writing proficiency
- Used for personalized learning paths

### Live Sessions
- Providers: Teams, Zoom, Chime, Other
- Session status: SCHEDULED, LIVE, COMPLETED, CANCELLED. A tutor starts/ends a session; a LIVE session past its end + 15 min is closed automatically (`lib/tutoring/session-expiry.ts`, via `proxy.ts` and `job:closeExpiredSessions`), and the same check closes help requests left on ended sessions (`closeHelpForEndedSessions`). A tutor can also end the session for **one student** (`StudentSessionEnrollment.endedAt`, `lib/tutoring/session-end.ts`): student write routes ask `studentCanWork()` / refuse with `ENDED_FOR_STUDENT`; "End session for all" and the expiry job stamp every enrolment still open. Once ended, the register page is the **wrap-up** (`lib/tutoring/wrap-up.ts` rules, `wrap-up-load.ts`, `POST .../wrap-up`): outcome per level lesson (`SessionOutcome`) and a family note; `wrapUpAt` null on an ended enrolment = outstanding until `wrapUpDays`. Reopen window and wrap-up expiry: `closeSettingsFor(centreId)` in `lib/tutoring/close-settings.ts` (organisation `PlatformSetting` + centre override, never above it). Reopen (WF-3c): `POST .../reopen`, rule in `reopenCheck()` / `sessionReopenTargets()` (`lib/tutoring/session-end.ts`): tutor within the window, leaders until the wrap-up is saved. Carry-over (WF-3d): `lib/tutoring/carry-over.ts` copies Continue work (`carriedFromId`) into the next booked plan on wrap-up save and in `generateSessionPlans`; a wrapped-up Completed plan is locked. Outcome → next plan (WF-3e): `applyAdvances` in `lib/tutoring/outcome-progress.ts` (Advance completes the lesson, moves the placement, re-points the next plan); first-try accuracy in `ExerciseAttempt.firstTry` / `firstTryPercent`. Pass mark and time factor (WF-3g): `lib/tutoring/mastery-rules.ts` (bands, pure) and `mastery-rules-db.ts` (`masteryRulesFor`): organisation band (`PlatformSetting` "masteryRules") → centre value (`Center.settings.masteryRules`, −20 % of the minimum up to the maximum) → student (`AcademicProfile.masteryRules`, ±50 % of the centre's); `loadWrapUp(sessionId, centreId)` passes them to `suggestOutcome`. Session reports (WF-3f): `SessionReport` built on wrap-up save (`lib/tutoring/session-report.ts` body, `session-report-db.ts` save / `notifyReleased`), held for review at `/dashboard/supervisor/reports` unless `Center.settings.reviewSessionReports` is false; parents read `/dashboard/parent/reports/[id]`. Email: `sendEmail()` in `lib/email.ts` (`EMAIL_SERVER_HOST`/`_PORT`/`_USER`/`_PASSWORD`, `EMAIL_FROM`; no-op without a host). A session still SCHEDULED after its end is "never started" (`neverStarted()` in `lib/tutoring/run-sheet.ts`): its tutor or a centre leader resolves it with `components/tutoring/ResolveSession.tsx` (ran → COMPLETED, did not run → CANCELLED)
- Attendance tracking with join/leave times
- Recording and transcript URLs

## Development Notes

### TypeScript Configuration
- Strict mode enabled
- Path alias `@/` for root directory
- JSX: `react-jsx` (new JSX transform)
- Target: ES2017
- TypeScript pinned to 6.0.x: typescript-eslint requires `<6.1`
- nodemailer 10.x (ships its own types; no `@types/nodemailer`). `overrides` in `package.json` points next-auth's and @auth/core's optional peer `nodemailer ^7 || ^8` (their email provider) at our version: the app signs in with credentials only, and without the override `npm ls` reports nodemailer as invalid. Drop it once next-auth accepts 10.x. A second override pins `@prisma/config`'s `effect` to 3.22.6 (GHSA-7589-6fvf-x4pw); drop it once Prisma depends on effect ≥3.22.1

### ESLint Configuration
- **Version**: ESLint v9 with flat config (`eslint.config.mjs`)
- Uses `eslint-config-next` for Next.js 16 rules
- Stays on ESLint 9.x: eslint-plugin-react/import/jsx-a11y peer ranges stop at ESLint 9 (v10 would need `--legacy-peer-deps`)
- `npm run lint` runs `eslint app/ components/ contexts/ lib/ types/ scripts/ proxy.ts prisma.config.ts`
- `npm run lint:fix` auto-fixes issues
- **Note**: Next.js 16 removed `next lint` command - use `eslint` directly
- Old `.eslintrc.json` format is not used - flat config only

### Tailwind CSS Configuration
- **Version**: Tailwind CSS v3 (stable)
- **Important**: Do NOT upgrade to Tailwind v4 - it has compatibility issues with Next.js 16
- PostCSS config uses `tailwindcss` and `autoprefixer` plugins
- If CSS is not applying after build, check:
  - PostCSS config should use `tailwindcss: {}`, not `@tailwindcss/postcss: {}`
  - Run `rm -rf .next && npm run build` for clean rebuild
  - CSS file should be ~21KB, not ~5KB
  - Verify CSS contains classes like `text-5xl`, `from-blue-50`, `font-bold`

### Testing User Flows
Use demo credentials from database seed (3-month history):
- Super Admin: admin@lms.com / admin123
- Center Admin (Centre Head): centeradmin@lms.com / admin123
- Supervisor: supervisor@lms.com / admin123
- Finance Admin: finance@lms.com / admin123
- Teacher 1 (Programming): teacher@lms.com / teacher123
- Teacher 2 (Mathematics): teacher2@lms.com / teacher123
- Teacher Mathematics (Skill Map groups, F–10): teacher.maths@lms.com / teacher123
- Teacher English (Skill Map groups, F–10): teacher.english@lms.com / teacher123
- Assessor: assessor@lms.com / admin123
- Parent 1 (2 children): parent1@lms.com / admin123
- Parent 2 (1 child): parent2@lms.com / admin123
- Parent 3 (1 child): parent3@lms.com / admin123
- Student 1 (High performer): student@lms.com / student123
- Student 2 (Average): student2@lms.com / student123
- Student 3 (Needs attention): student3@lms.com / student123
- Student 4 (New): student4@lms.com / student123

### Common Gotchas
- Always scope API queries by `centerId` unless user is SUPER_ADMIN
- Course slugs are unique per center, not globally (composite unique constraint)
- Use `npm run db:generate` after any schema changes
- Create and commit Prisma migrations for production schema changes; do not rely on `db push`
- PM2 runs on port 3001 (not 3000) in production
- **PM2 Environment Variables**: PM2 does NOT load .env files automatically - all critical env vars (NEXTAUTH_URL, NEXTAUTH_SECRET, AUTH_TRUST_HOST, DATABASE_URL) MUST be explicitly defined in `ecosystem.config.cjs`
- **Nginx with CloudFlare Tunnel**: Set `proxy_set_header X-Forwarded-Proto https;` (not `$scheme`) because CloudFlare terminates SSL and forwards HTTP to Nginx
- If experiencing redirect issues (e.g., redirecting to wrong domain), check PM2 environment with `pm2 jlist | jq '.[0].pm2_env.env'`
- Session data includes role and centerId - use these for authorization
- Prisma client must be imported from `@/lib/prisma` (singleton pattern)
- **Tailwind CSS v3 only** - v4 causes incomplete CSS generation (known issue)
- After deployment, purge CloudFlare cache if CSS doesn't load
- **No placeholder navigation**: action cards only point at built pages; `next.config.ts` has no redirects. Add a card when its page exists.
- **Built screens**: finance (`/dashboard/supervisor/fees`, `fees/invoices/[id]`, `transactions`, `/dashboard/parent/payments`), tickets (`/dashboard/{supervisor,tutor,parent}/tickets[/id]`), governance (`/dashboard/supervisor/governance/{approvals,audit}`), exercise player (`/dashboard/student/exercises/[id]`), catch-up detail (`/dashboard/{student,tutor}/catchups/[id]`), help requests (inbox `/dashboard/{tutor,supervisor}/help`, detail `/dashboard/{tutor,supervisor,student}/help/[id]`), Today's Sessions (`/dashboard/tutor/my-day`), Today in the centre (`/dashboard/supervisor/today`), session reports (`/dashboard/supervisor/reports`, `/dashboard/parent/reports/[id]`)
- **Workflow review** (`tasks/archive/workflow/`, WF-1 to WF-14, done) and **review 2** (`tasks/archive/review2/`, R2-1 to R2-14, done); `docs/research/session-close-and-resume.md` is the design for ending, resuming and reporting a session (WF-3)
- **Student help page**: `/dashboard/student/help` submits help requests for the student's enrollment in a LIVE session via `/api/v1/help-requests`

## Testing

### Playwright E2E Tests
```bash
npm test                         # Run all tests (alias for playwright test)
npx playwright test              # Run all tests
npx playwright test --ui         # Run with UI mode
npx playwright test --headed     # Run in headed browser mode
npx playwright show-report       # Show test report
npx playwright test tests/dashboard.spec.ts  # Run specific test file
```

**Prerequisites**: Run `npm run db:seed` before running tests.

Specs import `{ test, expect }` from `./helpers/test`, not `@playwright/test`: its `page.goto` waits until a dashboard area's streamed page has replaced the loading screen (`helpers/settled.ts`); before that a locator can see a hidden second copy of the page.

Test files are located in `tests/` directory:
- `tests/home.spec.ts` - Home page and login portal tests
- `tests/login.spec.ts` - Authentication flow tests
- `tests/dashboard.spec.ts` - Dashboard rendering and role-based routing tests
- `tests/theme-and-navigation.spec.ts` - Theme toggle and navigation tests
- `tests/tutor-pages.spec.ts` - Tutor dashboard feature pages tests
- `tests/student-features.spec.ts` - Student feature pages tests
- `tests/api-health.spec.ts` - API health and availability tests
- `tests/navigation-wayfinding.spec.ts` - Header, Home-first trail and back pill on every signed-in page
- See `tests/README.md` for full setup and execution guide

## API Documentation

Full API documentation is available in `docs/api-reference/api.md` including:
- All endpoints with request/response formats
- Authorization requirements per role
- Query parameters and filtering
- Error response formats
- Multi-tenancy behavior

## Additional Resources

All documentation is organized under the `docs/` directory; `docs/INDEX.md` lists every document by area.

- **API Documentation**: `docs/api-reference/api.md`
- **Role guides**: `docs/user-guides/roles/` (one per role; update when a screen they describe changes)
- **Feature List**: `docs/architecture/features.md`; **Technical Implementation**: `docs/architecture/technical-implementation.md`
- **Deployment**: `docs/deployment-operations/` (`deployment-production.md`, `deployment-quickstart.md`, `deployment-notes.md` for Tailwind/CSS, `deployment-status.md`)
- **CloudFlare**: `docs/deployment-operations/cloudflare-tunnel-setup.md`, `docs/deployment-operations/cloudflare-dashboard-setup.md`
- **Nginx Configuration**: rate limits at `config/nginx/lms` (login: 20/min, API: 100/min)
- **Troubleshooting**: `docs/troubleshooting/troubleshooting.md`
- **Business Analysis**: `docs/business/business-technical-analysis.md`
- **Code rules**: `docs/repolens/canonical_owners.yaml` (one concept, one owner; `repolens owners --check` must pass)

## Demo accounts and demo data

- `/login` lists demo accounts only when `DEMO_LOGINS` allows (`lib/demo-accounts.ts`): unset → shown in development, hidden in production; `"true"`/`"false"` force it. The list is rendered on the server, so a hidden list never reaches the browser.
- One student per age band, birth dates set relative to the day the seed runs (`prisma/seed-demo-extras.ts`): `student.young@lms.com` (5–8, tier1 home), `student.middle@lms.com` (9–13), `student.teen@lms.com` (14+, dark teen shell); password `student123`. `student4@lms.com` (fixed DOB 2018-01-05) moves from 5–8 to 9–13 on 2027-01-05.
- The seed starts a hybrid session for `teacher@lms.com` 25 minutes before it runs, with help, idle, stuck, on-track and done students (sidebar: "Live session"). A second, small room runs for `teacher.english@lms.com` (Daniel Wright): Ruby Tran, Noah Kelly and Aisha Khan in Room 6, started 15 minutes before (`ENGLISH_LIVE` in `prisma/seed-demo-extras.ts`): one asking for help, one on track, one idle. States are computed against the current time, so re-seed to get a fresh room.
- A realistic term (`prisma/seed-demo-term.ts`): weekly after-school timetable for both tutors in Sydney time (14 weeks of registers, marked lessons, parent notes and monthly fees; 2 weeks ahead). Every student has a parent (`parent.<surname>@lms.com` / `admin123`). A tutor's students = `tutorStudentWhere()` (courses or sessions), used by Home and My Students
- Skill Map intake (`prisma/seed-skill-tutors.ts`): Priya Nair (`teacher.maths@`) and Daniel Wright (`teacher.english@`) each take two weekly groups (Foundation–Year 5, six students; Years 6–10, five) in Rooms 5 and 6. Eleven students, one per school year (`ruby.tran@lms.com` … `hannah.lee@lms.com`, `student123`), placed from seeded Starting Point sittings, so levels sit a year below, at or above the school year
- `parent1@lms.com` has one released session report (latest completed session of Jane Student or Sophia Patel; `seedReleasedReport`, OPS-19); every other report is unseeded
- Main Campus has `supervisorCanSeeMoney` on (D5 switch, Centre Settings → Staff access), so the supervisor overview shows revenue and outstanding fees.
- Client IPs for audit logs: always `clientIp(request)` from `lib/request-ip.ts` (proxy-set `X-Real-IP`, or `CLIENT_IP_HEADER`). Never read `X-Forwarded-For`.
