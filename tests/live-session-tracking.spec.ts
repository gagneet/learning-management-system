import { test, expect } from "@playwright/test";
import { login } from "./helpers/login";
import { prisma } from "@/lib/prisma";

// From My Day a tutor opens a session and reaches the tutor console (TC-7), which lists every student by need.
test.describe("Live Session Tracking", () => {
  test.beforeEach(async ({ page }) => {
    await login(page, "teacher");
  });

  test("Teacher sees My Day and a session's tutor console", async ({ page }) => {
    await page.goto("/dashboard/tutor/my-day");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(/^Good (morning|afternoon|evening)/);

    const s = await prisma.session.findFirstOrThrow({
      where: { tutor: { email: "teacher@lms.com" }, studentEnrollments: { some: {} } },
      select: { id: true },
      orderBy: { startTime: "desc" },
    });
    await page.goto(`/dashboard/tutor/sessions/${s.id}/live`);
    await expect(page.getByRole("list", { name: "Students by need" })).toBeVisible();
  });
});
