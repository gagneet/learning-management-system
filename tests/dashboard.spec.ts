import { test, expect, Page } from "@playwright/test";

/**
 * Database Prerequisites:
 * These tests require the database to be seeded with demo data.
 * Run `npm run db:seed` before running tests to ensure test accounts exist.
 * 
 * Test accounts used:
 * - admin@lms.com / admin123 (SUPER_ADMIN)
 * - student@lms.com / student123 (STUDENT)
 * - teacher@lms.com / teacher123 (TEACHER)
 * - centeradmin@lms.com / admin123 (CENTER_ADMIN)
 */

import { login } from "./helpers/login";

/** Sign out lives in the account menu (sidebar, top bar or rail). */
async function expectSignOut(page: Page) {
  await page.getByRole("button", { name: /User menu|account menu/ }).click();
  await expect(page.getByRole("button", { name: "Sign Out" })).toBeVisible();
}

test.describe("Admin Dashboard", () => {
  test.beforeEach(async ({ page }) => {
    await login(page, "superAdmin");
  });

  test("should display welcome message", async ({ page }) => {
    await expect(page.getByText("Welcome,")).toBeVisible();
  });

  test("should display SUPER_ADMIN role badge", async ({ page }) => {
    await expect(page.getByRole("button", { name: /User menu|account menu/ })).toContainText("Super Admin");
  });

  test("should show real statistics", async ({ page }) => {
    await expect(page.getByText("Total Courses")).toBeVisible();
    await expect(page.getByText("Avg Progress")).toBeVisible();
    await expect(page.getByText("Active Users")).toBeVisible();
    await expect(page.getByRole("link", { name: "Students", exact: true })).toBeVisible();
  });

  test("should display quick action buttons", async ({ page }) => {
    for (const name of ["All Users", "All Courses", "System Analytics", "Audit Log"]) {
      await expect(page.getByRole("heading", { name, exact: true })).toBeVisible();
    }
  });

  test("should show recent enrollments section", async ({ page }) => {
    await expect(page.getByText("Recent Enrollments")).toBeVisible();
  });

  test("should have sign out button", async ({ page }) => {
    await expectSignOut(page);
  });

  test("quick action links should navigate correctly", async ({ page }) => {
    const actions = page.getByRole("region", { name: "Quick Actions" }).last();
    await expect(actions.getByRole("link", { name: /All Users/ })).toHaveAttribute("href", "/admin/users");
    await expect(actions.getByRole("link", { name: /All Courses/ })).toHaveAttribute("href", "/admin/courses");
  });
});

test.describe("Student Dashboard", () => {
  test.beforeEach(async ({ page }) => {
    await login(page, "student");
  });

  // student@lms.com is 10: the 9–13 home (design: Student Home - Middle).
  test("greets the student by first name in the one h1", async ({ page }) => {
    await expect(page.getByRole("heading", { level: 1, name: /^Hey .+, ready for today\?$/ })).toBeVisible();
  });

  test("shows today's plan and homework", async ({ page }) => {
    await expect(page.getByRole("heading", { name: "Today's plan", level: 2 })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Homework", level: 2 })).toBeVisible();
  });

  test("shows the level card in Year levels with a lessons meter", async ({ page }) => {
    await expect(page.getByRole("meter").first()).toBeVisible();
    await expect(page.locator("main")).toContainText(/Year \d+|Year level pending/);
  });

  test("shows the tutor's shared note", async ({ page }) => {
    await expect(page.getByRole("heading", { name: "From your tutor" })).toBeVisible();
  });

  test("no XP totals, XP levels, leaderboards or streaks (gamification research §3)", async ({ page }) => {
    const main = page.locator("main");
    await expect(main).not.toContainText(/Total XP|\bXP\b|Leaderboard|Streak|Badges Earned/i);
  });

  test("should display Upcoming Sessions section", async ({ page }) => {
    await expect(
      page.getByRole("heading", { name: "Upcoming Sessions" })
    ).toBeVisible();
  });

  test("should display Assignments Due section", async ({ page }) => {
    await expect(
      page.getByRole("heading", { name: "Assignments Due" })
    ).toBeVisible();
  });

  test("should display My Courses section", async ({ page }) => {
    await expect(page.getByRole("heading", { name: "My Courses", level: 2 })).toBeVisible();
  });

  test("should have sign out button", async ({ page }) => {
    await expectSignOut(page);
  });
});

test.describe("Tutor Dashboard", () => {
  test.beforeEach(async ({ page }) => {
    await login(page, "teacher");
  });

  test("should display Today's Sessions heading", async ({ page }) => {
    await expect(page.getByRole("heading", { level: 1, name: "Today's Sessions" })).toBeVisible();
  });

  test("should display My Day section", async ({ page }) => {
    await expect(page.getByRole("heading", { name: "Today's Sessions", level: 1 })).toBeVisible();
  });

  test("should show My Courses stat", async ({ page }) => {
    await expect(page.getByRole("region", { name: "Today's Session Stats" }).last().getByRole("link", { name: "My Courses" })).toBeVisible();
  });

  test("should show Total Students stat", async ({ page }) => {
    await expect(page.getByText("Total Students")).toBeVisible();
  });

  test("should show Avg Progress stat", async ({ page }) => {
    await expect(page.getByText("Avg Progress")).toBeVisible();
  });

  test("should show Upcoming Sessions stat", async ({ page }) => {
    await expect(page.getByRole("region", { name: "Today's Session Stats" }).last().getByRole("link", { name: "Upcoming Sessions" })).toBeVisible();
  });

  test("should display Classes Today section", async ({ page }) => {
    await expect(
      page.getByRole("heading", { name: "Classes Today" })
    ).toBeVisible();
  });

  test("should display Marking Queue section", async ({ page }) => {
    await expect(
      page.getByRole("heading", { name: "Marking Queue", level: 2 })
    ).toBeVisible();
  });

  test("should display My Courses add-on section", async ({ page }) => {
    await expect(page.getByRole("heading", { name: "My Courses", level: 2 })).toBeVisible();
  });

  test("should have sign out button", async ({ page }) => {
    await expectSignOut(page);
  });
});

test.describe("Supervisor Dashboard", () => {
  test.beforeEach(async ({ page }) => {
    await login(page, "centreAdmin");
  });

  test("should display Centre Overview heading", async ({ page }) => {
    await expect(page.getByRole("heading", { level: 1, name: "Centre overview" })).toBeVisible();
  });

  test("should display centre metrics from invoices and payments", async ({ page }) => {
    await expect(page.getByRole("heading", { name: "Centre at a glance" })).toBeVisible();
    await expect(page.getByText("Students", { exact: true })).toBeVisible();
    await expect(page.getByText("Tutors", { exact: true })).toBeVisible();
    await expect(page.getByText(/Outstanding \(\d+ invoices\)/)).toBeVisible();
    await expect(page.getByText("Paid this month")).toBeVisible();
  });

  test("should display attendance, tutor and payment sections", async ({ page }) => {
    await expect(page.getByRole("heading", { name: "Attendance" })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Tutors this month" })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Recent payments" })).toBeVisible();
  });


  test("should have sign out button", async ({ page }) => {
    await expectSignOut(page);
  });
});

test.describe("Dashboard with Seed Data", () => {
  test("student dashboard should show today's plan (or say there is no lesson)", async ({ page }) => {
    await login(page, "student");
    const plan = page.locator("section").filter({ has: page.getByRole("heading", { name: "Today's plan" }) });
    await expect(plan).toBeVisible();
    // Either the plan's steps with a Continue, or the "no lesson" line with a link to the sessions list.
    await expect(plan.getByRole("link", { name: /^Continue: |See my sessions/ }).first()).toBeVisible();
  });

  test("student dashboard should show homework due", async ({ page }) => {
    await login(page, "student");
    await expect(page.getByRole("heading", { name: "Homework", level: 2 })).toBeVisible();
    await expect(page.getByRole("link", { name: "See all homework" })).toHaveAttribute("href", "/dashboard/student/homework");
  });

  test("tutor dashboard should show marking queue", async ({ page }) => {
    await login(page, "teacher");
    
    // Home is My Day: lessons to mark
    await expect(
      page.getByRole("heading", { name: "Lessons to mark", level: 2 })
    ).toBeVisible();
  });

  test("tutor dashboard should show classes today", async ({ page }) => {
    await login(page, "teacher");
    
    // Home is My Day: today's sessions
    await expect(
      page.getByRole("heading", { name: "Today's sessions", level: 2 })
    ).toBeVisible();
  });
});

test.describe("Dashboard Access Control", () => {
  test("unauthenticated user should be redirected to login from dashboard", async ({ page }) => {
    await page.goto("/dashboard");
    await page.waitForURL("**/login**", { timeout: 15000 });
    await expect(page.url()).toContain("/login");
  });

  test("unauthenticated user should be redirected from student dashboard", async ({ page }) => {
    await page.goto("/dashboard/student");
    await page.waitForURL("**/login**", { timeout: 15000 });
    await expect(page.url()).toContain("/login");
  });

  test("unauthenticated user should be redirected from tutor dashboard", async ({ page }) => {
    await page.goto("/dashboard/tutor");
    await page.waitForURL("**/login**", { timeout: 15000 });
    await expect(page.url()).toContain("/login");
  });

  test("unauthenticated user should be redirected from supervisor dashboard", async ({ page }) => {
    await page.goto("/dashboard/supervisor");
    await page.waitForURL("**/login**", { timeout: 15000 });
    await expect(page.url()).toContain("/login");
  });
});
