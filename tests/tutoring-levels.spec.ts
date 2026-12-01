// @featuretrace:tutoring-levels — Families see Year levels only; staff see the assessment age too (TC-2).
// Layer: test
// Data flow: browser → /dashboard/parent/assessment, /admin/settings → rendered labels (centre-scoped)
// Related: app/dashboard/parent/assessment/page.tsx
//          lib/tutoring/levels.ts
import { test, expect } from "@playwright/test";
import { login } from "./helpers/login";


// The dev server compiles each route on first hit
test.setTimeout(120_000);

const FAMILY_LABEL = /^(Foundation|Year \d{1,2}|Year level pending|Foundation–Year \d{1,2}|Year \d{1,2}–\d{1,2}|—)$/;
// An assessment age looks like "8.3" or "12.11". "Age 10.5" is the child's real age, which parents may see.
const ASSESSMENT_AGE = /(?<!Age )(?<![\d.])(1[0-8]|[5-9])\.(1[0-2]|[1-9])(?![\d.%])/;

test.describe("TC-2 level labels", () => {
  test("parent assessment page shows Year levels and never an assessment age", async ({ page }) => {
    await login(page, "parent1");
    const response = await page.goto("/dashboard/parent/assessment");
    expect(response?.status()).toBeLessThan(400);

    const labels = page.getByTestId("level-label");
    await expect(labels.first()).toBeVisible();
    for (const text of await labels.allInnerTexts()) {
      expect(text.trim()).toMatch(FAMILY_LABEL);
    }
    // Nothing on the page (or in the serialised props) carries an assessment age
    const html = await page.content();
    expect(html).not.toMatch(/displayLabel/);
    await expect(page.locator("main")).not.toContainText(ASSESSMENT_AGE);
  });
});

test.describe("TC-1 centre settings", () => {
  test("centre admin sees the group size settings and the >6 warning", async ({ page }) => {
    await login(page, "centreAdmin");
    await page.goto("/admin/settings");
    await expect(page.getByRole("heading", { name: "Centre Settings" })).toBeVisible();
    const max = page.getByLabel("Maximum group size");
    await expect(max).toHaveAttribute("max", "25");
    await page.getByLabel("Default group size").fill("8");
    await expect(page.getByTestId("group-size-warning")).toContainText("not effective");
    await page.getByLabel("Default group size").fill("5");
    await page.getByLabel("Maximum group size").fill("6");
    await expect(page.getByTestId("group-size-warning")).toHaveCount(0);
  });

  test("a teacher cannot open centre settings", async ({ page }) => {
    await login(page, "teacher");
    await page.goto("/admin/settings");
    await expect(page).not.toHaveURL(/\/admin\/settings/);
  });
});
