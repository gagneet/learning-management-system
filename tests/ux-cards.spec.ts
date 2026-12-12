// @featuretrace:ui-card — E2E: whole cards are clickable through one title link; secondary actions keep their own target.
// Layer: test
// Data flow: browser → dashboards → LinkCard/StatTile (stretched link) → target page
// Related: components/ui/Card.tsx, components/dashboard/ActionCardsSection.tsx
import { test, expect } from "@playwright/test";
import { login } from "./helpers/login";

test.describe.configure({ timeout: 90_000 });

test("positive: clicking a session card's body (not its title) opens the session", async ({ page }) => {
  await login(page, "teacher");
  await page.goto("/dashboard/tutor/sessions");
  const link = page.locator('a.card-link[href^="/dashboard/tutor/sessions/"]').first();
  expect(await link.count(), "seed must give teacher@ a session").toBeGreaterThan(0);
  const href = (await link.getAttribute("href"))!;
  const card = link.locator("xpath=ancestor::*[contains(@class, 'relative')][1]");
  const box = (await card.boundingBox())!;
  await page.mouse.click(box.x + 8, box.y + box.height - 8); // bottom-left corner: card body, not the title or an action
  await expect(page).toHaveURL(new RegExp(`${href}$`));
});

test("positive: a secondary action opens its own target, not the card's", async ({ page }) => {
  await login(page, "teacher");
  await page.goto("/dashboard/tutor/sessions");
  const action = page.locator(".relative.z-10 a").first();
  test.skip((await action.count()) === 0, "no session with a secondary action");
  const href = (await action.getAttribute("href"))!;
  test.skip(href.startsWith("http"), "external meeting link");
  await action.click();
  await expect(page).toHaveURL(new RegExp(href.replace(/[?]/g, "\\?") + "$"));
});

test("keyboard: a navigation link is one tab stop, named by its title, with a visible focus ring", async ({ page }) => {
  // Tutor Home no longer has action cards (the sidebar holds those destinations).
  await login(page, "teacher");
  await page.goto("/dashboard");
  const link = page.getByRole("navigation", { name: "Main" }).getByRole("link", { name: "Today's Sessions", exact: true });
  await expect(link).toHaveCount(1);
  await link.focus();
  await page.keyboard.press("Shift+Tab");
  await page.keyboard.press("Tab"); // keyboard focus → :focus-visible
  await expect(link).toBeFocused();
  expect(await link.evaluate((a) => getComputedStyle(a).outlineStyle)).not.toBe("none");
});

test("negative: a supervisor gets no card for a page their role can't open", async ({ page }) => {
  await login(page, "supervisor");
  await page.goto("/dashboard");
  await expect(page.locator('a[href="/admin/classes"]')).toHaveCount(0);
});

test("parent dashboard: the progress card leads to Year levels & progress", async ({ page }) => {
  await login(page, "parent1");
  await page.goto("/dashboard");
  await page.getByRole("main").getByRole("link", { name: "Year levels & progress" }).click();
  await expect(page).toHaveURL(/\/dashboard\/parent\/assessment$/);
});

test("edge: a static figure is not a link", async ({ page }) => {
  await login(page, "parent1");
  await page.goto("/dashboard");
  // "sessions attended" (n / m): the homework figure is a sentence when no homework was set this term.
  await expect(page.getByText("sessions attended", { exact: true })).toBeVisible();
  await expect(page.getByRole("link", { name: /sessions attended/ })).toHaveCount(0);
});
