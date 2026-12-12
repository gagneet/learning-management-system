// @featuretrace:tutoring-workspace — E2E: a student works through their own plan, asks for help, and can't open another's.
// Layer: test
// Data flow: student browser → /dashboard/student/session/[sessionId] → plan-items PATCH, help-requests POST (centre-scoped)
// Related: components/tutoring/StudentWorkspace.tsx
//          app/dashboard/student/session/[sessionId]/page.tsx
import { test, expect } from "./helpers/test";
import type { PlanItemStatus, SessionStatus } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { login, USERS } from "./helpers/login";

type StudentKey = "student" | "student2" | "student3";
const STUDENTS: StudentKey[] = ["student", "student2", "student3"];

test.describe.configure({ mode: "serial" });

test.describe("TC-6 student workspace", () => {
  let sessionId: string | null = null;
  let enrollmentId = "";
  let previousStatus: SessionStatus = "SCHEDULED";
  let itemStatuses: { id: string; status: PlanItemStatus }[] = [];
  let otherSessionId: string | null = null;
  let who: StudentKey = "student";
  const startedAt = new Date();

  test.beforeAll(async () => {
    const own = await prisma.studentSessionEnrollment.findFirst({
      where: {
        student: { email: { in: STUDENTS.map((k) => USERS[k][0]) } },
        session: { status: "SCHEDULED" },
        planItems: { some: { kind: "COMPUTER", exerciseId: { not: null } } },
      },
      select: {
        id: true,
        student: { select: { email: true } },
        session: { select: { id: true, status: true } },
        planItems: { select: { id: true, status: true } },
      },
    });
    if (!own) return;
    who = STUDENTS.find((k) => USERS[k][0] === own.student.email) ?? "student";
    sessionId = own.session.id;
    enrollmentId = own.id;
    previousStatus = own.session.status;
    itemStatuses = own.planItems;
    await prisma.session.update({ where: { id: sessionId }, data: { status: "LIVE" } });
    const other = await prisma.session.findFirst({
      where: { studentEnrollments: { none: { student: { email: USERS[who][0] } } } },
      select: { id: true },
    });
    otherSessionId = other?.id ?? null;
  });

  test.afterAll(async () => {
    if (!sessionId) return;
    for (const i of itemStatuses) {
      await prisma.sessionPlanItem.update({ where: { id: i.id }, data: { status: i.status, startedAt: null, completedAt: null } });
    }
    await prisma.helpRequest.deleteMany({ where: { sessionId, createdAt: { gte: startedAt } } });
    await prisma.session.update({ where: { id: sessionId }, data: { status: previousStatus } });
  });

  test("shows the student's own plan with what to do now", async ({ page }) => {
    test.setTimeout(120_000);
    expect(sessionId, "seed must give a demo student a scheduled session with an exercise").toBeTruthy();
    await login(page, who);
    await page.goto(`/dashboard/student/session/${sessionId}`);
    await expect(page.getByRole("heading", { name: "Now" })).toBeVisible();
    await expect(page.getByTestId("current-item")).toBeVisible();
    await expect(page.getByTestId("workspace-item")).toHaveCount(itemStatuses.length);
    const practice = page.getByRole("link", { name: /Start practice|Keep going/ });
    if (await practice.count()) {
      await expect(practice).toHaveAttribute("href", new RegExp(`enrollment=${enrollmentId}`));
    }
  });

  test("finishing the current item moves the student on", async ({ page }) => {
    test.setTimeout(120_000);
    expect(sessionId, "seed must give a demo student a scheduled session with an exercise").toBeTruthy();
    // Only some items have "I've finished": the tutor finishes "with the tutor", and practice with an exercise finishes
    // when it is handed in (WF-7). Mark the items before the first one the student can finish as done (afterAll
    // restores them), so the test does not depend on where the seeded plan starts.
    const items = await prisma.sessionPlanItem.findMany({ where: { enrollmentId, status: { not: "DONE" } }, orderBy: { order: "asc" }, select: { id: true, kind: true, exerciseId: true } });
    const target = items.findIndex((i) => i.kind !== "TUTOR_LED" && !(i.kind === "COMPUTER" && i.exerciseId));
    expect(target, "the seeded plan must have an item the student finishes themselves").toBeGreaterThanOrEqual(0);
    await prisma.sessionPlanItem.updateMany({ where: { id: { in: items.slice(0, target).map((i) => i.id) } }, data: { status: "DONE" } });
    await login(page, who);
    await page.goto(`/dashboard/student/session/${sessionId}`);
    const before = await page.locator('[aria-current="step"]').textContent();
    const finish = page.getByRole("button", { name: "I've finished" });
    await finish.click();
    // Either a different item is now current, or that was the last one and the plan is complete.
    await expect
      .poll(async () => ((await page.locator('[aria-current="step"]').count()) === 0 ? "all done" : await page.locator('[aria-current="step"]').textContent()), { timeout: 15_000 })
      .not.toBe(before);
    const done = await prisma.sessionPlanItem.count({ where: { enrollmentId, status: "DONE" } });
    expect(done).toBeGreaterThan(0);
  });

  test("asking for help tells the tutor and shows that help is coming", async ({ page }) => {
    test.setTimeout(120_000);
    expect(sessionId, "seed must give a demo student a scheduled session with an exercise").toBeTruthy();
    await prisma.helpRequest.updateMany({
      where: { sessionId: sessionId!, status: { in: ["PENDING", "ACKNOWLEDGED", "IN_PROGRESS"] } },
      data: { status: "RESOLVED", resolvedAt: new Date() },
    });
    await login(page, who);
    await page.goto(`/dashboard/student/session/${sessionId}`);
    await page.getByLabel(/What do you need help with/).fill("Question 3");
    await page.getByRole("button", { name: /I need help/ }).click();
    await expect(page.getByRole("region", { name: "Stuck?" }).getByRole("status")).toContainText(/tutor/i, { timeout: 15_000 });
    const req = await prisma.helpRequest.findFirst({ where: { enrollmentId, createdAt: { gte: startedAt } } });
    expect(req?.message).toBe("Question 3");
  });

  test("another student's session is not found", async ({ page }) => {
    test.setTimeout(120_000);
    expect(otherSessionId, "seed must have a session this student is not in").toBeTruthy();
    await login(page, who);
    // Under the area's loading screen the 200 is sent before notFound() runs: check the screen, not the status.
    await page.goto(`/dashboard/student/session/${otherSessionId}`);
    await expect(page.getByRole("heading", { name: "We couldn't find that page." })).toBeVisible();
  });
});
