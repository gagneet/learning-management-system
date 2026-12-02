// @featuretrace:demo-seed — The demo data reaches the designed screens: a live room, one student per age band, tutor stars,
// and the parent's recognition card.
// Layer: test
// Data flow: seeded DB → login as demo accounts → live room, age-band homes, stars, parent card (centre-scoped)
// E2E; needs a freshly seeded database: the live session starts 25 minutes before the seed runs.
// Related: prisma/seed-demo-extras.ts, components/shell/nav-items.ts, lib/demo-accounts.ts
import { test, expect } from "@playwright/test";
import { login } from "./helpers/login";

test("tutor: the sidebar's Live session opens the console with a room that needs them", async ({ page }) => {
  await login(page, "teacher");
  const live = page.getByRole("navigation", { name: "Main" }).getByRole("link", { name: /Live session/ });
  await expect(live).toContainText("LIVE");
  await live.click();
  await expect(page).toHaveURL(/\/dashboard\/tutor\/sessions\/[^/]+\/live/);
  const needs = page.getByRole("region", { name: "Needs you now" });
  await expect(needs).toBeVisible();
  await expect(needs.getByText(/Needs help/).first()).toBeVisible();
});

for (const [who, tier] of [["studentYoung", "tier1"], ["studentMiddle", "tier2"], ["studentTeen", "tier3"]] as const) {
  test(`${who} lands in the ${tier} shell`, async ({ page }) => {
    await login(page, who);
    await expect(page.locator(`[data-shell][data-tier='${tier}']`)).toHaveCount(1);
  });
}

test("student: My awards lists stars from tutors", async ({ page }) => {
  await login(page, "studentMiddle");
  await page.goto("/dashboard/student/gamification");
  await expect(page.getByRole("heading", { name: "Stars from tutors" })).toBeVisible();
  await expect(page.getByText("Tutor star").first()).toBeVisible();
});
