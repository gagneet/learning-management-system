// @featuretrace:gamification — E2E: a centre admin turns rewards off and on; students and parents follow the switch.
// Layer: test
// Data flow: admin settings form → PUT /api/academic/centre-settings/gamification → student/parent pages
// Related: components/GamificationSettingsForm.tsx, lib/gamification-settings.ts
import { test, expect, type Page } from "./helpers/test";
import { prisma } from "@/lib/prisma";
import { login, USERS } from "./helpers/login";
import { settled } from "./helpers/settled";

// One centre-wide switch: these steps must not interleave with each other.
test.describe.configure({ mode: "serial" });

async function setRewards(page: Page, on: boolean): Promise<void> {
  await login(page, "centreAdmin");
  await page.goto("/admin/settings");
  const box = page.getByRole("checkbox", { name: /Show rewards/ });
  await box.setChecked(on);
  await page.getByRole("button", { name: "Save rewards settings" }).click();
  await expect(page.getByRole("region", { name: "Rewards" }).getByRole("status")).toHaveText("Rewards settings saved.");
}

test.afterAll(async () => {
  // Leave the demo centre as seeded: rewards on, shop off.
  const admin = await prisma.user.findUnique({ where: { email: USERS.centreAdmin[0] }, select: { centerId: true } });
  if (!admin?.centerId) return;
  const centre = await prisma.center.findUnique({ where: { id: admin.centerId }, select: { settings: true } });
  const settings = (centre?.settings && typeof centre.settings === "object" && !Array.isArray(centre.settings) ? centre.settings : {}) as Record<string, unknown>;
  await prisma.center.update({ where: { id: admin.centerId }, data: { settings: { ...settings, gamification: { enabled: true, prizeShop: false } } } });
});

test("rewards off: students and parents see no XP, levels or badges", async ({ browser }) => {
  const adminPage = await browser.newPage();
  await setRewards(adminPage, false);

  const student = await browser.newPage();
  await login(student, "student");
  await student.goto("/dashboard/student");
  await settled(student);
  await expect(student.getByText("Total XP", { exact: true })).toHaveCount(0);
  await expect(student.getByText("Badges Earned")).toHaveCount(0);
  await expect(student.locator("a[href='/dashboard/student/gamification']")).toHaveCount(0);
  // Under the area's loading screen the 200 is sent before notFound() runs: check the screen, not the status.
  await student.goto("/dashboard/student/gamification");
  await settled(student);
  await expect(student.getByRole("heading", { name: "We couldn't find that page." })).toBeVisible();

  const parent = await browser.newPage();
  await login(parent, "parent1");
  await parent.goto("/dashboard/parent");
  await settled(parent);
  await expect(parent.getByText("Achievements & Badges")).toHaveCount(0);
  await expect(parent.getByText("Badges Earned")).toHaveCount(0);
});

test("rewards on: they come back; the prize shop stays closed by default", async ({ browser }) => {
  const adminPage = await browser.newPage();
  await setRewards(adminPage, true);
  await expect(adminPage.getByRole("checkbox", { name: /Prize shop/ })).not.toBeChecked();

  const student = await browser.newPage();
  await login(student, "student");
  await student.goto("/dashboard/student");
  await settled(student);
  // The redesigned home shows no XP total (research §3); rewards on = the awards tab is back.
  // Review 3 (M-8): the phone menu repeats the tabs (hidden at this width), so count the visible link.
  await expect(student.getByRole("navigation", { name: "Main" }).locator("a[href='/dashboard/student/gamification']").filter({ visible: true })).toHaveCount(1);
  expect((await student.goto("/dashboard/student/gamification"))?.status()).toBe(200);
  // R2-9: with the shop closed, the prize page explains instead of a 404.
  expect((await student.goto("/dashboard/student/awards"))?.status()).toBe(200);
  await settled(student);
  await expect(student.getByText("Your centre doesn't have a prize shop.")).toBeVisible();
});
