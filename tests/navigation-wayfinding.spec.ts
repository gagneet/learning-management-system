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
  parent1: { home: "/dashboard/parent", pages: ["/dashboard/parent/payments", "/dashboard/parent/permissions", "/dashboard/parent/tickets"] },
  supervisor: { home: "/dashboard/supervisor", pages: ["/dashboard/supervisor/governance/approvals", "/dashboard/supervisor/class-assessment", "/dashboard/supervisor/tickets"] },
  finance: { home: "/dashboard/supervisor", pages: ["/dashboard/supervisor/fees", "/dashboard/supervisor/transactions"] },
  centreAdmin: { home: "/dashboard/supervisor", pages: ["/admin/classes", "/admin/settings", "/dashboard/supervisor/governance/audit"] },
  superAdmin: { home: "/dashboard", pages: ["/admin/users", "/admin/analytics", "/admin/courses", "/admin/login-logs", "/admin/assessments"] },
};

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
        await expectWayfinding(page, home);
      }
    });
  });
}

test("a record page shows the record's name and the back pill climbs one level", async ({ page }) => {
  await login(page, "teacher");
  await page.goto("/dashboard/tutor/sessions");
  const first = page.locator('a[href^="/dashboard/tutor/sessions/"]').first();
  const raw = await first.getAttribute("href");
  test.skip(!raw, "teacher@lms.com has no sessions");
  const href = `/dashboard/tutor/sessions/${raw!.split("/")[4]}`;
  await page.goto(`${href}/live`);
  const trail = page.getByRole("navigation", { name: "Breadcrumb" });
  await expect(trail.locator('[aria-current="page"]')).toHaveText("Tutor console");
  const sessionCrumb = trail.getByRole("link").last();
  await expect(sessionCrumb).not.toHaveText("Session"); // named by the page, not the generic noun
  await page.getByTestId("wayfinding-back").click();
  await expect(page).toHaveURL(new RegExp(`${href}$`));
});

test("header shortcuts are the role's own and mark where you are", async ({ page }) => {
  await login(page, "teacher");
  await page.goto("/dashboard/tutor/marking");
  const shortcuts = page.getByRole("banner").getByRole("navigation", { name: "Shortcuts" });
  await expect(shortcuts.getByRole("link")).toHaveText(["Today's Sessions", "My Students", "Marking Queue", "All Sessions"]);
  await expect(shortcuts.getByRole("link", { name: "Marking Queue" })).toHaveAttribute("aria-current", "page");
  await shortcuts.getByRole("link", { name: "My Students" }).click();
  await expect(page).toHaveURL(/\/dashboard\/tutor\/students$/);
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
