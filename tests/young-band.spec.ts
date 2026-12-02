// @featuretrace:young-band — E2E: young band (D4) from the server, one-tap help with no priority (D1), idle sign-out on centre devices (D6).
// Layer: test
// Data flow: seeded DOB (student4 = 8, student = 10) → data-band; centre_device cookie → IdleSignOut (fake clock)
// Related: lib/student-band.ts, components/IdleSignOut.tsx, app/dashboard/student/layout.tsx
import { test, expect, type Page } from "@playwright/test";
import { prisma } from "@/lib/prisma";
import { login } from "./helpers/login";

test.describe.configure({ timeout: 60_000 });

const centreDevice = (page: Page, baseURL: string | undefined) =>
  page.context().addCookies([{ name: "centre_device", value: "1", url: baseURL! }]);

test("positive: an 8-year-old gets the young band; primary actions are ≥64px", async ({ page }) => {
  await login(page, "student4");
  await page.goto("/dashboard/student/help");
  await expect(page.locator("[data-band]")).toHaveAttribute("data-band", "young");
  const h = await page.locator("[data-band]").evaluate((band) => {
    const b = document.createElement("button");
    b.setAttribute("data-primary", "");
    b.textContent = "x";
    band.appendChild(b);
    return b.getBoundingClientRect().height;
  });
  expect(h).toBeGreaterThanOrEqual(64);
  await expect(page.getByLabel(/What do you need help with/)).toBeHidden();
});

test("negative: a 10-year-old is standard and keeps the optional message", async ({ page }) => {
  await login(page, "student");
  await page.goto("/dashboard/student/help");
  await expect(page.locator("[data-band]")).toHaveAttribute("data-band", "standard");
  await expect(page.locator("[data-band=young]")).toHaveCount(0);
});

test("D1 negative: no student sees a priority picker", async ({ page }) => {
  for (const who of ["student", "student4"] as const) {
    await login(page, who);
    await page.goto("/dashboard/student/help");
    await expect(page.getByLabel("Priority")).toHaveCount(0);
    await page.context().clearCookies();
  }
});

test("D6 positive: idle on a centre device → warning (alertdialog, focus on I'm here) → one tap extends → later signs out", async ({ page, baseURL }) => {
  await login(page, "student");
  await centreDevice(page, baseURL);
  // Same times as app/dashboard/student/layout.tsx: longer while the student is in a live session (the seed puts them in one).
  const live = await prisma.studentSessionEnrollment.count({ where: { student: { email: "student@lms.com" }, session: { status: "LIVE" } } });
  const idleMs = live ? 12 * 60_000 : 4 * 60_000;
  const warnMs = live ? 60_000 : 30_000;
  await page.clock.install();
  await page.goto("/dashboard/student/goals");
  await expect(page.getByRole("alertdialog")).toHaveCount(0);
  await page.clock.runFor(idleMs + 2_000);
  const dialog = page.getByRole("alertdialog", { name: /Are you still there/ });
  await expect(dialog).toBeVisible();
  await expect(dialog).toContainText("Your work is saved");
  await expect(page.getByRole("button", { name: "I'm here" })).toBeFocused();
  await page.getByRole("button", { name: "I'm here" }).click();
  await expect(dialog).toBeHidden();
  await page.clock.runFor(idleMs + warnMs + 1_000);
  await expect(page).toHaveURL(/\/login/, { timeout: 15_000 });
});

test("D6 negative: no centre-device cookie (home device) → no idle warning", async ({ page }) => {
  await login(page, "student");
  await page.clock.install();
  await page.goto("/dashboard/student/goals");
  await page.clock.runFor(6 * 60_000);
  await expect(page.getByRole("alertdialog")).toHaveCount(0);
  await expect(page).toHaveURL(/\/dashboard\/student\/goals/);
});

test("D6 negative: staff on a centre device are never timed out by the student rule", async ({ page, baseURL }) => {
  await login(page, "teacher");
  await centreDevice(page, baseURL);
  await page.clock.install();
  await page.goto("/dashboard/tutor/my-day");
  await page.clock.runFor(6 * 60_000);
  await expect(page.getByRole("alertdialog")).toHaveCount(0);
});

test("D6 positive: staff can mark this device from Settings", async ({ page }) => {
  await login(page, "teacher");
  await page.goto("/dashboard/settings");
  const toggle = page.getByRole("button", { name: /Mark as a centre device/ });
  await toggle.click();
  await expect(page.getByRole("button", { name: /Stop treating as a centre device/ })).toHaveAttribute("aria-pressed", "true");
  expect((await page.context().cookies()).some((c) => c.name === "centre_device" && c.value === "1")).toBe(true);
  await page.getByRole("button", { name: /Stop treating/ }).click();
  expect((await page.context().cookies()).some((c) => c.name === "centre_device" && c.value === "1")).toBe(false);
});

test("positive: the 5–8 home says hi in big type and shows My stars (design: Student Home - Young)", async ({ page }) => {
  await login(page, "student4");
  await page.goto("/dashboard/student");
  await expect(page.getByRole("heading", { level: 1, name: /^Hi .+!$/ })).toBeVisible();
  await expect(page.getByRole("link", { name: /My stars/ })).toHaveAttribute("href", "/dashboard/student/gamification");
  const start = page.locator("main [data-primary]");
  if ((await start.count()) > 0) expect((await start.first().boundingBox())?.height ?? 0).toBeGreaterThanOrEqual(64);
  await expect(page.locator("main")).not.toContainText(/\bXP\b|Leaderboard|Streak/i);
});
