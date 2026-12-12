// @featuretrace:wcag-audit — E2E (AUD-wcag-2, WCAG 1.4.10 Reflow): the M3 staff pages do not scroll sideways at 320 px; wide tables scroll inside their region.
// Layer: test
// Data flow: role login → page at 320 px → document scrollWidth, region scrollWidth (global)
// Related: tests/api/reflow-320.test.ts
//          components/templates/DataTable.tsx
//          components/ui/Segmented.tsx
//          components/charts/StackedBars.tsx
import { test, expect, type Page } from "@playwright/test";
import { login, USERS } from "./helpers/login";

const PAGES: [keyof typeof USERS, string][] = [
  ["centreAdmin", "/dashboard/supervisor"],
  ["centreAdmin", "/dashboard/supervisor/assessment-risk"],
  ["centreAdmin", "/dashboard/supervisor/governance/approvals"],
  ["centreAdmin", "/dashboard/supervisor/assessment-analytics"],
  ["finance", "/dashboard/supervisor/fees"],
  ["finance", "/dashboard/supervisor/transactions"],
  ["teacher", "/dashboard/tutor"],
  ["teacher", "/dashboard/tutor/sessions"],
  ["teacher", "/dashboard/tutor/marking"],
  ["assessor", "/dashboard/assessor/rubrics"],
];

const pageWidth = (page: Page) => page.evaluate(() => document.scrollingElement?.scrollWidth ?? 0);

test.use({ viewport: { width: 320, height: 720 } });

for (const [who, path] of PAGES) {
  test(`negative: ${path} (${who}) does not scroll sideways at 320 px`, async ({ page }) => {
    await login(page, who);
    await page.goto(path, { waitUntil: "networkidle" });
    expect(await pageWidth(page)).toBeLessThanOrEqual(320);
  });
}

test("positive: the sessions table still scrolls inside its own region", async ({ page }) => {
  await login(page, "teacher");
  await page.goto("/dashboard/tutor/sessions", { waitUntil: "networkidle" });
  const region = page.getByRole("region", { name: "Scrollable content" }).first();
  const [scroll, client] = await region.evaluate((el) => [el.scrollWidth, el.clientWidth]);
  expect(scroll).toBeGreaterThan(client);
});

test("edge: an invoice's line items fit at 320 px", async ({ page }) => {
  await login(page, "finance");
  await page.goto("/dashboard/supervisor/fees", { waitUntil: "networkidle" });
  const invoice = page.locator('a[href^="/dashboard/supervisor/fees/invoices/"]').first();
  await expect(invoice).toBeVisible(); // the demo term seeds monthly fees
  await invoice.click();
  await page.waitForLoadState("networkidle");
  expect(await pageWidth(page)).toBeLessThanOrEqual(320);
});
