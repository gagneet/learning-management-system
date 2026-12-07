// @featuretrace:wayfinding — UX-8: nothing on a dashboard links somewhere the role can't go.
// Layer: test
// Data flow: Playwright → each role's dashboard → every internal link → must load and stay put
// Related: components/dashboard/config/dashboardActions.ts, components/Header.tsx, tasks/archive/ux/UX-8-dead-ends.md
import { test, expect } from "@playwright/test";
import { login, USERS } from "./helpers/login";

const ROLES = ["superAdmin", "centreAdmin", "supervisor", "finance", "teacher", "parent1", "student"] as const satisfies readonly (keyof typeof USERS)[];

for (const who of ROLES) {
  test(`${who}: every internal link on the dashboard opens without bouncing`, async ({ page }) => {
    test.setTimeout(180_000);
    await login(page, who);
    await page.goto("/dashboard");
    const home = new URL(page.url()).pathname;
    const hrefs = await page.locator("a[href^='/']:not([download])").evaluateAll((as) =>
      [...new Set(as.map((a) => (a.getAttribute("href") ?? "").split(/[?#]/)[0]))],
    );
    // File downloads (e.g. Export report) aren't pages: check they're served, not opened.
    const downloads = await page.locator("a[href^='/'][download]").evaluateAll((as) => as.map((a) => a.getAttribute("href") ?? ""));
    const skip = new Set(["/", "/login", "/dashboard", home, "/api/auth/signout"]);
    const bad: string[] = [];
    for (const href of hrefs.filter((h) => !skip.has(h))) {
      const res = await page.goto(href);
      const landed = new URL(page.url()).pathname;
      if (!res || res.status() >= 400) bad.push(`${href} → ${res?.status()}`);
      else if (landed !== href) bad.push(`${href} → redirected to ${landed}`);
    }
    for (const href of downloads) {
      const res = await page.request.get(href);
      if (res.status() >= 400) bad.push(`${href} → ${res.status()}`);
    }
    expect(bad, `dead ends for ${who}`).toEqual([]);
  });
}

test("supervisor: no admin-only cards; money pages open because the seeded centre allows it (D5)", async ({ page }) => {
  await login(page, "supervisor");
  await page.goto("/dashboard/supervisor");
  for (const href of ["/admin/classes", "/admin/login-logs"]) {
    await expect(page.locator(`a[href='${href}']`)).toHaveCount(0);
  }
  // supervisorCanSeeMoney is on for Main Campus (prisma/seed-demo-extras.ts): every money link must open, never bounce.
  for (const href of ["/dashboard/supervisor/fees", "/dashboard/supervisor/transactions"]) {
    await page.goto(href);
    await expect(page).toHaveURL(new RegExp(`${href}$`));
  }
});

test("finance admin: has a Tickets card and no user-management link", async ({ page }) => {
  await login(page, "finance");
  await page.goto("/dashboard/supervisor");
  await expect(page.locator("a[href='/dashboard/supervisor/tickets']").first()).toBeVisible();
  await expect(page.locator("a[href='/admin/users']")).toHaveCount(0);
});
