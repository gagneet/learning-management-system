// @featuretrace:wayfinding — UX-8: nothing on a dashboard links somewhere the role can't go.
// Layer: test
// Data flow: Playwright → each role's dashboard → every internal link → must load and stay put
// Related: components/dashboard/config/dashboardActions.ts, components/Header.tsx, tasks/ux/UX-8-dead-ends.md
import { test, expect } from "@playwright/test";
import { login, USERS } from "./helpers/login";

const ROLES = ["superAdmin", "centreAdmin", "supervisor", "finance", "teacher", "parent1", "student"] as const satisfies readonly (keyof typeof USERS)[];

for (const who of ROLES) {
  test(`${who}: every internal link on the dashboard opens without bouncing`, async ({ page }) => {
    test.setTimeout(180_000);
    await login(page, who);
    await page.goto("/dashboard");
    const home = new URL(page.url()).pathname;
    const hrefs = await page.locator("a[href^='/']").evaluateAll((as) =>
      [...new Set(as.map((a) => (a.getAttribute("href") ?? "").split(/[?#]/)[0]))],
    );
    const skip = new Set(["/", "/login", "/dashboard", home, "/api/auth/signout"]);
    const bad: string[] = [];
    for (const href of hrefs.filter((h) => !skip.has(h))) {
      const res = await page.goto(href);
      const landed = new URL(page.url()).pathname;
      if (!res || res.status() >= 400) bad.push(`${href} → ${res?.status()}`);
      else if (landed !== href) bad.push(`${href} → redirected to ${landed}`);
    }
    expect(bad, `dead ends for ${who}`).toEqual([]);
  });
}

test("supervisor: no money tiles and no admin-only cards", async ({ page }) => {
  await login(page, "supervisor");
  await page.goto("/dashboard/supervisor");
  await expect(page.getByText("Paid this month")).toHaveCount(0);
  await expect(page.getByText(/\$\d/)).toHaveCount(0);
  await expect(page.getByText("Unpaid invoices")).toBeVisible();
  for (const href of ["/admin/classes", "/admin/login-logs", "/dashboard/supervisor/transactions", "/dashboard/supervisor/fees"]) {
    await expect(page.locator(`a[href='${href}']`)).toHaveCount(0);
  }
});

test("finance admin: has a Tickets card and no user-management link", async ({ page }) => {
  await login(page, "finance");
  await page.goto("/dashboard/supervisor");
  await expect(page.locator("a[href='/dashboard/supervisor/tickets']").first()).toBeVisible();
  await expect(page.locator("a[href='/admin/users']")).toHaveCount(0);
});
