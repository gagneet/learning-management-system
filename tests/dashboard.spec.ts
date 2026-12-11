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

  // R2-12: the platform overview replaced the welcome line; its eyebrow says the scope and version.
  test("should display the platform overview's scope and version", async ({ page }) => {
    await expect(page.getByText(/^All centres · Version \d+\.\d+\.\d+/)).toBeVisible();
  });

  test("should display SUPER_ADMIN role badge", async ({ page }) => {
    await expect(page.getByRole("button", { name: /User menu|account menu/ })).toContainText("Super Admin");
  });

  // R2-12: the platform overview: centres, students, tutors, decisions and database health.
  test("should show real statistics", async ({ page }) => {
    await expect(page.getByRole("heading", { level: 1, name: "Platform overview" })).toBeVisible();
    await expect(page.getByRole("link", { name: "Students", exact: true })).toBeVisible();
    await expect(page.getByRole("link", { name: "Tutors", exact: true })).toBeVisible();
    await expect(page.getByText("Connected")).toBeVisible();
  });

  test("should display quick action buttons", async ({ page }) => {
    for (const name of ["All Users", "All Courses", "System Analytics", "Audit Log"]) {
      await expect(page.getByRole("heading", { name, exact: true })).toBeVisible();
    }
  });

  test("should show centres, decisions and recent admin sign-ins", async ({ page }) => {
    await expect(page.getByRole("heading", { name: "Centres", exact: true })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Needs a decision" })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Recent admin sign-ins" })).toBeVisible();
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

  // Ages 9–13 home (Student Home - Middle): homework rows and the level card replace the old sections.
  test("shows the Homework section with a link to all homework", async ({ page }) => {
    await expect(page.getByRole("heading", { name: "Homework", level: 2 })).toBeVisible();
    await expect(page.getByRole("main").getByRole("link", { name: /See all homework/i })).toHaveAttribute("href", "/dashboard/student/homework");
  });

  test("should have sign out button", async ({ page }) => {
    await expectSignOut(page);
  });
});

test.describe("Tutor Dashboard", () => {
  test.beforeEach(async ({ page }) => {
    await login(page, "teacher");
  });

  // Tutor Home shows My Day (Tutor My Day design): greeting, four stat tiles, sessions, help, marking, two charts.
  test("greets the tutor with the centre's date as the eyebrow", async ({ page }) => {
    await expect(page.getByRole("heading", { level: 1, name: /^Good (morning|afternoon|evening)/ })).toBeVisible();
  });

  test("shows the four stat tiles", async ({ page }) => {
    const tiles = page.getByRole("region", { name: "Today at a glance" });
    for (const label of ["Sessions today", "Help requests", "To mark", "Need attention"]) {
      await expect(tiles.getByText(label, { exact: true })).toBeVisible();
    }
  });

  test("shows today's sessions, help requests and lessons to mark", async ({ page }) => {
    for (const h of ["Up next", "Help requests", "Lessons to mark"]) {
      await expect(page.getByRole("heading", { name: h, level: 2 })).toBeVisible();
    }
  });

  test("charts answer one question each", async ({ page }) => {
    await expect(page.getByRole("heading", { name: "My students: level vs age" })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Students per session" })).toBeVisible();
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
    const kpis = page.getByRole("region", { name: "Key figures" });
    // R2-14: "Lessons marked" (any score, so not "mastered"; its hint follows in the same line); between terms the revenue tile says "last term".
    for (const label of ["Active students", "Attendance", "Avg group size", /^Lessons marked\b/, /^Revenue, (this|last) term$/, "Outstanding"]) {
      await expect(kpis.getByText(label, { exact: true })).toBeVisible();
    }
  });

  test("should display progress, revenue, tutor, backlog and risk sections", async ({ page }) => {
    for (const name of ["Student progress vs. level", "Revenue & outstanding fees", "Tutor utilisation", "Marking backlog", "At-risk students"]) {
      await expect(page.getByRole("heading", { name, exact: true })).toBeVisible();
    }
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
    
    // Home shows what's up next; the whole day is on Today's Sessions
    await expect(page.getByRole("heading", { name: "Up next", level: 2 })).toBeVisible();
    await page.goto("/dashboard/tutor/my-day");
    await expect(page.getByRole("heading", { name: "Today's sessions", level: 1 })).toBeVisible();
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
