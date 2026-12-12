// @featuretrace:tutoring-console — E2E: the tutor sees every student by need, opens focus (a recorded visit), and is kept out of others' sessions.
// Layer: test
// Data flow: tutor browser → /dashboard/tutor/sessions/[id]/live → POST visits (centre-scoped)
// Related: components/tutoring/TutorConsole.tsx
//          app/dashboard/tutor/sessions/[id]/live/page.tsx
import { test, expect } from "./helpers/test";
import { prisma } from "@/lib/prisma";
import { login } from "./helpers/login";

test.describe.configure({ mode: "serial" });

test.describe("TC-7 tutor console", () => {
  let sessionId: string | null = null;
  let studentCount = 0;
  let otherSessionId: string | null = null;
  const startedAt = new Date();

  test.beforeAll(async () => {
    const s = await prisma.session.findFirst({
      where: { tutor: { email: "teacher@lms.com" }, status: "SCHEDULED", studentEnrollments: { some: {} } },
      select: { id: true, _count: { select: { studentEnrollments: true } } },
      orderBy: { startTime: "asc" },
    });
    sessionId = s?.id ?? null;
    studentCount = s?._count.studentEnrollments ?? 0;
    otherSessionId = (await prisma.session.findFirst({ where: { tutor: { email: "teacher2@lms.com" } }, select: { id: true } }))?.id ?? null;
  });

  test("shows one tile per student and opens focus mode, recording a visit", async ({ page }) => {
    expect(sessionId, "seed must give teacher@ a scheduled session").toBeTruthy();
    await login(page, "teacher");
    await page.goto(`/dashboard/tutor/sessions/${sessionId}/live`);
    const tiles = page.getByTestId("console-tile");
    await expect(tiles).toHaveCount(studentCount);

    const name = (await tiles.first().locator("span.font-semibold").first().textContent()) ?? "";
    await tiles.first().click();
    await expect(page.getByRole("region", { name: `Focus on ${name}` })).toBeVisible();
    await expect(page).toHaveURL(/\?focus=/);
    const focusId = new URL(page.url()).searchParams.get("focus")!;
    await expect
      .poll(() => prisma.activityLog.count({ where: { enrollmentId: focusId, activityType: "TUTOR_VISIT", timestamp: { gte: startedAt } } }))
      .toBeGreaterThan(0);
    await expect(page.getByRole("region", { name: `Focus on ${name}` }).getByText("Tutor visit").first()).toBeVisible();
  });

  test("the In room / Online switch splits the same tiles by where students are", async ({ page }) => {
    expect(sessionId, "seed must give teacher@ a scheduled session").toBeTruthy();
    await login(page, "teacher");
    await page.goto(`/dashboard/tutor/sessions/${sessionId}/live`);
    await expect(page.getByRole("heading", { name: "Needs you now" })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Room at a glance" })).toBeVisible();
    const view = page.getByRole("group", { name: "View" });
    await view.getByRole("button", { name: "In room / Online" }).click();
    await expect(view.getByRole("button", { name: "In room / Online" })).toHaveAttribute("aria-pressed", "true");
    await expect(page.getByRole("list", { name: "Students by need" })).toHaveCount(0);
    await expect(page.getByRole("list", { name: /^(In the room|Online|Location unknown)$/ }).first()).toBeVisible();
    await expect(page.getByTestId("console-tile")).toHaveCount(studentCount);
  });

  test("another tutor's session is not found", async ({ page }) => {
    expect(otherSessionId, "seed must give teacher2@ a session").toBeTruthy();
    await login(page, "teacher");
    // Under the area's loading screen the 200 is sent before notFound() runs: check the screen, not the status.
    await page.goto(`/dashboard/tutor/sessions/${otherSessionId}/live`);
    await expect(page.getByRole("heading", { name: "We couldn't find that page." })).toBeVisible();
  });
});
