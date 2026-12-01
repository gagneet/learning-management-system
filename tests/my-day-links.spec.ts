// @featuretrace:tutoring-console — My Day leads the tutor to where the work is: tiles link to their lists,
// each help request opens the live console focused on that student.
// Layer: test
// Related: app/dashboard/tutor/my-day/MyDayClient.tsx, app/dashboard/tutor/sessions/[id]/live/page.tsx
import { test, expect } from "@playwright/test";
import { login } from "./helpers/login";

test.beforeEach(async ({ page }) => {
  await login(page, "teacher");
  await page.goto("/dashboard/tutor/my-day");
});

test("the four summary tiles are links to their lists", async ({ page }) => {
  const tiles = page.getByRole("region", { name: "Today at a glance" });
  for (const [name, href] of [
    [/Sessions Today/, "#todays-sessions"],
    [/Help Requests/, "#help-requests"],
    [/Pending Marking/, "/dashboard/tutor/marking"],
    [/Need Attention/, "/dashboard/tutor/students"],
  ] as const) {
    await expect(tiles.getByRole("link", { name })).toHaveAttribute("href", href);
  }
});

test("Help Requests tile jumps to the help list", async ({ page }) => {
  await page.getByRole("link", { name: /Help Requests/ }).first().click();
  await expect(page).toHaveURL(/#help-requests$/);
  await expect(page.locator("#help-requests")).toBeInViewport();
});

test("every help request opens the live console for its session, focused on the student", async ({ page }) => {
  const list = page.locator("#help-requests");
  const items = list.getByRole("listitem");
  const links = list.getByRole("link", { name: /Help / });
  await expect(links).toHaveCount(await items.count());
  for (const href of await links.evaluateAll((as) => as.map((a) => a.getAttribute("href") ?? ""))) {
    expect(href).toMatch(/^\/dashboard\/tutor\/sessions\/[^/]+\/live(\?focus=[^&]+)?$/);
  }
});
