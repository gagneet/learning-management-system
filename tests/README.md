# LMS Test Suite

End-to-end tests using [Playwright](https://playwright.dev/) for the AetherLearn LMS application.

## Prerequisites

1. **Install dependencies** (already done if you ran `npm install`):
   ```bash
   npm install
   npx playwright install chromium
   ```

2. **Start the application** (the test runner auto-starts it):
   ```bash
   npm run dev          # development mode
   # OR
   npm start            # production mode (port 3001)
   ```

3. **Seed the database** with demo data (required before running tests):
   ```bash
   npm run db:seed
   ```

## Running Tests

### Playwright E2E Tests
```bash
# Run all tests (headless)
npm test

# Run all tests with Playwright CLI
npx playwright test

# Run with UI (interactive test explorer)
npx playwright test --ui

# Run in headed browser (visible browser window)
npx playwright test --headed

# Run a specific test file
npx playwright test tests/dashboard.spec.ts

# Run tests matching a pattern
npx playwright test --grep "Tutor"

# Show HTML test report after run
npx playwright show-report
```

### Vitest API Tests
```bash
# Run all Vitest tests (api/ + db/)
npm run test:api

# Run Phase 2 assessment API unit tests only
npm run test:api:assessment

# Run Phase 2 database schema tests only
npm run test:db

# Run all Phase 2 assessment tests (api + db)
npm run test:assessment

# Run a specific API test
npx vitest run tests/api/classes.test.ts

# Run with coverage
npx vitest run tests/api/ tests/db/   # coverage needs @vitest/coverage-v8 (not installed)
```

### Phase 2 Assessment E2E (Playwright)
```bash
# Run all Phase 2 assessment E2E tests
npm run test:e2e:assessment

# Or individually
npx playwright test tests/assessment-ui.spec.ts    # Frontend UI tests
npx playwright test tests/assessment-api.spec.ts   # API integration tests
```

## Test Files

| File | Coverage |
|------|----------|
| `home.spec.ts` | Home page, login portals, branding |
| `login.spec.ts` | Authentication flow, validation, error handling |
| `dashboard.spec.ts` | Role-based dashboards (Admin, Student, Tutor, Supervisor) |
| `theme-and-navigation.spec.ts` | Theme toggle (Light/Gray/Dark), navigation across roles |
| `tutor-pages.spec.ts` | Tutor feature pages: My Day, Planner, History, Content Library, Assessments, Resource sub-pages (assessments/media/templates), Catch-up Packages |
| `student-features.spec.ts` | Student features: Goals, Homework, Awards, Gamification, Help |
| `api-health.spec.ts` | API health endpoint, auth requirements, public pages |
| `navigation-redirects.spec.ts` | All role navigation links resolve without 404 |
| `live-session-tracking.spec.ts` | Live session control center and real-time student tracking |
| `catchup-pages.spec.ts` | Student catch-up packages, tutor catch-up management |
| `admin-classes.spec.ts` | Admin class cohort management, RBAC access control |
| `v1-api.spec.ts` | Phase 1 v1 API: help requests, goals, awards, homework, tutor notes, assessments, student-traits, tickets |
| `video-sessions.spec.ts` | Multi-student video conferencing: Daily.co integration, RBAC, navigation, API auth, session details |
| `supervisor-pages.spec.ts` | Supervisor dashboard, financial page, finance admin access, redirect behaviours, action cards |
| `assessment-ui.spec.ts` | **Phase 2** Assessment Grid (tutor), Student Assessment Progress, Parent Assessment, RBAC redirects, action card links |
| `assessment-api.spec.ts` | **Phase 2** All assessment API endpoints: levels, placements, lesson-completions, promotion tests, grid — auth, RBAC, validation, response shapes |
| `assessment-phase3-ui.spec.ts` | **Phase 3** Promotion Workflow UI, Assessment Analytics page, CSV Export button, seed data verification, RBAC guards |

### API Tests (Vitest - `tests/api/`)

| File | Coverage |
|------|----------|
| `api/classes.test.ts` | Classes API CRUD operations |
| `api/presence.test.ts` | Session presence tracking (join/leave events) |
| `api/next-content.test.ts` | Auto-sequenced next-content recommendation |
| `api/verify-optimizations.test.ts` | Query optimisation verification |
| `api/assessment-levels.test.ts` | **Phase 2** Assessment age levels: GET (public), POST RBAC, validation, duplicate check, 201 creation |
| `api/assessment-grid.test.ts` | **Phase 2** Assessment grid: auth, RBAC, multi-tenancy, age-gap/band calculation, row shape, filters |
| `api/student-placements.test.ts` | **Phase 2** Student placements: auth, RBAC, multi-tenancy scoping, 409 duplicate, 201 creation via transaction |

### Database / Schema Tests (Vitest - `tests/db/`)

| File | Coverage |
|------|----------|
| `db/assessment-schema.test.ts` | **Phase 2** Prisma type-shape tests for all 7 new models; age-gap/band calculation logic; promotion readiness; lesson status state machine |
| `db/assessment-phase3.test.ts` | **Phase 3** Promotion outcome classification; seed data age-band expectations for all 4 students; analytics aggregation; CSV export shape; promotion test structure |

## Demo Credentials

All tests use these seeded demo accounts:

| Role | Email | Password |
|------|-------|----------|
| Super Admin | admin@lms.com | admin123 |
| Center Admin | centeradmin@lms.com | admin123 |
| Supervisor | supervisor@lms.com | admin123 |
| Finance Admin | finance@lms.com | admin123 |
| Teacher 1 | teacher@lms.com | teacher123 |
| Teacher 2 | teacher2@lms.com | teacher123 |
| Parent 1 | parent1@lms.com | admin123 |
| Student 1 | student@lms.com | student123 |
| Student 2 | student2@lms.com | student123 |

## Configuration

Test configuration is in `playwright.config.ts`:
- **Base URL**: `http://localhost:3000` (dev) or `http://localhost:3001` (prod)
- **Browser**: Chromium (default)
- **Retries**: 0 (dev), 2 (CI)
- **Parallelism**: Full parallel in dev
- **Auto-start**: Dev server starts automatically if not running

## CI/CD

In CI environments, set `CI=true` to enable:
- 2 retries on failure
- Single worker (sequential)
- Strict mode (no `test.only`)

```bash
CI=true npx playwright test
```

## Adding New Tests

1. Create a new `.spec.ts` file in the `tests/` directory
2. Use the `login()` helper pattern from existing test files
3. Ensure your test accounts exist in the seeded data
4. Run `npm run db:seed` if you add new test scenarios requiring data

## Troubleshooting

**Tests fail with "Cannot find element"**
- Run `npm run db:seed` to ensure demo data exists
- Check the app is running: `pm2 status` or `curl http://localhost:3001/api/health`

**Port conflicts**
- Dev server uses port 3000; production uses 3001
- Update `baseURL` in `playwright.config.ts` if needed

**Authentication failures**
- Verify passwords in demo accounts haven't changed
- Re-run `npm run db:seed` to reset credentials
