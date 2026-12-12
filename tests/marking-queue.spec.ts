// @featuretrace:marking-review — E2E: the marking queue (template D) shows the lesson and the student's answers, and its student links work.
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
    // Queue (template D): a lesson row selects it; the work shows in the middle pane, the mark panel on the right.
    await page.goto("/dashboard/tutor/marking?type=lesson");
    const mark = page.getByTestId("queue-row").first();
    expect(await mark.count(), "seed must give teacher@ a submitted lesson to mark").toBeGreaterThan(0);
    await mark.click();
    await expect(mark).toHaveAttribute("aria-current", "true");
    await expect(page.getByText("The lesson", { exact: true })).toBeVisible();
    await expect(page.getByText(/^What .* did$/)).toBeVisible();
    // Either the answer table or the explicit "no answers" note — never just a title.
    await expect(page.getByRole("columnheader", { name: "Student answered" }).or(page.getByText(/No answers recorded/)).first()).toBeVisible();
  });

  test("View Student opens the student's profile", async ({ page }) => {
    await login(page, "teacher");
    await page.goto("/dashboard/tutor/marking");
    const link = page.getByRole("link", { name: /View Student/i }).first();
    expect(await link.count(), "seed must give teacher@ a student needing attention").toBeGreaterThan(0);
    expect(await link.getAttribute("href")).toMatch(/^\/dashboard\/tutor\/students\/[a-z0-9]+$/);
    const res = await Promise.all([page.waitForURL(/\/dashboard\/tutor\/students\/[a-z0-9]+$/), link.click()]);
    void res;
    await expect(page.locator("main")).not.toContainText("404");
  });

  test("grading homework shows the student's answers section", async ({ page }) => {
    const hw = await prisma.homeworkAssignment.findFirst({ where: { status: "SUBMITTED", assignedBy: { email: "teacher@lms.com" } }, select: { id: true } });
    expect(hw, "seed must give teacher@ submitted homework").toBeTruthy();
    await login(page, "teacher");
    await page.goto(`/dashboard/tutor/homework/${hw!.id}`);
    await expect(page.getByRole("heading", { name: "What the student answered" })).toBeVisible();
    // The detail pane of the same queue: this item is selected and the mark panel offers the grade.
    await expect(page.getByRole("region", { name: "Actions" }).getByRole("button", { name: /Save grade|Update grade/ })).toBeVisible();
    await expect(page.getByRole("region", { name: "Work to mark" })).toBeVisible();
  });

  test("an auto-marked item has the score filled in and the rubric is optional", async ({ page }) => {
    await login(page, "teacher");
    await page.goto("/dashboard/tutor/marking");
    const rows = page.getByTestId("queue-row");
    expect(await rows.count(), "seed must give teacher@ something to mark").toBeGreaterThan(0);
    await rows.first().click();
    const panel = page.getByRole("region", { name: "Actions" });
    await expect(panel.getByRole("heading", { name: "Mark" })).toBeVisible();
    const rubric = panel.getByRole("button", { name: /^Rubric/ });
    if ((await rubric.getAttribute("aria-expanded")) === "false") {
      await expect(rubric).toContainText("optional");
      await expect(panel.getByLabel(/^Score/)).not.toHaveValue("");
    }
  });
});
