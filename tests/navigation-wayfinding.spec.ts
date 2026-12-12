// @featuretrace:wayfinding — Every signed-in page, every role: one header, a Home-first trail, a named back pill.
// Layer: test
// Data flow: Playwright → pages → Header/Wayfinding (lib/navigation.ts) (global)
// Related: lib/navigation.ts
//          components/navigation/Wayfinding.tsx
import { test, expect, type Page } from "@playwright/test";
import { login, USERS } from "./helpers/login";

const PAGES: Record<keyof typeof USERS & string, { home: string; pages: string[] }> = {
  student: { home: "/dashboard/student", pages: ["/dashboard/student/sessions", "/dashboard/student/homework", "/dashboard/student/goals", "/dashboard/student/gamification", "/dashboard/student/help", "/courses", "/dashboard/settings"] },
  teacher: { home: "/dashboard/tutor", pages: ["/dashboard/tutor/my-day", "/dashboard/tutor/sessions", "/dashboard/tutor/students", "/dashboard/tutor/marking", "/dashboard/tutor/tickets", "/dashboard/profile"] },
  parent1: { home: "/dashboard/parent", pages: ["/dashboard/parent/sessions", "/dashboard/parent/payments", "/dashboard/parent/permissions", "/dashboard/parent/tickets"] },
  supervisor: { home: "/dashboard/supervisor", pages: ["/dashboard/supervisor/today", "/dashboard/supervisor/governance/approvals", "/dashboard/supervisor/class-assessment", "/dashboard/supervisor/tickets"] },
  finance: { home: "/dashboard/supervisor", pages: ["/dashboard/supervisor/fees", "/dashboard/supervisor/transactions"] },
  centreAdmin: { home: "/dashboard/supervisor", pages: ["/admin/classes", "/admin/settings", "/dashboard/supervisor/governance/audit"] },
  superAdmin: { home: "/dashboard", pages: ["/admin/users", "/admin/analytics", "/admin/courses", "/admin/login-logs", "/admin/assessments"] },
};

/** Ages 9–13 (student@lms.com is 10): the trail row is just the back pill and the page name. */
async function expectShortTrail(page: Page): Promise<void> {
  await expect(page.getByRole("banner")).toHaveCount(1);
  const trail = page.getByRole("navigation", { name: "Breadcrumb" });
  await expect(trail).toHaveCount(1);
  await expect(trail.getByTestId("wayfinding-back")).toHaveCount(1);
  await expect(trail.locator('[aria-current="page"]')).not.toBeEmpty();
  await expect(page.locator("main").getByRole("link", { name: /^←|Back to Dashboard/ })).toHaveCount(0);
}

async function expectWayfinding(page: Page, home: string): Promise<void> {
  await expect(page.getByRole("banner")).toHaveCount(1);
  const trail = page.getByRole("navigation", { name: "Breadcrumb" });
  await expect(trail).toHaveCount(1);
  await expect(trail.getByRole("link").first()).toHaveAttribute("href", home);
  await expect(trail.getByRole("link").first()).toHaveText("Home");
  await expect(trail.locator('[aria-current="page"]')).toHaveCount(1);
  // The back pill names the page before this one in the trail and goes there.
  const back = page.getByTestId("wayfinding-back");
  const parent = trail.getByRole("link").last();
  await expect(back).toHaveAttribute("href", (await parent.getAttribute("href")) ?? "");
  await expect(back).toContainText((await parent.innerText()).trim());
  // No page-level "← Back to …" links left over.
  await expect(page.locator("main").getByRole("link", { name: /^←|Back to Dashboard/ })).toHaveCount(0);
}

for (const [who, { home, pages }] of Object.entries(PAGES)) {
  test.describe(`wayfinding as ${who}`, () => {
    test.beforeEach(async ({ page }) => login(page, who as keyof typeof USERS));

    test("Home shows no trail; every other page shows the trail and a named back pill", async ({ page }) => {
      await page.goto(home);
      await expect(page.getByRole("banner")).toHaveCount(1);
      await expect(page.getByTestId("wayfinding-back")).toHaveCount(0);
      for (const path of pages) {
        await page.goto(path);
        if (who === "student") await expectShortTrail(page);
        else await expectWayfinding(page, home);
      }
    });
  });
}

test("a record page shows the record's name and the back pill climbs one level", async ({ page }) => {
  await login(page, "teacher");
  await page.goto("/dashboard/tutor/sessions");
  const first = page.locator('a[href^="/dashboard/tutor/sessions/"]').first();
  const raw = await first.getAttribute("href");
  expect(raw, "seed must give teacher@ a session").toBeTruthy();
  const href = `/dashboard/tutor/sessions/${raw!.split("/")[4]}`;
  await page.goto(`${href}/live`);
  const trail = page.getByRole("navigation", { name: "Breadcrumb" });
  await expect(trail.locator('[aria-current="page"]')).toHaveText("Tutor console");
  const sessionCrumb = trail.getByRole("link").last();
  await expect(sessionCrumb).not.toHaveText("Session"); // named by the page, not the generic noun
  await page.getByTestId("wayfinding-back").click();
  await expect(page).toHaveURL(new RegExp(`${href}$`));
});

test("staff sidebar lists the role's pages (same titles as the cards) and marks where you are", async ({ page }) => {
  await login(page, "teacher");
  await page.goto("/dashboard/tutor/marking");
  const nav = page.getByRole("navigation", { name: "Main" });
  await expect(nav.getByRole("link").first()).toHaveText("Home");
  for (const t of ["Today's Sessions", "My Students", "Marking Queue", "All Sessions", "Help Requests"]) {
    await expect(nav.getByRole("link", { name: t, exact: true })).toBeVisible();
  }
  await expect(nav.getByRole("link", { name: "Marking Queue" })).toHaveAttribute("aria-current", "page");
  await nav.getByRole("link", { name: "My Students", exact: true }).click();
  await expect(page).toHaveURL(/\/dashboard\/tutor\/students$/);
  await expect(page.getByRole("contentinfo")).toContainText("Changes you make are recorded in the audit log.");
});

test("ages 5–8: icon rail with Help, one big Back on sub-pages, no trail, no footer", async ({ page }) => {
  await login(page, "student4");
  await page.goto("/dashboard/student");
  const rail = page.getByRole("navigation", { name: "Main" });
  // R2-9: student4 is enrolled in a course in the seed, so the rail also has Courses.
  await expect(rail.getByRole("link")).toHaveText(["Home", "Learn", "Stars", "Map", "Courses"]);
  await expect(page.getByRole("link", { name: "Help", exact: true })).toBeVisible();
  await expect(page.getByTestId("wayfinding-back")).toHaveCount(0);
  await page.goto("/dashboard/student/goals");
  const back = page.getByTestId("wayfinding-back");
  await expect(back).toHaveText(/Back/);
  expect((await back.boundingBox())?.height ?? 0).toBeGreaterThanOrEqual(56);
  await expect(page.getByRole("navigation", { name: "Breadcrumb" })).toHaveCount(0);
  await expect(page.getByRole("contentinfo")).toHaveCount(0);
  await back.click();
  await expect(page).toHaveURL(/\/dashboard\/student$/);
});

test("ages 9–13: top tabs, Ask for help, and a footer that says who sees their work", async ({ page }) => {
  await login(page, "student");
  await page.goto("/dashboard/student/homework");
  const tabs = page.getByRole("navigation", { name: "Main" });
  await expect(tabs.getByRole("link", { name: "Today" })).toHaveAttribute("href", "/dashboard/student");
  await expect(tabs.getByRole("link", { name: "Homework", exact: true })).toHaveAttribute("aria-current", "page");
  await expect(page.getByRole("banner").getByRole("link", { name: "Ask for help" })).toHaveAttribute("href", "/dashboard/student/help");
  await expect(page.getByRole("contentinfo")).toContainText("Your tutor and parent can see your progress.");
});

test("parent: top nav and a child switcher that keeps you on the same page", async ({ page }) => {
  await login(page, "parent1");
  await page.goto("/dashboard/parent/payments");
  await expect(page.getByRole("navigation", { name: "Main" }).getByRole("link", { name: "Overview" })).toHaveAttribute("href", "/dashboard/parent");
  const switcher = page.getByRole("button", { name: /^Child:/ });
  await expect(switcher).toBeVisible();
  const before = (await switcher.innerText()).trim();
  await switcher.click();
  await page.getByRole("listitem").getByRole("button", { pressed: false }).first().click();
  await expect(page).toHaveURL(/\/dashboard\/parent\/payments$/);
  // router.refresh() re-renders the whole parent shell; allow for a busy dev server in the full parallel run.
  await expect(page.getByRole("button", { name: /^Child:/ })).not.toHaveText(before, { timeout: 15_000 });
});

test("parent dashboard: the in-page child pills switch the child, like the header switcher", async ({ page }) => {
  await login(page, "parent1");
  await page.goto("/dashboard/parent");
  const pills = page.getByRole("group", { name: "Choose a child" });
  const heading = page.getByRole("heading", { level: 1 });
  await expect(heading).toHaveText(/^How .+ is going$/);
  const before = await heading.innerText();
  await pills.getByRole("button", { pressed: false }).first().click();
  await expect(heading).not.toHaveText(before);
  await expect(page).toHaveURL(/\/dashboard\/parent$/);
  const first = (await heading.innerText()).replace(/^How (.+) is going$/, "$1");
  await expect(page.getByRole("button", { name: /^Child:/ })).toContainText(first);
});

test("public pages: signed out shows Sign In; signed in shows the account but no breadcrumbs", async ({ page }) => {
  await page.goto("/support");
  await expect(page.getByRole("banner").getByRole("link", { name: "Sign In" })).toBeVisible();
  await expect(page.getByRole("navigation", { name: "Breadcrumb" })).toHaveCount(0);

  await login(page, "parent1");
  await page.goto("/support");
  await expect(page.getByRole("banner").getByRole("button", { name: /account menu/ })).toBeVisible();
  await expect(page.getByRole("banner").getByRole("link", { name: "Sign In" })).toHaveCount(0);
  await expect(page.getByRole("navigation", { name: "Breadcrumb" })).toHaveCount(0);
  await expect(page.getByRole("contentinfo").getByRole("heading", { name: "Legal" })).toBeVisible(); // public site footer
});
