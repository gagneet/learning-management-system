// @featuretrace:marking-review — E2E: the marking queue shows the lesson and the student's answers, and its student links work.
// Layer: test
// Data flow: tutor browser → /dashboard/tutor/marking, /dashboard/tutor/homework/[id] (centre-scoped)
// Related: app/dashboard/tutor/marking/page.tsx
//          components/exercises/AttemptReview.tsx
import { test, expect } from "@playwright/test";
import { prisma } from "@/lib/prisma";
import { login } from "./helpers/login";

test.describe("Marking queue", () => {
  test("a submitted lesson opens with the lesson and what the student did", async ({ page }) => {
    await login(page, "teacher");
    await page.goto("/dashboard/tutor/marking");
    const mark = page.getByRole("button", { name: "Mark", exact: true }).first();
    test.skip((await mark.count()) === 0, "no submitted lessons in the seed for teacher@lms.com");
    await mark.click();
    await expect(page.getByText("The lesson", { exact: true })).toBeVisible();
    await expect(page.getByText(/^What .* did$/)).toBeVisible();
    // Either the answer table or the explicit "no answers" note — never just a title.
    await expect(page.getByRole("columnheader", { name: "Student answered" }).or(page.getByText(/No answers recorded/)).first()).toBeVisible();
  });

  test("View Student opens the student's profile", async ({ page }) => {
    await login(page, "teacher");
    await page.goto("/dashboard/tutor/marking");
    const link = page.getByRole("link", { name: /View Student/i }).first();
    test.skip((await link.count()) === 0, "no students needing attention in the seed");
    expect(await link.getAttribute("href")).toMatch(/^\/dashboard\/tutor\/students\/[a-z0-9]+$/);
    const res = await Promise.all([page.waitForURL(/\/dashboard\/tutor\/students\/[a-z0-9]+$/), link.click()]);
    void res;
    await expect(page.locator("main")).not.toContainText("404");
  });

  test("grading homework shows the student's answers section", async ({ page }) => {
    const hw = await prisma.homeworkAssignment.findFirst({ where: { status: "SUBMITTED", assignedBy: { email: "teacher@lms.com" } }, select: { id: true } });
    test.skip(!hw, "no submitted homework for teacher@lms.com");
    await login(page, "teacher");
    await page.goto(`/dashboard/tutor/homework/${hw!.id}`);
    await expect(page.getByRole("heading", { name: "What the student answered" })).toBeVisible();
  });
});
